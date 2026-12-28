import Foundation
import Darwin
import CryptoKit

struct ScanFile: Encodable {
    let path:String
    let size:Int64
    let alloc:Int64
    let stamp:String
    var sha:String = ""
    var failed=false
    func encode(to encoder:Encoder) throws {
        var c=encoder.unkeyedContainer()
        try c.encode(path);try c.encode(size);try c.encode(alloc)
        try c.encode(stamp);try c.encode(sha);try c.encode(failed)
    }
}
struct Scan:Encodable {
    var modules=[ModuleRow]()
    var list=[ScanFile]()
    var skipped=0
    var issues=0
    var dirs=0
    var compared=0
    var targets=0
    var checkedBytes:Int64=0
    var totalBytes:Int64=0
    var free:Int64=0
    var volume:Int64=0
    var checked=false
    var interrupted=false
    var homePrefix:String?
    var named:String=""
    var path:String=""
    var token:String=UUID().uuidString
    var date:String=""
}
let blockedNames:Set<String>=[".spotlight-v100",".fseventsd",".trashes",".trash","$recycle.bin","system volume information",".temporaryitems",".documentrevisions-v100",".mobilebackups","00 - indeks data ext",".timemachine"]
func skipFolder(_ name:String)->Bool{
    let s=name.lowercased()
    return blockedNames.contains(s) || ["app","photoslibrary","photolibrary","imovielibrary","framework","fcpbundle","bundle","sparsebundle","backupbundle"].contains((s as NSString).pathExtension)
}
extension Engine{
    static func selected(_ selected:URL)throws->Engine{
        let u=selected.standardizedFileURL.resolvingSymlinksInPath()
        guard u.isFileURL, u.path != "/",u.path != "/Volumes",
              !u.pathComponents.contains(where:skipFolder) else {throw Issue("Pilih folder data biasa di luar Sampah, paket aplikasi, dan folder laporan.")}
        let prop=try u.resourceValues(forKeys:[.isDirectoryKey,.volumeUUIDStringKey,.isReadableKey])
        guard prop.isDirectory==true,prop.isReadable != false else{throw Issue("Folder tidak dapat dibaca.")}
        let e=try Engine(u,prop.volumeUUIDString ?? "")
        e.dynamic=true
        return e
    }
    private func fileHash(_ path:String,_ old:Mark,read:(Int64)->Void)throws->String{
        let url=try locate(path).0
        let fd=Darwin.open(url.path,O_RDONLY|O_NOFOLLOW)
        guard fd>=0 else {throw Issue("Gagal membaca file.")}
        let fh=FileHandle(fileDescriptor:fd,closeOnDealloc:true)
        defer{try? fh.close()}
        var statNow=stat()
        guard fstat(fd,&statNow)==0,Mark(statNow)==old else{throw Issue("File berubah.")}
        var h=SHA256(),n:Int64=0
        while n<old.n{
            if stop{throw Issue("Dihentikan.")}
            let b=try fh.read(upToCount:2097152) ?? Data()
            if b.isEmpty{throw Issue("Pembacaan tidak lengkap.")}
            h.update(data:b);n+=Int64(b.count);read(Int64(b.count))
        }
        guard fstat(fd,&statNow)==0,Mark(statNow)==old,n==old.n else{throw Issue("File berubah.")}
        return h.finalize().map{String(format:"%02x",$0)}.joined()
    }
    func scan(_ verify:Bool,home:URL,modulesOnly:Bool=false,notify:@escaping(String,String,Int?)->Void)throws ->Scan{
        try checkVolume()
        moduleSnapshots.removeAll()
        var out=Scan()
        out.named=root.lastPathComponent;out.path=root.path
        let home=home.standardizedFileURL.resolvingSymlinksInPath()
        if root.path==home.path {out.homePrefix=""}
        else if root.path.hasPrefix(home.path+"/"){out.homePrefix=String(root.path.dropFirst(home.path.count+1))+"/"}
        let attrs=try? FileManager.default.attributesOfFileSystem(forPath:root.path)
        out.free=(attrs?[.systemFreeSize] as? NSNumber)?.int64Value ?? 0
        out.volume=(attrs?[.systemSize] as? NSNumber)?.int64Value ?? 0
        let fmt=DateFormatter();fmt.locale=Locale(identifier:"en_US_POSIX");fmt.timeZone=TimeZone(secondsFromGMT:25200);fmt.dateFormat="dd/MM/yyyy HH.mm"
        out.date=fmt.string(from:Date())
        var queue=[""]
        var frequency=[Int64:Int]()
        var last=Date.distantPast
        var days=[Int:String]()
        func day(_ t:Int)->String {
            let d=Int(floor(Double(t+25200)/86400))
            if let known=days[d]{return known}
            let v=date.string(from:Date(timeIntervalSince1970:Double(t)))
            days[d]=v;return v
        }
        var index=[String:Mark]()
        func catalog(_ folder:String)throws{
            if !folder.isEmpty {_ = try locate(folder,dir:true)}
            let url=folder.isEmpty ? root:root.appendingPathComponent(folder,isDirectory:true)
            let dirFD=Darwin.open(url.path,O_RDONLY|O_DIRECTORY|O_NOFOLLOW)
            guard dirFD>=0 else{throw Issue("Tidak bisa membaca folder.")}
            guard let dir=fdopendir(dirFD) else{Darwin.close(dirFD);throw Issue("Tidak bisa membuka folder.")}
            defer{closedir(dir)}
            var here=stat()
            guard fstat(dirFD,&here)==0,here.st_dev==dev else{throw Issue("Volume berubah.")}
            if !folder.isEmpty {out.dirs+=1}
            let prefix=folder.isEmpty ? "" : folder+"/"
            while true {
                if stop{throw Issue("Pemindaian dibatalkan. Tampilan sebelumnya dipertahankan.")}
                errno=0
                guard let ent=readdir(dir) else{if errno != 0{out.issues+=1};break}
                let name=withUnsafePointer(to:&ent.pointee.d_name){ ptr in
                    ptr.withMemoryRebound(to:CChar.self,capacity:1024){String(validatingUTF8:$0)}
                }
                guard let name=name else{out.skipped+=1;continue}
                if name=="."||name==".."{continue}
                if blockedNames.contains(name.lowercased()) || name.hasPrefix("._") {out.skipped+=1;continue}
                let path=prefix+name
                var s=stat()
                guard fstatat(dirFD,name,&s,AT_SYMLINK_NOFOLLOW)==0 else{out.issues+=1;continue}
                guard s.st_dev==dev else{out.skipped+=1;continue}
                if (s.st_mode&S_IFMT)==S_IFDIR{
                    if skipFolder(name) || (modulesOnly && [".git",".hg",".svn"].contains(name.lowercased())) {out.skipped+=1;continue}
                    if name=="node_modules" {
                        let candidate=try inspectModules(path){
                            if Date().timeIntervalSince(last)>0.45{
                                last=Date();notify("node_modules · "+folder,"read",nil)
                            }
                        }
                        moduleSnapshots[candidate.row.id]=candidate
                        out.modules.append(candidate.row)
                        continue
                    }
                    queue.append(path)
                }else if (s.st_mode&S_IFMT)==S_IFREG{
                    if modulesOnly {continue}
                    let mark=Mark(s)
                    if index[path] != nil{out.issues+=1;continue}
                    index[path]=mark
                    out.list.append(ScanFile(path:path,size:mark.n,alloc:s.st_blocks*512,stamp:day(mark.time)))
                    if mark.n>0{frequency[mark.n,default:0]+=1}
                }else{out.skipped+=1}
                if Date().timeIntervalSince(last)>0.45{
                    last=Date();notify(modulesOnly ? "\(out.modules.count) node_modules · \(out.dirs) folder" : "Membaca \(out.list.count) file · \(out.dirs) folder","read",nil)
                }
            }
        }
        while let dir=queue.popLast(){
            do{try autoreleasepool{try catalog(dir)}}
            catch{if dir.isEmpty || stop{throw error};out.issues+=1}
        }
        if stop{throw Issue("Pemindaian dibatalkan. Tampilan sebelumnya dipertahankan.")}
        var work=out.list.indices.filter{frequency[out.list[$0].size,default:0]>1}
        out.targets=work.count
        out.totalBytes=work.reduce(Int64(0)){$0+out.list[$1].size}
        if verify{
            notify("Membandingkan \(work.count) file berukuran sama. Hentikan untuk melihat hasil sementara.","hash",0)
            work.sort{index[out.list[$0].path]!.id < index[out.list[$1].path]!.id}
            last=Date.distantPast
            var read:Int64=0
            for i in work{
                if stop{break}
                let key=out.list[i].path
                do{
                    let hash=try autoreleasepool{try fileHash(key,index[key]!){n in
                        read+=n
                        if Date().timeIntervalSince(last)>0.4{
                            last=Date()
                            notify("SHA-256 · \(out.compared) / \(out.targets) file · \(ByteCountFormatter.string(fromByteCount:read,countStyle:.decimal)) dari \(ByteCountFormatter.string(fromByteCount:out.totalBytes,countStyle:.decimal))","hash",Int(Double(read)*100/Double(max(1,out.totalBytes))))
                        }
                    }}
                    out.list[i].sha=hash;out.compared+=1;out.checkedBytes+=out.list[i].size
                }catch{if stop{break};out.issues+=1;out.list[i].failed=true}
            }
            out.interrupted=stop
            out.checked = !out.interrupted
        }
        try checkVolume()
        marks=index
        recordPaths=out.list.map{$0.path}
        return out
    }
}

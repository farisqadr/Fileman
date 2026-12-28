import Foundation
import CryptoKit
import Darwin

struct Issue: LocalizedError {
    let text:String
    init(_ value:String){text=value}
    var errorDescription:String? { text }
}
struct Entry:Codable {
    let i:Int
    let p:String
    let n:Int64
    let stamp:String
    let sha:String
    let ref:String
    let role:Int
    let originalID:Int?
}
struct Request:Codable {
    let scope:String
    let units:[[Entry]]
    let omitted:Int
    let multi:Bool
    let technical:Bool
    let media:Bool?
    let references:Bool?
}
struct Mark:Equatable {
    let device:dev_t
    let id:ino_t
    let n:Int64
    let time:Int
    let nanos:Int
    let changes:Int
    let changedNS:Int
    init(_ s:stat) { device=s.st_dev; id=s.st_ino;n=s.st_size;time=s.st_mtimespec.tv_sec;nanos=s.st_mtimespec.tv_nsec;changes=s.st_ctimespec.tv_sec;changedNS=s.st_ctimespec.tv_nsec }
}
struct Output {
    var done=[Int]()
    var failed=0
    var issues=[String]()
    var stopped=false
}
func digest(_ data:Data)->String { SHA256.hash(data:data).map{String(format:"%02x",$0)}.joined() }
final class Engine {
    let root:URL
    let volumeID:String
    var moduleSnapshots = [String:ModuleSnapshot]()
    var dynamic=false
    var homePrefix:String?
    var marks=[String:Mark]()
    var recordPaths=[String]()
    let dev:dev_t
    let rootID:ino_t
    private var cancelled=false
    private let lock=NSLock()
    let date=DateFormatter()
    var stop:Bool { lock.lock();defer{lock.unlock()};return cancelled }
    func cancel(){lock.lock();cancelled=true;lock.unlock()}
    func reset(){lock.lock();cancelled=false;lock.unlock()}
    init(_ url:URL, _ vol:String)throws{
        root=url.standardizedFileURL;volumeID=vol
        var s=stat()
        guard lstat(root.path,&s)==0, (s.st_mode & S_IFMT)==S_IFDIR else{throw Issue("HDD tidak tersedia.")}
        dev=s.st_dev;rootID=s.st_ino
        date.locale=Locale(identifier:"en_US_POSIX");date.timeZone=TimeZone(secondsFromGMT:25200);date.dateFormat="yyyy-MM-dd"
        try checkVolume()
    }
    func checkVolume()throws{
        var st=stat()
        guard lstat(root.path,&st)==0,st.st_dev==dev,st.st_ino==rootID,(st.st_mode&S_IFMT)==S_IFDIR else{throw Issue("Folder atau volume tidak tersedia.")}
        let id=try root.resourceValues(forKeys:[.volumeUUIDStringKey]).volumeUUIDString ?? ""
        guard id==volumeID else{throw Issue("Volume berbeda. Pilih ulang folder untuk memindai.")}
    }
    func locate(_ p:String,dir:Bool=false)throws->(URL,Mark){
        if p=="." && dir {
            var st=stat()
            guard lstat(root.path,&st)==0,st.st_dev==dev else{throw Issue("Disk terlepas.")}
            return (root,Mark(st))
        }
        let parts=p.split(separator:"/",omittingEmptySubsequences:false)
        guard !p.isEmpty,!p.utf8.contains(0),!p.hasPrefix("/"),!parts.isEmpty,
          ![".trashes",".spotlight-v100",".fseventsd","00 - indeks data ext",".temporaryitems","system volume information"].contains(parts[0].lowercased())
        else {throw Issue("Lokasi dilindungi.")}
        var u=root
        var st=stat()
        for (idx,part) in parts.enumerated(){
            guard !part.isEmpty,part != ".",part != ".." else{throw Issue("Jalur tidak diizinkan.")}
            let folder=idx != parts.count-1 || dir
            u=u.appendingPathComponent(String(part),isDirectory:folder)
            guard lstat(u.path,&st)==0 else{throw Issue("File tidak ditemukan atau tidak dapat diakses.")}
            guard st.st_dev==dev, (st.st_mode & S_IFMT)==(folder ? S_IFDIR : S_IFREG) else {throw Issue("Tautan atau jenis file berbeda.")}
        }
        return (u,Mark(st))
    }
    func checkPlan(_ req:Request)throws {
        let maxItems=dynamic ? recordPaths.count:0
        guard !req.units.isEmpty,req.units.count<=maxItems else{throw Issue("Daftar kosong atau tidak valid.")}
        var paths=Set<String>(),keep=Set<String>(),ids=Set<Int>()
        for unit in req.units {
            guard !unit.isEmpty else{throw Issue("Set kosong.")}
            for e in unit {
                guard e.i>=0,e.i<maxItems,(!dynamic || (recordPaths[e.i]==e.p && marks[e.p]?.n==e.n)),ids.insert(e.i).inserted,paths.insert(e.p).inserted,
                      e.n>=0,(e.role==1)==(req.references==true),![7,8].contains(e.role),!(e.p as NSString).lastPathComponent.hasPrefix("._")
                else{throw Issue("Daftar memuat file yang dilindungi atau berulang.")}
                if [1,2,3,4,5,6].contains(e.role){
                    if e.role==1 {
                        guard req.media != true, !e.ref.isEmpty,
                              !(e.ref as NSString).lastPathComponent.hasPrefix("._"),
                              !dynamic || marks[e.ref]?.n == e.n
                        else{throw Issue("Salinan pengganti tidak valid.")}
                    }
                    guard e.sha.count==64,!e.ref.isEmpty else{throw Issue("Acuan duplikat tidak tersedia.")}
                    keep.insert(e.ref)
                } else if ![0,9].contains(e.role) || !e.ref.isEmpty || !e.sha.isEmpty {throw Issue("Jenis file tidak valid.")}
            }
        }
        guard paths.isDisjoint(with:keep) else{throw Issue("Acuan ikut terpilih. Tidak ada file yang dipindahkan.")}
    }
    private func verify(_ u:URL,_ mark:Mark,_ sha:String,notify:(Int64)->Void)throws{
        let fd=Darwin.open(u.path,O_RDONLY|O_NOFOLLOW)
        guard fd>=0 else{throw Issue("Gagal membuka file untuk pemeriksaan.")}
        let fh=FileHandle(fileDescriptor:fd,closeOnDealloc:true)
        defer{try? fh.close()}
        var st=stat()
        guard fstat(fd,&st)==0,Mark(st)==mark else{throw Issue("File berubah saat dibuka.")}
        var hash=SHA256(),total:Int64=0
        while total<mark.n{
            if stop{throw Issue("Dihentikan.")}
            let part=try fh.read(upToCount:2097152) ?? Data()
            guard !part.isEmpty else{throw Issue("Pembacaan tidak lengkap.")}
            hash.update(data:part);total+=Int64(part.count);notify(Int64(part.count))
        }
        guard total==mark.n,fstat(fd,&st)==0,Mark(st)==mark,hash.finalize().map({String(format:"%02x",$0)}).joined()==sha else{throw Issue("Isi atau acuan berbeda dari indeks.")}
    }
    func run(_ req:Request,progress:(Int,Int,Int64,Int64,String)->Void,record:([Int])->Void) throws ->Output {
        try checkVolume();try checkPlan(req)
        let count=req.units.reduce(0){$0+$1.count}
        let expected=req.units.reduce(Int64(0)){$0+$1.reduce(Int64(0)){$0+($1.sha.isEmpty ? 0 : $1.n*2)}}
        var result=Output(),seen=0,doneBytes:Int64=0,reported=Date.distantPast
        var changed=[Int]()
        for unit in req.units {
            if stop{break}
            let current=(unit[0].p as NSString).lastPathComponent
            func notify(_ bytes:Int64){
                doneBytes+=bytes
                if Date().timeIntervalSince(reported)>0.35 {
                    reported=Date();progress(seen,count,doneBytes,expected,current)
                    if !changed.isEmpty{record(changed);changed=[]}
                }
            }
            var moved=[(Entry,URL,URL?)]()
            do{
                try autoreleasepool{
                    var guardList=[(String,Mark)](),targets=[(Entry,URL,Mark)]()
                    for e in unit{
                        notify(0)
                        if stop{throw Issue("Dihentikan.")}
                        let (u,m)=try locate(e.p)
                        guard !dynamic || marks[e.p]==m else{throw Issue("File berubah sejak analisis. Pindai ulang folder.")}
                        guard m.n==e.n else{throw Issue("Ukuran telah berubah.")}
                        if !e.sha.isEmpty {
                            let (ref,r)=try locate(e.ref)
                            guard (!dynamic || marks[e.ref]==r), r.n==e.n, r.id != m.id else{throw Issue("Acuan hilang, sama lokasinya, atau berubah.")}
                            try verify(ref,r,e.sha,notify:notify)
                            try verify(u,m,e.sha,notify:notify)
                            guardList.append((e.ref,r))
                        } else {
                            guard !e.stamp.isEmpty,date.string(from:Date(timeIntervalSince1970:Double(m.time)))==e.stamp else{throw Issue("Tanggal perubahan berbeda dari indeks.")}
                        }
                        targets.append((e,u,m))
                    }
                    if stop{throw Issue("Dihentikan.")}
                    for (path,old) in guardList {guard try locate(path).1==old else{throw Issue("Acuan berubah selama proses.")}}
                    for (entry,url,old) in targets{
                        guard try locate(entry.p).1==old else{throw Issue("File berubah selama pemeriksaan.")}
                        var destination:NSURL?
                        try FileManager.default.trashItem(at:url,resultingItemURL:&destination)
                        moved.append((entry,url,destination as URL?))
                    }
                }
            }catch{
                if stop && moved.isEmpty {break}
                var partial=[(Entry,URL,URL?)]()
                for item in moved.reversed(){
                    guard let saved=item.2 else{partial.append(item);continue}
                    do{try FileManager.default.moveItem(at:saved,to:item.1)}
                    catch{partial.append(item)}
                }
                moved=partial
                result.failed+=unit.count-moved.count
                if result.issues.count<5 || !moved.isEmpty {
                    let msg=moved.isEmpty ? "" : "Sebagian set sudah di Sampah, periksa pemulihan. "
                    result.issues.append(msg+unit[0].p+" — "+error.localizedDescription)
                }
                if !moved.isEmpty || seen==0 && error is CocoaError || result.failed>=25 {cancel()}
            }
            for item in moved{result.done.append(item.0.i);changed.append(item.0.i)}
            seen+=unit.count
        }
        if !changed.isEmpty{record(changed)}
        result.stopped=stop&&seen<count
        return result
    }
}

import AppKit
import WebKit

extension Controller {
    func chooseRoot(_ verify:Bool) {
        let pick=NSOpenPanel()
        pick.title="Pilih folder untuk dianalisis"
        pick.prompt="Analisis folder"
        pick.message="File dan subfolder di dalam pilihan ini akan dianalisis secara lokal."
        pick.canChooseFiles=false;pick.canChooseDirectories=true;pick.allowsMultipleSelection=false
        pick.canCreateDirectories=false;pick.resolvesAliases=true;pick.directoryURL=engine.root
        running=true
        pick.beginSheetModal(for:window){[self] response in
            running=false
            guard response == .OK,let url=pick.url else{status("idle","Pemilihan folder dibatalkan.");return}
            scanURL(url,verify)
        }
    }
    func scanURL(_ u:URL,_ verify:Bool){
        do{
            let next=try Engine.selected(u)
            scanning=next
            let home=baseEngine.root
            running=true
            status("scanning","Membaca "+next.root.path)
            let hold=ProcessInfo.processInfo.beginActivity(options:[.userInitiated,.idleSystemSleepDisabled],reason:"Analisis folder lokal")
            DispatchQueue.global(qos:.userInitiated).async{[self] in
                defer{ProcessInfo.processInfo.endActivity(hold)}
                do{
                    let scan=try next.scan(verify,home:home,notify:{[weak self] text,phase,percent in
                        DispatchQueue.main.async{self?.status("scanning",text,phase:phase,percent:percent)}
                    })
                    DispatchQueue.main.async{[self] in status("scanning","Mengelompokkan kategori dan set media…",phase:"index")}
                    let data=try JSONEncoder().encode(scan)
                    guard let raw=String(data:data,encoding:.utf8) else{throw Issue("Hasil pemindaian tidak dapat dimuat.")}
                    DispatchQueue.main.async{[self] in
                        let oldPos=scan.homePrefix.flatMap{p in p.isEmpty ? "" : p}
                        if let prefix=oldPos{next.homePrefix=prefix}
                        swapScope(next,token:scan.token,json:raw)
                    }
                }catch{
                    DispatchQueue.main.async{[self] in
                        running=false;scanning=nil;status("idle",error.localizedDescription)
                    }
                }
            }
        }catch{running=false;scanning=nil;status("idle",error.localizedDescription)}
    }
    func swapScope(_ next:Engine,token:String,json:String){
        running=true
        let baseIDs=Array(originalGone)
        web.callAsyncJavaScript("return installFolder(raw,previous)",arguments:["raw":json,"previous":baseIDs],in:nil,in:.page){[self] res in
            running=false;scanning=nil
            switch res {
            case .success(let ok) where (ok as? String)==token:
                engine=next;archiveIDs.removeAll();moduleEngines=next.dynamic ? [next] : []
                scopeToken=token
                gone=next.dynamic ? [] : originalGone
                window.title=next.dynamic ? next.root.lastPathComponent+" — Fileman" : "Fileman"
                if next.dynamic{next.reset()}
                status("switched","")
            default:
                status("idle","Gagal memuat hasil. Pilih subfolder yang lebih kecil atau buka kembali aplikasi.")
            }
        }
    }
    func remember(_ ids:[Int],removed:Bool){
        if removed{gone.formUnion(ids)}else{gone.subtract(ids)}
        if !engine.dynamic{originalGone=gone}
        else {
            let mapped=ids.compactMap{archiveIDs[$0]}
            if removed{originalGone.formUnion(mapped)}else{originalGone.subtract(mapped)}
        }
        persist()
    }
}

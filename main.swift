import AppKit
import WebKit
import Foundation

let scheme="keloladataext"
let storeKey="trashedFiles.v1"
let csvFiles=["01 - Tinjau duplikat.csv","02 - Kandidat lain.csv","03 - Ringkasan folder.csv","04 - Duplikat khusus.csv","05 - Indeks file.csv","06 - Set media identik.csv"]
func number(_ x:Int)->String{
    let f=NumberFormatter();f.locale=Locale(identifier:"id_ID");f.numberStyle = .decimal
    return f.string(from:NSNumber(value:x)) ?? String(x)
}
func bytes(_ n:Int64)->String{
    let f=ByteCountFormatter();f.countStyle = .decimal;f.includesActualByteCount=false
    return f.string(fromByteCount:n)
}
func alert(_ title:String,_ info:String){
    let a=NSAlert();a.messageText=title;a.informativeText=info;a.addButton(withTitle:"Tutup");a.runModal()
}
func confirm(_ req:Request,_ location:String)->Bool{
    let all=req.units.flatMap{$0},n=all.count
    let unique=all.filter{$0.ref.isEmpty}.count
    let serious=req.references==true || req.multi || req.media==true || req.technical || unique>0 || all.contains{$0.role==6}
    let a=NSAlert()
    a.alertStyle = .warning
    a.messageText="Pindahkan "+number(n)+" file ke Sampah?"
    var text="\(location)\n\(req.scope)\n\(bytes(all.reduce(0){$0+$1.n})) dalam "+number(req.units.count)+" pilihan."
    if req.references==true {
        text+="\nAcuan simpan akan dihapus. Salinan di jalur Simpan akan dipertahankan. Periksa lokasi dan file pendampingnya."
    }
    if req.media==true {
        let effects=all.filter{$0.p.lowercased().hasSuffix(".aae")}.count
        let enhanced=all.filter{!$0.p.lowercased().hasSuffix(".aae") && ($0.p as NSString).lastPathComponent.lowercased().hasPrefix("img_e")}.count
        text+="\nEfek .AAE  \(effects)   ·   Enhanced  \(enhanced)   ·   Original  \(n-effects-enhanced)"
        if effects>0{text+="\nMenghapus .AAE bisa menghilangkan riwayat edit."}
        if n-effects-enhanced>0{text+="\nFile asli dipilih. Periksa pasangan foto dan video sebelum melanjutkan."}
    }
    if unique>0{text+="\n"+number(unique)+" file TIDAK memiliki acuan identik. Pastikan Anda punya cadangan."}
    if req.technical || all.contains(where:{$0.role==6}){text+="\nPerubahan ini dapat memengaruhi aplikasi, proyek, atau proses pemulihan."}
    if req.omitted>0{text+="\n"+number(req.omitted)+" file dilindungi atau sudah dipindahkan."}
    if unique<n{text+="\nIsi duplikat dan acuannya akan diperiksa ulang. Pemeriksaan video besar dapat memakan waktu."}
    text+="\nSampah tidak dikosongkan otomatis."
    a.informativeText=text
    let width:CGFloat=500
    let v=NSView(frame:NSRect(x:0,y:0,width:width,height:serious ? 222 : 155))
    let list=NSScrollView(frame:NSRect(x:0,y:serious ? 67 : 0,width:width,height:153))
    list.hasVerticalScroller=true;list.borderType = .bezelBorder
    let paths=NSTextView(frame:NSRect(x:0,y:0,width:width-20,height:150))
    paths.isEditable=false;paths.isSelectable=true;paths.isVerticallyResizable=true;paths.autoresizingMask=[.width]
    paths.textContainer?.widthTracksTextView=true;paths.font = .monospacedSystemFont(ofSize:11,weight:.regular)
    paths.textContainerInset=NSSize(width:4,height:6)
    paths.string=all.map{e in "Hapus   "+e.p+(e.ref.isEmpty ? "" : "\nSimpan  "+e.ref)}.joined(separator:"\n\n")
    list.documentView=paths;v.addSubview(list)
    let input=NSTextField(frame:NSRect(x:0,y:0,width:width,height:26))
    let cancel=a.addButton(withTitle:"Batal");cancel.keyEquivalent="\r"
    let trash=a.addButton(withTitle:"Pindah ke Sampah");trash.hasDestructiveAction=true;trash.keyEquivalent=""
    if serious {
        let label=NSTextField(labelWithString:"Ketik \(n) untuk menyetujui jumlah file ini.")
        label.frame=NSRect(x:0,y:29,width:width,height:22);label.font = .systemFont(ofSize:13,weight:.semibold)
        input.placeholderString="Jumlah file tanpa pemisah ribuan"
        v.addSubview(label);v.addSubview(input)
    }
    a.accessoryView=v
    if serious{a.window.initialFirstResponder=input}
    guard a.runModal() == .alertSecondButtonReturn else{return false}
    if serious && input.stringValue.trimmingCharacters(in:.whitespacesAndNewlines) != String(n) {
        alert("Jumlah tidak cocok","Tidak ada file yang dipindahkan.");return false
    }
    return true
}

final class Controller:NSObject,NSApplicationDelegate,NSWindowDelegate,WKNavigationDelegate,WKScriptMessageHandler {
    var window:NSWindow!
    var web:WKWebView!
    var engine:Engine!
    var baseEngine:Engine!
    var scanning:Engine?
    var moduleEngines=[Engine]()
    var moduleWork=[Engine]()
    var scopeToken="base"
    var originalGone=Set(UserDefaults.standard.array(forKey:storeKey) as? [Int] ?? [])
    var archiveIDs=[Int:Int]()
    var running=false
    var ready=false
    var initial=true
    var pending:String?
    var gone=Set(UserDefaults.standard.array(forKey:storeKey) as? [Int] ?? [])
    var quick:Process?
    var report:URL {Bundle.main.bundleURL.deletingLastPathComponent()}
    func applicationDidFinishLaunching(_ note:Notification){
        NSApp.appearance=NSAppearance(named:.darkAqua)
        do{
            let volume=try report.resourceValues(forKeys:[.volumeUUIDStringKey]).volumeUUIDString ?? ""
            engine=try Engine(report,volume);baseEngine=engine
            let index=Bundle.main.bundleURL.appendingPathComponent("Contents/Resources/Buka Indeks.html")
            let bytes=try Data(contentsOf:index)
            guard digest(bytes)==pinnedHash else{throw Issue("Buka Indeks.html telah berubah atau rusak. Gunakan versi yang cocok dengan aplikasi ini.")}
            makeMenu()
            let config=WKWebViewConfiguration()
            config.websiteDataStore = .nonPersistent()
            config.preferences.javaScriptCanOpenWindowsAutomatically=false
            config.userContentController.add(self,name:"diskIndex")
            let screen=NSScreen.main?.visibleFrame ?? NSRect(x:0,y:0,width:1260,height:860)
            let rect=NSRect(x:0,y:0,width:min(1320,screen.width*0.95),height:min(930,screen.height*0.91))
            window=NSWindow(contentRect:rect,styleMask:[.titled,.closable,.miniaturizable,.resizable],backing:.buffered,defer:false)
            window.isReleasedWhenClosed=false;window.delegate=self;window.title="Fileman"
            window.minSize=NSSize(width:570,height:500)
            web=WKWebView(frame:rect,configuration:config);web.navigationDelegate=self
            web.allowsBackForwardNavigationGestures=false
            window.contentView=web;window.center();window.makeKeyAndOrderFront(nil)
            NSApp.activate(ignoringOtherApps:true)
            web.load(bytes,mimeType:"text/html",characterEncodingName:"UTF-8",baseURL:report)
        }catch{
            alert("Indeks tidak dapat dibuka",error.localizedDescription);NSApp.terminate(nil)
        }
    }
    func makeMenu(){
        let menu=NSMenu()
        let a=NSMenuItem();menu.addItem(a)
        let main=NSMenu();a.submenu=main
        main.addItem(withTitle:"Sembunyikan Fileman",action:#selector(NSApplication.hide(_:)),keyEquivalent:"h")
        main.addItem(withTitle:"Tutup Fileman",action:#selector(NSApplication.terminate(_:)),keyEquivalent:"q")
        let e=NSMenuItem();menu.addItem(e);let edit=NSMenu(title:"Edit");e.submenu=edit
        for (label,action,key) in [("Urungkan","undo:","z"),("Potong","cut:","x"),("Salin","copy:","c"),("Tempel","paste:","v"),("Pilih semua","selectAll:","a")] {
            edit.addItem(withTitle:label,action:NSSelectorFromString(action),keyEquivalent:key)
        }
        let w=NSMenuItem();menu.addItem(w);let m=NSMenu(title:"Jendela");w.submenu=m
        m.addItem(withTitle:"Minimalkan",action:#selector(NSWindow.performMiniaturize(_:)),keyEquivalent:"m")
        m.addItem(withTitle:"Tutup",action:#selector(NSWindow.performClose(_:)),keyEquivalent:"w")
        NSApp.mainMenu=menu
    }
    func applicationShouldTerminateAfterLastWindowClosed(_ sender:NSApplication)->Bool {true}
    func windowShouldClose(_ sender:NSWindow)->Bool{
        if running{cancelActive();status("progress","Menghentikan proses. Tutup jendela setelah proses berhenti.");return false};return true
    }
    func applicationShouldTerminate(_ sender:NSApplication)->NSApplication.TerminateReply{
        if running{cancelActive();status("progress","Menghentikan proses. Tutup aplikasi setelah proses berhenti.");return .terminateCancel}
        return .terminateNow
    }
    func applicationShouldHandleReopen(_ sender:NSApplication,hasVisibleWindows flag:Bool)->Bool {window?.makeKeyAndOrderFront(nil);return true}
    func webView(_ webView:WKWebView,decidePolicyFor action:WKNavigationAction,decisionHandler:@escaping(WKNavigationActionPolicy)->Void){
        if initial && action.targetFrame?.isMainFrame==true && action.navigationType == .other {initial=false;decisionHandler(.allow)}
        else{decisionHandler(.cancel)}
    }
    func webViewWebContentProcessDidTerminate(_ webView:WKWebView) {
        cancelActive();alert("Tampilan terhenti","Buka kembali aplikasi. File yang sudah dipindahkan tetap berada di Sampah.")
    }
    func js(_ code:String,_ args:[String:Any]){
        web.callAsyncJavaScript(code,arguments:args,in:nil,in:.page){r in
            if case .failure(let e)=r{NSLog("Indeks: %@",e.localizedDescription)}
        }
    }
    func status(_ kind:String,_ msg:String,_ ids:[Int]=[],phase:String="",percent:Int?=nil){
        var event:[String:Any]=["kind":kind,"msg":msg,"ids":ids,"phase":phase]
        if let percent=percent{event["percent"]=max(0,min(100,percent))}
        js("displayStatus(eventData)",["eventData":event])
    }
    func application(_ app:NSApplication,open urls:[URL]){
        guard let u=urls.first,u.scheme==scheme,u.host=="action",u.absoluteString.count<12000,
              let raw=URLComponents(url:u,resolvingAgainstBaseURL:false)?.queryItems?.first(where:{$0.name=="data"})?.value else{return}
        pending=raw
        if ready{dispatchURL()}
    }
    func dispatchURL(){
        guard let raw=pending else{return}
        pending=nil;window.makeKeyAndOrderFront(nil);NSApp.activate(ignoringOtherApps:true)
        if running{return}
        if engine.dynamic{
            guard let obj=try? JSONSerialization.jsonObject(with:Data(raw.utf8)) as? [String:Any],
                  ["pick","open"].contains(obj["a"] as? String ?? "") else{status("info","Beranda berbeda dari folder aktif. Gunakan tombol di aplikasi atau kembali ke Beranda.");return}
        }
        js("handleRequest(JSON.parse(requestText))",["requestText":raw])
    }
    func userContentController(_ controller:WKUserContentController,didReceive message:WKScriptMessage){
        guard message.webView===web,message.frameInfo.isMainFrame,
              let body=message.body as? [String:Any],let op=body["op"] as? String else{return}
        if op=="ready" && !ready{
            ready=true;status("ready","",Array(gone));dispatchURL()
            return
        }
        guard ready else{return}
        if op=="stop" {cancelActive();return}
        guard (body["token"] as? String)==scopeToken else{status("info","Folder aktif telah berubah. Pilih ulang item.");return}
        // Browsing the current index is safe while the work queue is busy.
        if running && !["finder","preview","csv"].contains(op){return}
        if op=="modulesPick"{chooseProjects();return}
        if op=="modulesTrash",let ids=body["ids"] as? [String]{cleanModules(ids);return}
        if op=="modulesFinder",let id=body["id"] as? String{revealModule(id);return}
        if op=="pick"{chooseRoot(body["verify"] as? Bool ?? true);return}
        if op=="rescan"{scanURL(engine.root,body["verify"] as? Bool ?? true);return}
        if op=="home"{swapScope(baseEngine,token:"base",json:"");return}
        do{
            try engine.checkVolume()
            switch op{
            case "mediaIndex":
                guard !engine.dynamic,let rows=body["rows"] as? [[String:Any]],rows.count<20000 else{return}
                let source=baseEngine!
                DispatchQueue.global(qos:.utility).async{[weak self] in
                    var absent=[Int]()
                    var names=[String:Set<String>]()
                    for row in rows{
                        guard let i=row["i"] as? Int,let p=row["p"] as? String else{continue}
                        let d=(p as NSString).deletingLastPathComponent
                        if names[d]==nil{
                            guard let folder=try? source.locate(d.isEmpty ? "." : d,dir:true).0,
                                  let found=try? FileManager.default.contentsOfDirectory(atPath:folder.path) else{continue}
                            names[d]=Set(found)
                        }
                        if names[d]?.contains((p as NSString).lastPathComponent)==false{absent.append(i)}
                    }
                    let result=absent
                    DispatchQueue.main.async{[weak self] in
                        guard let self=self,!self.engine.dynamic,!self.running else{return}
                        self.status("unavailable","",result)
                    }
                }
            case "csv":
                guard let i=body["i"] as? Int,csvFiles.indices.contains(i) else{return}
                NSWorkspace.shared.activateFileViewerSelecting([report.appendingPathComponent(csvFiles[i])])
            case "finder","preview":
                guard let raw=body["items"] as? [[String:Any]],raw.count>0,raw.count<50 else{return}
                let urls=try raw.map{item->URL in
                    guard let p=item["p"] as? String,let dir=item["dir"] as? Bool else{throw Issue("Lokasi salah.")}
                    return try engine.locate(p,dir:dir).0
                }
                if op=="finder"{
                    if urls.count==1,raw[0]["dir"] as? Bool==true {
                        let finder=URL(fileURLWithPath:"/System/Library/CoreServices/Finder.app",isDirectory:true)
                        NSWorkspace.shared.open(urls,withApplicationAt:finder,configuration:NSWorkspace.OpenConfiguration()){_,err in if err != nil {NSWorkspace.shared.activateFileViewerSelecting(urls)}}
                    } else {NSWorkspace.shared.activateFileViewerSelecting(urls)}
                }else{preview(urls[0])}
            case "restore":
                guard let items=body["items"] as? [[String:Any]] else{return}
                running=true;status("progress","Memeriksa file yang dipulihkan…",phase:"restore");engine.reset()
                DispatchQueue.global(qos:.userInitiated).async{[self] in
                    var restored=[Int]()
                    for it in items{
                        if engine.stop{break}
                        if let i=it["i"] as? Int,let p=it["p"] as? String,(try? engine.locate(p)) != nil{restored.append(i)}
                    }
                    let ids=restored
                    DispatchQueue.main.async{[self] in
                        remember(ids,removed:false);running=false
                        status("restore","Ditemukan kembali "+number(ids.count)+" file. Ukuran dan ringkasan tetap berdasarkan pemindaian awal.",ids)
                    }
                }
            case "trash":
                guard let raw=body["payload"] as? String else{return}
                let req=try JSONDecoder().decode(Request.self,from:Data(raw.utf8))
                try engine.checkPlan(req)
                if engine.dynamic{
                }
                guard !req.units.contains(where:{$0.contains(where:{gone.contains($0.i)})}) else{throw Issue("File sudah dipindahkan. Periksa pemulihan jika telah dikembalikan.")}
                running=true
                DispatchQueue.main.async{[self] in
                    if confirm(req,engine.root.path){execute(req)}
                    else {running=false;status("finish","Dibatalkan. Tidak ada file yang dipindahkan.")}
                }
            default:return
            }
        } catch {
            if ["finder","preview","csv"].contains(op) {
                status("info",error.localizedDescription)
            } else {
                running=false;status("finish",error.localizedDescription)
            }
        }
    }
    func persist(){UserDefaults.standard.set(Array(originalGone),forKey:storeKey)}
    func preview(_ u:URL){
        let types=["jpg","jpeg","gif","png","heic","heif","tiff","tif","pdf","bmp","webp","jp2","dng","psd","ico","avif"]
        if types.contains(u.pathExtension.lowercased()) && !u.lastPathComponent.hasPrefix("._"){
            NSWorkspace.shared.open([u],withApplicationAt:URL(fileURLWithPath:"/System/Applications/Preview.app"),configuration:NSWorkspace.OpenConfiguration()){[weak self] _,err in
                if err != nil{DispatchQueue.main.async{self?.quickLook(u)}}
            }
        }else{quickLook(u)}
    }
    func quickLook(_ u:URL){
        if quick?.isRunning==true{quick?.terminate()}
        let proc=Process();proc.executableURL=URL(fileURLWithPath:"/usr/bin/qlmanage");proc.arguments=["-p",u.path]
        proc.standardOutput=FileHandle.nullDevice;proc.standardError=FileHandle.nullDevice
        do{try proc.run();quick=proc}
        catch{status("info","Quick Look tidak tersedia. Gunakan tombol Finder.")}
    }
    func execute(_ req:Request){
        engine.reset();status("progress","Memeriksa file dan acuan sebelum pemindahan…")
        let activity=ProcessInfo.processInfo.beginActivity(options:[.userInitiated,.idleSystemSleepDisabled],reason:"Memeriksa isi dan memindahkan pilihan ke Sampah")
        DispatchQueue.global(qos:.userInitiated).async{[self] in
            defer{ProcessInfo.processInfo.endActivity(activity)}
            do{
                let result=try engine.run(req,progress:{[self] seen,n,done,total,name in
                    DispatchQueue.main.async{[self] in
                        let extra=total>0 ? " · "+bytes(done)+" / "+bytes(total)+" diperiksa" : ""
                        status("progress",number(seen)+" / "+number(n)+" file"+extra+" · "+name,phase:"clean",percent:seen*100/max(n,1))
                    }
                },record:{[self] ids in
                    DispatchQueue.main.async{[self] in remember(ids,removed:true)}
                })
                DispatchQueue.main.async{[self] in
                    running=false
                    let title=result.stopped ? "Dihentikan. " : "Selesai. "
                    let summary=title+number(result.done.count)+" file dipindahkan ke Sampah. "+number(result.failed)+" dilewati karena kendala."
                    let detail=result.issues.isEmpty ? "" : "\n"+result.issues.joined(separator:"\n")
                    status("finish",summary+detail,result.done)
                }
            }catch{DispatchQueue.main.async{[self] in running=false;status("finish",error.localizedDescription)}}
        }
    }
}
let app=NSApplication.shared
let delegate=Controller()
app.setActivationPolicy(.regular);app.delegate=delegate;app.run()

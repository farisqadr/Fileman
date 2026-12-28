import AppKit
import WebKit

extension Controller {
    func cancelActive() {
        if moduleWork.isEmpty { (scanning ?? engine).cancel() }
        else { moduleWork.forEach { $0.cancel() } }
    }

    func chooseProjects() {
        let panel = NSOpenPanel()
        panel.title = "Cari node_modules"
        panel.message = "Pilih folder induk proyek. Tahan ⌘ untuk memilih beberapa folder."
        panel.prompt = "Pindai"
        panel.canChooseDirectories = true
        panel.canChooseFiles = false
        panel.canCreateDirectories = false
        panel.allowsMultipleSelection = true
        panel.directoryURL = engine.root
        running = true
        panel.beginSheetModal(for:window) { [self] response in
            running = false
            guard response == .OK else { status("idle",""); return }
            do {
                var roots = [Engine]()
                for u in panel.urls.sorted(by: { $0.path.count < $1.path.count }) {
                    let source = try Engine.selected(u)
                    guard !source.root.pathComponents.contains(where:{ ["node_modules",".git"].contains($0.lowercased()) })
                    else { throw Issue("Pilih folder induk proyek di luar node_modules.") }
                    if !roots.contains(where:{ $0.dev == source.dev && ($0.rootID == source.rootID || source.root.path.hasPrefix($0.root.path+"/")) }) {
                        roots.append(source)
                    }
                }
                scanProjects(roots)
            } catch { status("idle",error.localizedDescription) }
        }
    }

    private func scanProjects(_ sources:[Engine]) {
        running = true
        moduleWork = sources
        status("scanning","Mencari node_modules…")
        DispatchQueue.global(qos:.userInitiated).async { [self] in
            do {
                var rows = [ModuleRow](), seen = Set<String>(), issues = 0
                for source in sources {
                    let result = try source.scan(false,home:source.root,modulesOnly:true) { [weak self] text,phase,percent in
                        DispatchQueue.main.async { self?.status("scanning",text,phase:phase,percent:percent) }
                    }
                    issues += result.issues
                    for row in result.modules {
                        guard let mark = source.moduleSnapshots[row.id]?.folder else { continue }
                        if seen.insert("\(mark.device):\(mark.id)").inserted { rows.append(row) }
                        else { source.moduleSnapshots.removeValue(forKey:row.id) }
                    }
                }
                let json = String(decoding:try JSONEncoder().encode(rows),as:UTF8.self)
                let errors = issues
                DispatchQueue.main.async { [self] in
                    running = false; moduleWork = []
                    if sources.contains(where: { $0.stop }) { status("idle","Dibatalkan."); return }
                    moduleEngines = sources
                    js("installModules(JSON.parse(raw),issues)",["raw":json,"issues":errors])
                }
            } catch {
                DispatchQueue.main.async { [self] in
                    running = false; moduleWork = []
                    status("idle",error.localizedDescription)
                }
            }
        }
    }

    private func module(_ id:String) -> (Engine,ModuleSnapshot)? {
        for source in moduleEngines {
            if let item = source.moduleSnapshots[id] { return (source,item) }
        }
        return nil
    }

    func revealModule(_ id:String) {
        guard let (source,item) = module(id),
              let (url,mark) = try? source.locate(item.path,dir:true),mark == item.folder
        else { status("info","Folder berubah. Pindai ulang.");return }
        NSWorkspace.shared.activateFileViewerSelecting([url])
    }

    func cleanModules(_ ids:[String]) {
        let items = ids.compactMap { module($0) }
        guard !items.isEmpty, items.count == ids.count, Set(ids).count == ids.count,
              items.allSatisfy({ $0.1.row.reason.isEmpty })
        else { status("idle","Pilihan tidak valid. Pindai ulang."); return }
        running = true
        DispatchQueue.main.async { [self] in
            let dialog = NSAlert()
            dialog.alertStyle = .warning
            dialog.messageText = "Pindahkan \(items.count) folder node_modules ke Sampah?"
            dialog.informativeText = bytes(items.reduce(0){$0+$1.1.row.size}) + " isi file. Tutup proses proyek terlebih dahulu. Perubahan lokal di dalam folder ikut dipindahkan. Instal ulang dependensi sebelum menjalankan proyek."
            let list = NSScrollView(frame:NSRect(x:0,y:0,width:460,height:150))
            list.hasVerticalScroller = true
            let paths = NSTextView(frame:NSRect(x:0,y:0,width:436,height:150))
            paths.isEditable = false; paths.isVerticallyResizable = true
            paths.textContainer?.widthTracksTextView = true
            paths.font = .monospacedSystemFont(ofSize:12,weight:.regular)
            paths.string = items.map { $0.1.row.path.debugDescription }.joined(separator:"\n\n")
            list.documentView = paths; dialog.accessoryView = list
            dialog.addButton(withTitle:"Batal").keyEquivalent = "\r"
            let trash = dialog.addButton(withTitle:"Pindah ke Sampah")
            trash.hasDestructiveAction = true; trash.keyEquivalent = ""
            guard dialog.runModal() == .alertSecondButtonReturn else {
                running = false; status("idle",""); return
            }
            moduleWork = moduleEngines
            moduleWork.forEach { $0.reset() }
            status("progress","Memeriksa node_modules…",phase:"clean")
            DispatchQueue.global(qos:.userInitiated).async { [self] in
                var removed = [String](), failed = 0, stopped = false
                for (i,pair) in items.enumerated() {
                    let (source,item) = pair
                    if source.stop { stopped = true; break }
                    DispatchQueue.main.async { [self] in
                        status("progress","\(i) / \(items.count) · "+item.row.path,phase:"clean",percent:i*100/items.count)
                    }
                    do {
                        try source.moveModules(item) { url in
                            try FileManager.default.trashItem(at:url,resultingItemURL:nil)
                        }
                        removed.append(item.row.id)
                    } catch {
                        if source.stop { stopped = true; break }
                        failed += 1
                    }
                }
                let done = removed
                let message = (stopped ? "Dihentikan. " : "") + "\(done.count) folder ke Sampah." + (failed > 0 ? " \(failed) gagal atau berubah. Pindai ulang." : "")
                DispatchQueue.main.async { [self] in
                    running = false; moduleWork = []
                    js("finishModules(done,message)",["done":done,"message":message])
                }
            }
        }
    }
}

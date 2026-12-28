import Foundation

let fm = FileManager.default
let folder = fm.temporaryDirectory.appendingPathComponent(UUID().uuidString)
try fm.createDirectory(at: folder, withIntermediateDirectories: false)
defer { try? fm.removeItem(at: folder) }

for (name, content) in [("a.txt", "abc"), ("b.txt", "abc"), ("c.txt", "xyz")] {
    try Data(content.utf8).write(to: folder.appendingPathComponent(name))
}
let engine = try Engine.selected(folder)
let scan = try engine.scan(true, home: folder, notify: { _,_,_ in })
let hashes = Dictionary(uniqueKeysWithValues: scan.list.map { ($0.path, $0.sha) })
precondition(scan.compared == 3 && hashes.count == 3)
precondition(hashes["a.txt"]?.count == 64 && hashes["a.txt"] == hashes["b.txt"])
precondition(hashes["a.txt"] != hashes["c.txt"])
print("Verifikasi duplikat berhasil.")

// Exercise planning and failed verification without sending any file to Trash.
func reference(_ path:String, keep:String) -> Entry {
    Entry(i:engine.recordPaths.firstIndex(of:path)!, p:path, n:3, stamp:"",
          sha:hashes[path]!, ref:keep, role:1, originalID:nil)
}
func plan(_ entries:[Entry], references:Bool=true) -> Request {
    Request(scope:"Test", units:entries.map{[$0]}, omitted:0, multi:true,
            technical:false, media:false, references:references)
}
func mustReject(_ request:Request) {
    do { try engine.checkPlan(request); fatalError("Unsafe plan accepted") }
    catch is Issue {} catch { fatalError("Unexpected error") }
}
let a = reference("a.txt", keep:"b.txt")
try engine.checkPlan(plan([a]))
mustReject(plan([a], references:false))
mustReject(plan([a,a]))
mustReject(plan([a,reference("b.txt",keep:"a.txt")]))
mustReject(plan([reference("a.txt",keep:"missing.txt")]))
mustReject(plan([reference("a.txt",keep:"a.txt")]))
func mustSkip(_ entry:Entry) throws {
    let result = try engine.run(plan([entry]), progress:{_,_,_,_,_ in},record:{_ in})
    precondition(result.done.isEmpty && result.failed == 1)
}
try mustSkip(reference("a.txt",keep:"c.txt"))
try Data("new".utf8).write(to: folder.appendingPathComponent("b.txt"),options:.atomic)
try mustSkip(a)
print("Perlindungan acuan berhasil.")

// Use a private temporary directory in place of macOS Trash.
func makeProject(_ name:String,lock:String?="package-lock.json") throws -> URL {
    let project=folder.appendingPathComponent(name)
    let modules=project.appendingPathComponent("node_modules")
    let dependency=modules.appendingPathComponent("library/node_modules/inner")
    try fm.createDirectory(at:dependency,withIntermediateDirectories:true)
    try Data("test".utf8).write(to:dependency.appendingPathComponent("index.js"))
    try Data("{}".utf8).write(to:project.appendingPathComponent("package.json"))
    if let file=lock { try Data("{}".utf8).write(to:project.appendingPathComponent(file)) }
    return modules
}
let npm=try makeProject("work/api")
let pnpm=try makeProject("web",lock:"pnpm-lock.yaml")
let noLock=try makeProject("archive",lock:nil)
let changed=try makeProject("changed")
let repo=try makeProject("source")
try fm.createDirectory(at:repo.appendingPathComponent("library/.git"),withIntermediateDirectories:true)
try fm.createSymbolicLink(at:npm.appendingPathComponent("link"),withDestinationURL:folder)
try fm.createSymbolicLink(at:folder.appendingPathComponent("node_modules"),withDestinationURL:npm)
let normal=try engine.scan(false,home:folder,notify:{_,_,_ in})
precondition(normal.modules.count==5 && !normal.list.contains{$0.path.contains("node_modules/")})
let projects=try engine.scan(false,home:folder,modulesOnly:true,notify:{_,_,_ in})
precondition(projects.list.isEmpty && projects.modules.count==5)
precondition(projects.modules.filter{$0.reason.isEmpty}.count==3)
let snapshots=engine.moduleSnapshots
func candidate(_ url:URL) -> ModuleSnapshot {
    snapshots.values.first{$0.row.path == url.path}!
}
func refuseMove(_ url:URL) {
    do {
        try engine.moveModules(candidate(url)){_ in fatalError("Unexpected move")}
        fatalError("Unexpected success")
    } catch {}
}
refuseMove(noLock)
refuseMove(repo)
try Data("edit".utf8).write(to:changed.appendingPathComponent("library/node_modules/inner/index.js"),options:.atomic)
refuseMove(changed)
for (i,url) in [npm,pnpm].enumerated() {
    let item=candidate(url)
    precondition(item.row.size==4 && item.row.count==1)
    try engine.moveModules(item) { source in
        precondition(source.path==url.path)
        try fm.moveItem(at:source,to:folder.appendingPathComponent("mockTrash-\(i)"))
    }
    precondition(!fm.fileExists(atPath:url.path))
    precondition(fm.fileExists(atPath:url.deletingLastPathComponent().appendingPathComponent("package.json").path))
    refuseMove(url)
}
print("Verifikasi node_modules lintas proyek berhasil.")

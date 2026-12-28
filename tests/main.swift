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

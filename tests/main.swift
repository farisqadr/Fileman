import Foundation

let fm = FileManager.default
let folder = fm.temporaryDirectory.appendingPathComponent(UUID().uuidString)
try fm.createDirectory(at: folder, withIntermediateDirectories: false)
defer { try? fm.removeItem(at: folder) }

for (name, content) in [("a.txt", "abc"), ("b.txt", "abc"), ("c.txt", "xyz")] {
    try Data(content.utf8).write(to: folder.appendingPathComponent(name))
}
let engine = try Engine.selected(folder)
let scan = try engine.scan(true, home: folder, notify: { _ in })
let hashes = Dictionary(uniqueKeysWithValues: scan.list.map { ($0.path, $0.sha) })
precondition(scan.compared == 3 && hashes.count == 3)
precondition(hashes["a.txt"]?.count == 64 && hashes["a.txt"] == hashes["b.txt"])
precondition(hashes["a.txt"] != hashes["c.txt"])
print("Verifikasi duplikat berhasil.")

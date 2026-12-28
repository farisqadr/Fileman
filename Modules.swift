import Foundation
import CryptoKit
import Darwin

// Only opaque IDs cross back from WebKit. Paths always come from the native scan.
struct ModuleRow: Encodable {
    let id: String
    let path: String
    let size: Int64
    let count: Int
    let lock: String
    let reason: String
}

struct ModuleSnapshot {
    let row: ModuleRow
    let path: String
    let folder: Mark
    let manifest: Mark?
    let lockfile: Mark?
    let fingerprint: Data
}

extension Engine {
    // Walk one outer tree, including nested dependencies, without traversing links.
    private func measureModules(_ url: URL, _ initial: Mark, tick: () -> Void) throws -> (Int64,Int,Data) {
        var bytes: Int64 = 0, count = 0
        var hash = SHA256()
        func walk(_ fd: Int32, expected: Mark, depth: Int) throws {
            guard fd >= 0 else { throw Issue("Tidak dapat dibaca") }
            guard let dir = fdopendir(fd) else { Darwin.close(fd); throw Issue("Tidak dapat dibaca") }
            defer { closedir(dir) }
            var here = stat()
            guard depth < 256, fstat(fd,&here) == 0, Mark(here) == expected else { throw Issue("Folder berubah") }
            var names = [String]()
            while true {
                if stop { throw Issue("Dihentikan") }
                errno = 0
                guard let entry = readdir(dir) else {
                    if errno != 0 { throw Issue("Gagal membaca isi") }
                    break
                }
                let name = withUnsafePointer(to:&entry.pointee.d_name) {
                    $0.withMemoryRebound(to:CChar.self,capacity:1024) { String(validatingUTF8:$0) }
                }
                guard let name = name else { throw Issue("Nama file tidak terbaca") }
                if name != "." && name != ".." { names.append(name) }
            }
            names.sort()
            for name in names {
                if stop { throw Issue("Dihentikan") }
                var s = stat()
                guard fstatat(fd,name,&s,AT_SYMLINK_NOFOLLOW) == 0, s.st_dev == dev else { throw Issue("Isi tidak dapat diverifikasi") }
                if [".git",".hg",".svn"].contains(name.lowercased()) { throw Issue("Berisi repositori") }
                let info = "\(name.utf8.count):\(name)|\(s.st_ino)|\(s.st_mode)|\(s.st_size)|\(s.st_ctimespec.tv_sec)|\(s.st_ctimespec.tv_nsec)|"
                hash.update(data:Data(info.utf8))
                switch s.st_mode & S_IFMT {
                case S_IFDIR:
                    try walk(openat(fd,name,O_RDONLY|O_DIRECTORY|O_NOFOLLOW),expected:Mark(s),depth:depth+1)
                case S_IFREG:
                    bytes += s.st_size
                    count += 1
                    if count % 1024 == 0 { tick() }
                case S_IFLNK: break
                default: throw Issue("Berisi file khusus")
                }
            }
            guard fstat(fd,&here) == 0, Mark(here) == expected else { throw Issue("Folder berubah") }
        }
        try walk(Darwin.open(url.path,O_RDONLY|O_DIRECTORY|O_NOFOLLOW),expected:initial,depth:0)
        return (bytes,count,Data(hash.finalize()))
    }

    func inspectModules(_ path: String, tick: () -> Void = {}) throws -> ModuleSnapshot {
        let parts = path.split(separator:"/")
        guard dynamic, parts.last == "node_modules",
              !parts.dropLast().contains(where: { $0.lowercased() == "node_modules" }),
              !root.pathComponents.contains(where: { $0.lowercased() == "node_modules" })
        else { throw Issue("Pilih folder induk proyek") }
        let (url,mark) = try locate(path,dir:true)
        let prefix = String(path.dropLast("node_modules".count))
        let manifest = try? locate(prefix+"package.json")
        let locks = ["package-lock.json","npm-shrinkwrap.json","pnpm-lock.yaml","yarn.lock","bun.lock","bun.lockb"]
        let lock = locks.first { ((try? locate(prefix+$0).1.n) ?? 0) > 0 } ?? ""
        let lockMark = lock.isEmpty ? nil : try locate(prefix+lock).1
        var reason = ""
        var bytes: Int64 = 0, count = 0, signature = Data()
        do {
            (bytes,count,signature) = try measureModules(url,mark,tick:tick)
            guard let (package,stamp) = manifest, stamp.n > 0, stamp.n < 8_388_608,
                  let json = try? Data(contentsOf:package),
                  (try? JSONSerialization.jsonObject(with:json)) is [String:Any]
            else { throw Issue("Periksa package.json") }
            if lockMark == nil { throw Issue("Tanpa lockfile") }
            if count == 0 { throw Issue("Kosong") }
        } catch {
            if stop { throw Issue("Pemindaian dibatalkan.") }
            reason = error.localizedDescription
        }
        let row = ModuleRow(id:UUID().uuidString,path:url.path,size:bytes,count:count,lock:lock,reason:reason)
        return ModuleSnapshot(row:row,path:path,folder:mark,manifest:manifest?.1,lockfile:lockMark,fingerprint:signature)
    }

    func moveModules(_ old: ModuleSnapshot, move: (URL) throws -> Void) throws {
        try checkVolume()
        guard old.row.reason.isEmpty, moduleSnapshots[old.row.id] != nil else { throw Issue("Folder dilindungi") }
        let current = try inspectModules(old.path)
        guard current.row.reason.isEmpty, old.folder == current.folder,
              old.manifest == current.manifest, old.lockfile == current.lockfile,
              old.fingerprint == current.fingerprint else { throw Issue("Isi berubah. Pindai ulang.") }
        let (url,mark) = try locate(old.path,dir:true)
        guard !stop, mark == old.folder else { throw Issue("Dihentikan atau folder berubah") }
        try move(url)
        moduleSnapshots.removeValue(forKey:old.row.id)
    }
}

set -eu
python3 build.py
swiftc -swift-version 5 -module-cache-path "$PWD/cache" -O main.swift Engine.swift Scanner.swift FolderUI.swift Digest.swift -o 'Kelola Data Ext.app/Contents/MacOS/KelolaDataExt'
codesign --force --sign - 'Kelola Data Ext.app'
codesign --verify --strict --verbose=2 'Kelola Data Ext.app'

set -eu
python3 build.py
swiftc -swift-version 5 -module-cache-path "$PWD/cache" -O main.swift Engine.swift Scanner.swift Modules.swift ModuleUI.swift FolderUI.swift Digest.swift -o 'Fileman.app/Contents/MacOS/Fileman'
codesign --force --sign - 'Fileman.app'
codesign --verify --strict --verbose=2 'Fileman.app'

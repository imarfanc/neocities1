# Optional Phase 1 helpers for macOS

These are independent, manual zsh scripts for an extra copy of a **folder of ordinary local files**. They are not Time Machine, a complete Mac backup, a restore test, or permission to erase. Nothing on the page executes them. No administrator privileges, installation, or network service is required.

1. Download only the scripts you want. Open them in a text editor and review them. The repository stores them as `.zsh.txt` so they are served as plain text. The download links suggest `.zsh`; use the actual filename in Terminal.
2. Save work, close apps, and download any cloud-only files. Pick a stable source folder and a trusted, mounted, separate external volume with enough space, preferably encrypted APFS. Do not use the Time Machine volume. Check the mount and paths yourself. Do not use a system folder, entire home directory or active library.
3. In Terminal, replace the example paths below. Always quote paths. Use `/bin/zsh -f`, never `sudo`. Each command needs two paths. The inventory and copy require a **new folder name** under an existing parent outside the source. They refuse existing targets and do not merge, remove or rotate backups. Verification reads an **existing copy**.

```sh
/bin/zsh -f "$HOME/Downloads/inventory.zsh" "$HOME/Documents/Project" "/Volumes/My Drive/Project list 1"
/bin/zsh -f "$HOME/Downloads/copy-folder.zsh" "$HOME/Documents/Project" "/Volumes/My Drive/Project copy 1"
/bin/zsh -f "$HOME/Downloads/verify-folder.zsh" "$HOME/Documents/Project" "/Volumes/My Drive/Project copy 1"
```

- **Inventory** writes `inventory.tsv`: regular file sizes in bytes and quoted relative paths, including hidden files. No file contents are copied. Links and special files are omitted. Treat the list as sensitive; use a text editor, not a spreadsheet.
- **Copy** uses macOS `ditto`. Filesystem support for attributes and permissions varies. Copies are not encrypted by this script. Links and special files are unsupported. Avoid nested mounts, changing files, shared writable paths and case-colliding names.
- **Verify** checks that source directories exist in the copy and compares each regular file byte for byte. Stops on the first problem. It ignores extra destination files, permissions, timestamps, extended attributes and resource forks. It cannot check whether you selected everything you need or whether the destination is a separate device.

Errors return a nonzero exit status. Inaccessible files, permissions, interruptions or a full disk can leave a partial output. Keep the original, investigate the error and retry with a fresh name. Never trust a partial copy. Open sample files from the external drive and test your actual backup before resetting.

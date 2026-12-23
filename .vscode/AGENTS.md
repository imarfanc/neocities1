# how i like cursor / vs code for this repo

when asked to set up the editor, make `.vscode/` match this. comment settings.json in boxed sections (layout, icons, editor, terminal, git, theme).

## look

- layout: activity bar on top, command center on, no panel or secondary sidebar labels, zoom 0
- icons: `icons2`, my custom extension (`workbench.iconTheme: icons2`). if it isn't installed, install its vsix (see extensions). only if you can't find the vsix, install material-icon-theme (icon pack none)
- theme: one per repo so windows are easy to tell apart (e.g. Red, Tomorrow Night Blue)

## editing

- editor: Hack Nerd Font Mono 12, format on save, lf, final newline, trim whitespace
- explorer: no confirm on delete, paste or drag
- git: autofetch on, smart commit off
- source control changes: view as tree, not list (`scm.defaultViewMode: tree`)

## terminal

- terminal: MesloLGS Nerd Font 12, line height 1, line cursor
- terminal tabs: always shown, on the left (`terminal.integrated.tabs.hideCondition: never`, `tabs.location: left`)
- terminal keeper (`sessions.json`, theme tribe, start on open): `claude --effort low --model sonnet`, `opencode`, `codex`, `./serve.py`, a plain terminal

## extensions

recommend these in `extensions.json`:

- terminal-keeper
- material-icon-theme, only if the icons2 vsix can't be found

local, not in the marketplace:

- icons2 (`local.icons2`): look for the vsix first, newest version in `~/Documents/GitHub/apps1/vscode1/icons2/release/` (now `icons2-0.2.0.vsix`)

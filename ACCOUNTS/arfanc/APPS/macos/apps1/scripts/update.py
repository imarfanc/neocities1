#!/usr/bin/env python3
"""Refresh data/*.yaml and data/icons/ from this Mac. Run by hand; the page never runs it.

Needs Homebrew, node and a network connection. Cask icons and categories come from
CaskFlow, the public catalogue CaskHub uses. Your edits to the KEEP fields, and any
fields you add, survive a refresh. Entries with `manual: true` are left untouched.
"""
import json
import os
import plistlib
import re
import subprocess
import tempfile
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime
from pathlib import Path

app_dir = Path(__file__).resolve().parent.parent
data_dir = app_dir / 'data'
icon_dir = data_dir / 'icons'
yaml_library = app_dir.parents[2] / '_shared/vendor/js-yaml/js-yaml.min.js'
roots = [Path('/Applications'), Path.home() / 'Applications']
flow = 'https://github.com/alielsokary/CaskFlow/releases/latest/download/'
flow_icons = 'https://cdn.jsdelivr.net/gh/alielsokary/CaskFlow@icons/'

KEEP = {'name', 'description', 'homepage', 'categories', 'icon', 'note'}
# Every other field this script can write. Anything else in a file was added by hand.
MEASURED = {'token', 'full_token', 'tap', 'app', 'bundle_id', 'source', 'license', 'installed_version', 'installed_from',
            'installed_on', 'updated_on', 'app_version', 'app_build', 'app_updated_on', 'latest_version',
            'download_url', 'sha256', 'download_size', 'auto_updates', 'outdated', 'deprecated', 'disabled',
            'app_found', 'renamed_to', 'command', 'also', 'version', 'path'}
# Not apps someone would reinstall: Apple tools, uninstallers and link handlers.
SKIP = {'Safari', 'Feedback Assistant', 'Uninstall JDownloader', 'Claude Code URL Handler'}
RENAME = {'EeroProduction': 'eero'}

AI, RUNTIME, TERMINAL, HELPER, BUILT_IN, OTHER = (
    'AI tools', 'Languages and packages', 'Terminal and system', 'Installed with apps', 'Built into macOS', 'Other')
OWN, VITE, MACOS, XCODE = 'Its own installer', 'Vite+', 'macOS', 'Xcode Command Line Tools'
# Commands on PATH worth describing: name, group, source, description. A command that isn't
# listed is still found and goes under Other, but it is never run to ask for its version.
TOOLS = {
    'claude': ('Claude Code', AI, OWN, 'Anthropic’s coding agent for the terminal'),
    'codex': ('Codex CLI', AI, OWN, 'OpenAI’s coding agent for the terminal'),
    'opencode': ('OpenCode', AI, OWN, 'Open-source coding agent for the terminal'),
    'pi': ('Pi', AI, OWN, 'Coding agent for the terminal'),
    'ollama': ('Ollama', AI, None, 'Runs AI models on this Mac'),
    'grok-build': ('Grok Build', AI, None, 'Opens the Grok Build editor from Terminal. Cursor is its older name.'),
    'codexbar': ('CodexBar CLI', AI, None, 'Shows usage limits for AI coding tools'),
    'node': ('Node.js', RUNTIME, VITE, 'Runs JavaScript outside the browser'),
    'npm': ('npm', RUNTIME, VITE, 'Node.js package manager'),
    'pnpm': ('pnpm', RUNTIME, OWN, 'Fast, space-saving Node.js package manager'),
    'yarn': ('Yarn', RUNTIME, VITE, 'Node.js package manager'),
    'bun': ('Bun', RUNTIME, VITE, 'JavaScript runtime, bundler and package manager'),
    'deno': ('Deno', RUNTIME, OWN, 'JavaScript and TypeScript runtime'),
    'uv': ('uv', RUNTIME, OWN, 'Python package and version manager'),
    'vp': ('Vite+', RUNTIME, OWN, 'Web development toolchain that also manages Node.js'),
    'vt': ('Val Town CLI', RUNTIME, 'Deno', 'Edits and syncs Val Town projects'),
    'brew': ('Homebrew', TERMINAL, OWN, 'Package manager for tools and apps'),
    'atuin': ('Atuin', TERMINAL, OWN, 'Searchable shell history'),
    'raea': ('raea', TERMINAL, OWN, 'Renders video, motion graphics and games from code'),
    'ardia': ('Ardia CLI', HELPER, 'Ardia.app', 'Controls the Ardia browser'),
    'rex': ('Rex CLI', HELPER, None, 'Controls Rex terminal sessions'),
    'github': ('GitHub Desktop CLI', HELPER, None, 'Opens repositories in GitHub Desktop'),
    'zed-preview': ('Zed CLI', HELPER, None, 'Opens files in Zed Preview'),
    'omniwmctl': ('OmniWM CLI', HELPER, None, 'Controls the OmniWM window manager'),
    'vctool': ('VirtualBuddy CLI', HELPER, None, 'Manages VirtualBuddy virtual machines'),
}
SYSTEM_TOOLS = {
    'curl': (MACOS, 'Transfers data to and from URLs'),
    'ssh': (MACOS, 'Secure login to other computers'),
    'rsync': (MACOS, 'Copies and syncs files'),
    'jq': (MACOS, 'Filters and formats JSON'),
    'sqlite3': (MACOS, 'Opens and queries SQLite databases'),
    'vim': (MACOS, 'Text editor'),
    'zsh': (MACOS, 'The default macOS shell'),
    'bash': (MACOS, 'Older shell, still used by many scripts'),
    'perl': (MACOS, 'Scripting language'),
    'ruby': (MACOS, 'Scripting language'),
    'osascript': (MACOS, 'Runs AppleScript and JavaScript for Automation'),
    'shortcuts': (MACOS, 'Runs shortcuts from the Shortcuts app'),
    'diskutil': (MACOS, 'Manages disks and volumes'),
    'softwareupdate': (MACOS, 'Checks for and installs macOS updates'),
    'networkQuality': (MACOS, 'Tests internet speed'),
    'caffeinate': (MACOS, 'Keeps the Mac awake'),
    'sips': (MACOS, 'Resizes and converts images'),
    'git': (XCODE, 'Version control'),
    'python3': (XCODE, 'Apple’s copy of Python, older than the Homebrew one'),
    'swift': (XCODE, 'Swift compiler and package tools'),
    'clang': (XCODE, 'C, C++ and Objective-C compiler'),
    'make': (XCODE, 'Runs build steps from a Makefile'),
}
# Commands that belong to another tool, so they don't get their own entry.
ALSO = {'opencode': ['opencode2'], 'grok-build': ['cursor'], 'npm': ['npx'], 'pnpm': ['pn', 'pnpx', 'pnx'],
        'yarn': ['yarnpkg'], 'bun': ['bunx'], 'uv': ['uvx'], 'vp': ['vpr', 'vpx'], 'codex': ['codex-code-mode-host'],
        'ssh': ['scp', 'sftp'], 'clang': ['gcc']}
NOT_TOOLS = {'env', 'env.fish', 'rm', 'librewolf'}  # Shell setup files and wrappers.
VERSION_ARGS = {'ssh': ['-V'], 'softwareupdate': None, 'raea': None, 'osascript': None, 'shortcuts': None, 'diskutil': None,
                'networkQuality': None, 'caffeinate': None, 'sips': None, 'rsync': None}


def run(*command, stdin=None):
    return subprocess.run(command, check=True, capture_output=True, text=True, input=stdin).stdout


def fetch(url, method='GET', headers={}, timeout=20):
    request = urllib.request.Request(url, method=method, headers={'User-Agent': 'curl/8', **headers})
    return urllib.request.urlopen(request, timeout=timeout)


def fetch_json(url):
    with fetch(url) as response:
        return json.load(response)


def size(url):
    """Download size in bytes, without downloading the file."""
    headers = {'Authorization': 'Bearer QQ=='} if url.startswith('https://ghcr.io/') else {}
    for method, extra in (('HEAD', {}), ('GET', {'Range': 'bytes=0-0'})):
        try:
            with fetch(url, method, {**headers, **extra}) as response:
                if response.headers.get_content_type() == 'text/html':
                    continue
                total = response.headers.get('Content-Range', '').rpartition('/')[2] or response.headers.get('Content-Length')
                if total and total.isdigit() and int(total) > 1:
                    return int(total)
        except OSError:
            pass
    return None


def day(timestamp):
    return datetime.fromtimestamp(timestamp).strftime('%Y-%m-%d') if timestamp else None


def local_day(text):
    return datetime.fromisoformat(text.replace('Z', '+00:00')).astimezone().strftime('%Y-%m-%d') if text else None


def slug(text):
    return re.sub(r'[^a-z0-9]+', '-', text.lower()).strip('-')


def read_json(path):
    return json.loads(path.read_text()) if path.is_file() else {}


def status(item, kind):
    if not item[kind]:
        return False
    date = item['deprecation_date' if kind == 'deprecated' else 'disable_date']
    reason = item['deprecation_reason' if kind == 'deprecated' else 'disable_reason']
    return ', '.join(filter(None, [reason and reason.replace('_', ' '), date])) or True


def bundle(path):
    for info in (path / 'Contents/Info.plist', *path.glob('Wrapper/*.app/Info.plist')):
        if info.is_file():
            with info.open('rb') as file:
                values = plistlib.load(file)
            return {'bundle_id': values.get('CFBundleIdentifier'), 'app_version': values.get('CFBundleShortVersionString'), 'app_build': values.get('CFBundleVersion')}
    return {}


# Collect everything from this Mac first.
brew = json.loads(run('brew', 'info', '--json=v2', '--installed'))
prefix = Path(run('brew', '--prefix').strip())
listed = run('brew', 'list', '--cask', '-1').split()
profile = json.loads(run('system_profiler', 'SPApplicationsDataType', '-json'))['SPApplicationsDataType']
installed = {}
for app in profile:
    path = Path(app.get('path', ''))
    if any(root in path.parents for root in roots) and path.stem not in SKIP and 'Wrapper' not in path.parts:
        installed[path] = app

catalogue = fetch_json(flow + 'categories.json')
labels = {key: value['displayName'] for key, value in catalogue['categories'].items()}
token_for_app = {identity['bundleIdentifier']: token for token, identities in catalogue['appIdentities'].items()
                 for identity in identities}
token_categories = {**fetch_json(flow + 'tap-categories.json').get('casks', {}), **catalogue['tokenToCategory']}


def categories(*tokens):
    # Variants such as zed@preview share the category of the main cask.
    for token in [*tokens, *(token.partition('@')[0] for token in tokens)]:
        if found := token_categories.get(token):
            return [labels.get(key, key) for key in [found['primary'], *found.get('secondary', [])]]
    return None


def app_fields(path):
    return {'app': path.name, **bundle(path), 'app_updated_on': local_day(installed[path].get('lastModified'))}


casks, claimed, icon_paths = [], set(), {}
known = {cask['token'] for cask in brew['casks']}
renamed = {old: cask['full_token'] for cask in brew['casks'] for old in cask.get('old_tokens') or []}
for cask in brew['casks']:
    targets = []
    for artifact in cask['artifacts']:
        if 'app' in artifact:
            target = next((x['target'] for x in artifact['app'] if isinstance(x, dict)), artifact['app'][0])
            targets.append(Path(target).name)
    if not targets:  # Installer-based casks don't name their app.
        targets = [p.name for p in installed if p.stem.lower().startswith(cask['name'][0].lower())]
    path = next((p for p in installed if p.name in targets), None)
    receipt = read_json(prefix / 'Caskroom' / cask['token'] / '.metadata/INSTALL_RECEIPT.json')
    entry = {
        'name': RENAME.get(path.stem, installed[path]['_name']) if path else cask['name'][0],
        'description': cask['desc'], 'categories': categories(cask['full_token'], cask['token']),
        'token': cask['token'], 'full_token': cask['full_token'], 'tap': cask['tap'], 'homepage': cask['homepage'],
        'app_found': bool(path), **(app_fields(path) if path else {}),
        'installed_version': cask['installed'], 'installed_from': receipt.get('source', {}).get('tap') or cask['tap'],
        'installed_on': day(receipt.get('time')),
        'latest_version': cask['version'], 'download_url': cask['url'],
        'sha256': None if cask['sha256'] == 'no_check' else cask['sha256'],
        'auto_updates': bool(cask['auto_updates']), 'outdated': cask['outdated'],
        'deprecated': status(cask, 'deprecated'), 'disabled': status(cask, 'disabled'),
    }
    if path:
        claimed.add(path)
    icon_paths[slug(cask['token'])] = (cask['token'], path)
    casks.append((slug(cask['token']), entry))
for token in listed:
    if token not in known:
        folder = prefix / 'Caskroom' / token
        receipt = read_json(folder / '.metadata/INSTALL_RECEIPT.json')
        source = receipt.get('source', {})
        icon_paths[slug(token)] = (token, None)
        casks.append((slug(token), {
            'name': token, 'categories': categories(token), 'token': token, 'tap': source.get('tap'), 'app_found': False,
            'installed_version': source.get('version'), 'installed_from': source.get('tap'),
            'installed_on': day(receipt.get('time')), 'renamed_to': renamed.get(token),
            'note': f'Old name for {renamed[token]}.' if token in renamed else None}))

apps = []
for path, app in installed.items():
    if path in claimed:
        continue
    origin = app.get('obtained_from', '')
    source = ('Setapp' if 'Setapp' in path.parts else 'App Store' if 'app_store' in origin
              else 'My own build' if origin == 'unknown' else 'Direct download')
    icon_paths[slug(path.stem)] = (None, path)
    fields = app_fields(path)
    apps.append((slug(path.stem), {'name': RENAME.get(path.stem, app['_name']), 'source': source,
                                   'categories': categories(token_for_app.get(fields.get('bundle_id'), '')), **fields}))

formulae = []
for item in brew['formulae']:
    keg = item['installed'][-1]
    if not keg['installed_on_request']:
        continue
    bottles = (item.get('bottle') or {}).get('stable', {}).get('files', {})
    bottle = next((bottles[tag] for tag in bottles if tag.startswith('arm64_') and 'linux' not in tag), bottles.get('all'))
    source = item['urls']['stable']
    if keg['poured_from_bottle'] and bottle:
        source = {'url': bottle['url'], 'checksum': bottle['sha256']}
    cellar = (prefix / 'Cellar' / item['name']).stat()
    receipt = read_json(prefix / 'Cellar' / item['name'] / keg['version'] / 'INSTALL_RECEIPT.json')
    formulae.append((None, {
        'name': item['name'], 'description': item['desc'], 'token': item['name'], 'full_token': item['full_name'],
        'tap': item['tap'], 'homepage': item['homepage'], 'license': item['license'],
        'installed_version': keg['version'], 'installed_from': 'bottle' if keg['poured_from_bottle'] else 'source',
        'installed_on': day(cellar.st_birthtime), 'updated_on': day(receipt.get('time') or keg['time']),
        'latest_version': item['versions']['stable'] + (f"_{item['revision']}" if item['revision'] else ''),
        'download_url': source['url'], 'sha256': source.get('checksum'),
        'outdated': item['outdated'], 'deprecated': status(item, 'deprecated'), 'disabled': status(item, 'disabled')}))



def tool_version(command, path):
    """Use the app's version for commands inside an app; otherwise ask a known command."""
    bundle_path = next((parent for parent in path.resolve().parents if parent.suffix == '.app'), None)
    if bundle_path:
        return bundle(bundle_path).get('app_version')
    arguments = VERSION_ARGS.get(command, ['--version'])
    if arguments is None:
        return None
    try:
        # Run from the home folder so a project's settings can't change the answer.
        result = subprocess.run([path, *arguments], capture_output=True, text=True, timeout=15, stdin=subprocess.DEVNULL,
                                cwd=Path.home(), env={**os.environ, 'NO_COLOR': '1', 'PATH': ':'.join(map(str, search_path))})
    except (OSError, subprocess.TimeoutExpired):
        return None
    lines = [line for line in (result.stdout + result.stderr).splitlines() if '://' not in line]
    match = re.search(r'\d+\.\d+(?:\.\d+)*(?:-[\w.]+)?', '\n'.join(lines))
    return match and match[0]


# Ask a login shell for PATH, so this finds the same commands as Terminal.
search_path = [Path(part) for part in dict.fromkeys(
    run('zsh', '-lic', 'print -r -- "PATH=$PATH"').rpartition('PATH=')[2].strip().split(':')) if part]
system_folders = {'/usr/bin', '/bin', '/usr/sbin', '/sbin'}
aliases = {alias for names in ALSO.values() for alias in names}
commands = {}
for folder in search_path:
    if str(folder) in system_folders or folder.parts[1:2] in (('System',), ('var',)) or not folder.is_dir():
        continue
    for path in sorted(folder.iterdir()):
        # exists() follows links, so commands left behind by a deleted app are skipped.
        if (path.name.startswith('.') or path.name in NOT_TOOLS | aliases or path.name in commands
                or not path.exists() or not os.access(path, os.X_OK) or prefix / 'Cellar' in path.resolve().parents):
            continue
        commands[path.name] = path


def show_path(path):
    return str(path).replace(str(Path.home()), '~', 1)


def tool_entry(item):
    command, path, name, group, source, about = item
    inside = next((parent.name for parent in path.resolve().parents if parent.suffix == '.app'), None)
    also = [alias for alias in ALSO.get(command, []) if any((folder / alias).exists() for folder in search_path)]
    return {'name': name, 'description': about, 'categories': [group], 'command': command, 'also': also or None,
            'version': tool_version(command, path) if group != OTHER else None,
            'installed_from': source or inside, 'path': show_path(path)}


wanted_tools = [(command, path, *TOOLS.get(command, (command, OTHER, None, None))) for command, path in commands.items()]
for command, (source, about) in SYSTEM_TOOLS.items():
    path = next((Path(folder) / command for folder in ('/usr/bin', '/bin', '/usr/sbin') if (Path(folder) / command).exists()), None)
    if path:
        wanted_tools.append((command, path, command, BUILT_IN, source, about))
with ThreadPoolExecutor(6) as pool:
    tools = [(None, entry) for entry in pool.map(tool_entry, wanted_tools)]

# Then fetch download sizes and CaskHub's icons, a few at a time.
icon_dir.mkdir(parents=True, exist_ok=True)


def add_size(record):
    if record[1].get('download_url'):
        record[1]['download_size'] = size(record[1]['download_url'])


def fetch_icon(item):
    name, (token, _) = item
    try:
        with fetch(flow_icons + urllib.request.quote(token) + '.png') as response:
            content = response.read(5_000_000)
        if not content.startswith(b'\x89PNG'):
            return False
        (icon_dir / f'{name}.png').write_bytes(content)
        run('sips', '-Z', '128', str(icon_dir / f'{name}.png'))
        return True
    except (OSError, subprocess.CalledProcessError):
        return False


with ThreadPoolExecutor(8) as pool:
    list(pool.map(add_size, casks + formulae))
    wanted = [item for item in icon_paths.items() if item[1][0]]
    fetched = {item[0] for item, done in zip(wanted, pool.map(fetch_icon, wanted)) if done}

# Everything else uses the icon of the app on this Mac.
draw = '''ObjC.import('AppKit');
function run(args) {
  for (let i = 0; i < args.length; i += 2) {
    const icon = $.NSWorkspace.sharedWorkspace.iconForFile(args[i]);
    const rep = $.NSBitmapImageRep.alloc.initWithBitmapDataPlanesPixelsWidePixelsHighBitsPerSampleSamplesPerPixelHasAlphaIsPlanarColorSpaceNameBytesPerRowBitsPerPixel(null, 128, 128, 8, 4, true, false, $.NSCalibratedRGBColorSpace, 0, 0);
    $.NSGraphicsContext.setCurrentContext($.NSGraphicsContext.graphicsContextWithBitmapImageRep(rep));
    $.NSGraphicsContext.currentContext.imageInterpolation = 3;
    icon.drawInRect($.NSMakeRect(0, 0, 128, 128));
    rep.representationUsingTypeProperties(4, $()).writeToFileAtomically(args[i + 1], true);
  }
}'''
local = [part for name, (_, path) in icon_paths.items() if path and name not in fetched
         for part in (str(path), str(icon_dir / f'{name}.png'))]
if local:
    run('osascript', '-l', 'JavaScript', '-e', draw, *local)

# Merge with the current files, then write them back.
load = 'const y=require(process.argv[1]);process.stdout.write(JSON.stringify(y.load(require("fs").readFileSync(0,"utf8"),{schema:y.CORE_SCHEMA})||[]))'
dump = 'const y=require(process.argv[1]);process.stdout.write(y.dump(JSON.parse(require("fs").readFileSync(0,"utf8")),{schema:y.CORE_SCHEMA,lineWidth:-1}))'


def save(filename, about, records, key):
    target = data_dir / filename
    old = json.loads(run('node', '-e', load, str(yaml_library), stdin=target.read_text())) if target.is_file() else []
    before = {str(entry.get(key)): entry for entry in old}
    result = [entry for entry in old if entry.get('manual')]
    skip = {str(entry.get(key)) for entry in result}
    for name, entry in sorted(records, key=lambda record: record[1]['name'].lower()):
        if entry[key] in skip:
            continue
        if name and (icon_dir / f'{name}.png').is_file():
            entry['icon'] = f'icons/{name}.png'
        mine = {k: v for k, v in before.get(entry[key], {}).items() if k in KEEP or k not in MEASURED}
        result.append({k: v for k, v in {**entry, **mine}.items() if v is not None})
    header = (f'# {about}\n# Edit freely. scripts/update.py refreshes measured fields but keeps your changes to\n'
              '# name, description, homepage, categories, icon and note, plus any fields you add.\n'
              '# Add `manual: true` to an entry to stop updates to it. Comments are not kept.\n')
    if filename in ('casks.yaml', 'formulae.yaml'):
        header += '# download_url, sha256 and download_size (bytes) describe latest_version.\n'
    header += '\n'
    text = run('node', '-e', dump, str(yaml_library), stdin=json.dumps(result))
    # Blank line between entries. Only entries start in the first column; their fields are indented.
    text = re.sub(r'\n(?=- )', '\n\n', text)
    target.write_text(header + text)
    print(filename, len(result))


save('casks.yaml', 'Homebrew casks. installed_on is when Homebrew last installed or upgraded the cask.', casks, 'token')
save('apps.yaml', 'Apps installed without a Homebrew cask.', apps, 'app')
save('formulae.yaml', 'Homebrew formulae installed on request. Dependencies are left out.', formulae, 'token')
save('tools.yaml', 'Command-line tools found on PATH. Homebrew formulae are in formulae.yaml.', tools, 'command')

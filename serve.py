#!/usr/bin/env -S uv run --no-project --script
# /// script
# dependencies = ["pyfiglet==1.0.4"]
# ///
import errno, http.client, io, json, os, select, shutil, signal, subprocess, sys, termios, tty
from functools import lru_cache
from html.parser import HTMLParser
from urllib.parse import parse_qs, quote, urlsplit
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

# ── Repository launchers ──────────────────────────────────────────────
# Change either default and restart the preview. Reload the page to see
# the new buttons. The terminal shortcuts stay the same.
#
# [g] New Rex tab    grok | codex | claude | freehand | pi
# [i] Desktop IDE    grok | vscode | antigravity
AGENT = os.getenv('PREVIEW_AGENT', 'grok')
IDE = os.getenv('PREVIEW_IDE', 'grok')

# Agent commands run from the repository root. Add new tools here.
AGENTS = {
    'grok': ('Grok Build', 'grok'),
    'codex': ('Codex', 'codex'),
    'claude': ('Claude Code', 'claude'),
    'freehand': ('FreeHand', 'freehand'),
    'pi': ('Pi', 'pi'),
}

# Display name and macOS bundle ID. Grok Build IDE uses Cursor's ID.
EDITORS = {
    'grok': ('Grok Build IDE', 'com.todesktop.230313mzl4w4u92'),
    'vscode': ('VS Code', 'com.microsoft.VSCode'),
    'antigravity': ('Antigravity IDE', 'com.google.antigravity-ide'),
}

if AGENT not in AGENTS or IDE not in EDITORS:
    sys.exit(f'Choose an agent ({", ".join(AGENTS)}) and IDE ({", ".join(EDITORS)}).')
agent_name, agent_command = AGENTS[AGENT]
ide_name, ide_bundle = EDITORS[IDE]

# ── Local preview ─────────────────────────────────────────────────────
# Bind only to this Mac. Set PORT to override the default for one run.
name = 'neocities1 preview'
host = '127.0.0.1'
port = os.getenv('PORT') or '8055'
if not port.isdecimal() or not 1 <= int(port) <= 65535:
    sys.exit('PORT must be a number from 1 to 65535.')
port = int(port)
url = f'http://{host}:{port}/'
root = Path(__file__).resolve().parent
os.chdir(root)
content = Path('ACCOUNTS')
# Only these file types are served from the repository.
assets = '.html .htm .js .mjs .css .json .yaml .yml .csv .txt .md .svg .png .jpg .jpeg .gif .webp .ico .woff .woff2'.split()


def pages():
    # Keep URLs repository-relative; only index the content tree, not preview tools.
    if content.is_dir() and not content.is_symlink():
        for folder, dirs, files in os.walk(content):
            dirs[:] = sorted(d for d in dirs if not d.startswith('.') and d != 'node_modules')
            for file in sorted(files):
                path = Path(folder, file)
                if (not file.startswith('.') and path.suffix.lower() in ('.html', '.htm')
                        and not path.is_symlink() and path.is_file()):
                    yield path.as_posix()
    # This standalone dashboard was browsable before the accounts moved.
    dashboard = Path('src/neocities-dashboard.html')
    if dashboard.is_file() and dashboard.resolve() == root / dashboard:
        yield dashboard.as_posix()


class IconParser(HTMLParser):
    base = icon = None

    def handle_starttag(self, tag, attrs):
        if tag not in ('link', 'base'):
            return
        values = dict(attrs)
        if tag == 'base' and not self.base:
            self.base = values.get('href')
        if tag == 'link' and not self.icon and 'icon' in (values.get('rel') or '').lower().split():
            self.icon = values.get('href')


@lru_cache(maxsize=1024)
def page_icon(path, modified, size):
    # Icons are optional. Bound the cost even for large bookmark exports.
    parser = IconParser()
    with path.open('rb') as file:
        head = file.read(32768).decode('utf-8', errors='replace')
    parser.feed(head.split('</head>', 1)[0])
    if parser.icon and not parser.icon.startswith('data:'):
        return {'href': parser.icon, 'base': parser.base}


def catalog(paths):
    icons, manifests = {}, set()
    for filename in paths:
        page = Path(filename)
        manifest = page.with_name('_app.yaml')
        if manifest.is_file() and not manifest.is_symlink():
            manifests.add(str(manifest))
        try:
            info = page.stat()
            icon = page_icon(page, info.st_mtime_ns, info.st_size)
            if icon:
                icons[filename] = icon
        except (OSError, ValueError):
            continue
    return {'paths': paths, 'icons': icons, 'manifests': sorted(manifests),
            'launchers': {'agent': agent_name, 'ide': ide_name, 'grokIcon': IDE == 'grok',
                          'preview': name}}


def open_agent():
    executable = shutil.which(agent_command)
    if not executable:
        raise FileNotFoundError(f'{agent_name} unavailable')
    subprocess.run(['rex', 'window', 'new', '--cwd', str(root), '--shell=none',
                    f'{agent_name} · {root.name}', '--', executable],
                   check=True, timeout=12, stdout=subprocess.DEVNULL)


def open_ide():
    subprocess.run(['/usr/bin/open', '-b', ide_bundle, str(root)],
                   check=True, timeout=12)


class Preview(SimpleHTTPRequestHandler):
    def do_POST(self):
        action = {'/_open-agent': open_agent, '/_open-ide': open_ide}.get(self.path)
        if action is None:
            return self.send_error(404)
        authority = self.headers.get('Host')
        if (authority not in (f'{host}:{port}', f'localhost:{port}')
                or self.headers.get('Origin') != f'http://{authority}'
                or self.headers.get('X-Preview') != name):
            return self.send_error(403)
        try:
            action()
        except (OSError, subprocess.SubprocessError):
            return self.send_error(503)
        self.send_response(204)
        self.end_headers()


    def log_message(self, *args):
        pass

    def end_headers(self):
        self.send_header('X-Preview', name)
        self.send_header('Cache-Control', 'no-store')
        self.send_header('X-Content-Type-Options', 'nosniff')
        super().end_headers()

    def send_head(self):
        if urlsplit(self.path).path == '/_pages.json':
            paths = list(pages())
            metadata = parse_qs(urlsplit(self.path).query).get('metadata') == ['1']
            data = json.dumps(catalog(paths) if metadata else paths).encode()
            self.send_response(200)
            self.send_header('Content-Type', 'application/json')
            self.send_header('Content-Length', str(len(data)))
            self.end_headers()
            return io.BytesIO(data)

        path = Path(self.translate_path(self.path))
        # Redirect old bookmarks, without shadowing current routes or files.
        redirect = False
        relative = path.relative_to(root)
        if not path.exists() and relative.parts:
            candidate = root / content / relative
            if relative.parts and (root / content / relative.parts[0]).is_dir():
                path = candidate
                redirect = True
        target = path
        if path.is_dir():
            path /= 'index.html'
        if (path.suffix.lower() not in assets or not path.is_file() or path.resolve() != path
                or any(p.startswith('.') or p == 'node_modules' for p in path.relative_to(root).parts)):
            return self.send_error(404)
        if redirect:
            location = '/' + quote(target.relative_to(root).as_posix())
            if target.is_dir():
                location += '/'
            query = urlsplit(self.path).query
            self.send_response(302)
            self.send_header('Location', location + ('?' + query if query else ''))
            self.send_header('Content-Length', '0')
            self.end_headers()
            return None
        return super().send_head()


def paint(code, text):
    return f'\033[{code}m{text}\033[0m' if sys.stdout.isatty() and 'NO_COLOR' not in os.environ else text


def show_status(status):
    width = max(1, shutil.get_terminal_size().columns - 2)
    if sys.stdout.isatty():
        from pyfiglet import FontNotFound, figlet_format
        colors = ('1;35', '1;35', '1;34', '1;36', '1;32', '1;33')
        for font in (os.getenv('FONT') or 'ansi_shadow', 'small'):
            try:
                lines = figlet_format('neocities1', font=font, width=240).rstrip().splitlines()
            except FontNotFound:
                continue
            if lines and max(map(len, lines)) <= width:
                print()
                for i, line in enumerate(lines):
                    print('  ' + paint(colors[i % len(colors)], line))
                break
    rule = paint('2', '  ' + '─' * min(40, width))
    print(rule)
    print(f"  {paint('32', '●')} {paint('1', name)}  {paint('2', status)}")
    print("    " + paint('4;36', url))
    print(rule, flush=True)


try:
    server = ThreadingHTTPServer((host, port), Preview)
except OSError as error:
    if error.errno != errno.EADDRINUSE:
        raise
    try:
        conn = http.client.HTTPConnection(host, port, timeout=1)
        conn.request('HEAD', '/')
        if conn.getresponse().getheader('X-Preview') == name:
            show_status('Already running')
            sys.exit(0)
    except (OSError, http.client.HTTPException):
        pass
    sys.exit(f'Port {port} is busy. Try PORT={8056 if port == 8055 else 8055} ./serve.py')


def shortcut(key):
    try:
        if key == 'g':
            open_agent()
        elif key == 'i':
            open_ide()
        elif key == 'c':
            subprocess.run(['pbcopy'], input=url.encode(), check=True)
            print('  ' + paint('32', '✓') + ' Link copied')
        elif key in ('a', 'b'):
            app = 'Ardia' if key == 'a' else 'Google Chrome'
            subprocess.run(['open', '-a', app, url], check=True)
    except (OSError, subprocess.SubprocessError) as error:
        print(f'  Could not run shortcut. {error}')


show_status('Running')
with server:
    try:
        if sys.stdin.isatty():
            fd = sys.stdin.fileno()
            keys = (('b', 'open in chrome'), ('a', 'open in ardia'), ('g', f'{agent_name} in Rex'),
                    ('i', ide_name), ('c', 'copy link'), ('x', 'stop server'))
            print('\n' + '\n'.join(f"  {paint('1;97;45', f' {k} ')}  {label}" for k, label in keys) + '\n')
            for sig in (signal.SIGTERM, signal.SIGHUP):
                signal.signal(sig, lambda *_: sys.exit(0))
            saved = termios.tcgetattr(fd)
            try:
                tty.setcbreak(fd)
                while True:
                    ready, _, _ = select.select([server, fd], [], [])
                    if server in ready:
                        server.handle_request()
                    if fd in ready:
                        key = os.read(fd, 1).decode(errors='ignore').lower()
                        if key in ('', 'x'):
                            break
                        shortcut(key)
            finally:
                termios.tcsetattr(fd, termios.TCSADRAIN, saved)
        else:
            print('  Ctrl-C to stop')
            server.serve_forever()
    except KeyboardInterrupt:
        pass
print(paint('2', f'  ○ {name} stopped'))

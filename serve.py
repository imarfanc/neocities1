#!/usr/bin/env -S uv run --no-project --script
import errno, http.client, io, json, os, select, signal, subprocess, sys, termios, tty
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

name = 'neocities1 preview'
host = '127.0.0.1'
port = os.getenv('PORT') or '8055'
if not port.isdecimal() or not 1 <= int(port) <= 65535:
    sys.exit('PORT must be a number from 1 to 65535.')
port = int(port)
url = f'http://{host}:{port}/'
root = Path(__file__).resolve().parent
os.chdir(root)
assets = '.html .htm .js .mjs .css .json .csv .txt .md .svg .png .jpg .jpeg .gif .webp .ico .woff .woff2'.split()


def pages():
    for folder, dirs, files in os.walk('.'):
        dirs[:] = [d for d in dirs if not d.startswith('.') and d != 'node_modules']
        for file in files:
            path = Path(folder, file)
            if (not file.startswith('.') and path.suffix.lower() in ('.html', '.htm')
                    and str(path) not in ('index.html', 'src/viewer.html', 'src/sidebar.html') and not path.is_symlink()):
                yield str(path)


class Preview(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass

    def end_headers(self):
        self.send_header('X-Preview', name)
        self.send_header('Cache-Control', 'no-store')
        self.send_header('X-Content-Type-Options', 'nosniff')
        super().end_headers()

    def send_head(self):
        path = Path(self.translate_path(self.path))
        if path == root / '_pages.json':
            data = json.dumps(list(pages())).encode()
            self.send_response(200)
            self.send_header('Content-Type', 'application/json')
            self.send_header('Content-Length', str(len(data)))
            self.end_headers()
            return io.BytesIO(data)

        if path.is_dir():
            path /= 'index.html'
        if (path.suffix.lower() not in assets or not path.is_file() or path.resolve() != path
                or any(p.startswith('.') or p == 'node_modules' for p in path.relative_to(root).parts)):
            return self.send_error(404)
        return super().send_head()


try:
    server = ThreadingHTTPServer((host, port), Preview)
except OSError as error:
    if error.errno != errno.EADDRINUSE:
        raise
    try:
        conn = http.client.HTTPConnection(host, port, timeout=1)
        conn.request('HEAD', '/')
        if conn.getresponse().getheader('X-Preview') == name:
            print(f'  {name} · Already running at {url}')
            sys.exit(0)
    except (OSError, http.client.HTTPException):
        pass
    sys.exit(f'Port {port} is busy. Try PORT={8056 if port == 8055 else 8055} ./serve.py')


def shortcut(key):
    try:
        if key == 'c':
            subprocess.run(['pbcopy'], input=url.encode(), check=True)
            print('  ✓ Link copied')
        elif key in ('a', 'b'):
            app = 'Ardia' if key == 'a' else 'Google Chrome'
            subprocess.run(['open', '-a', app, url], check=True)
    except (OSError, subprocess.CalledProcessError):
        print('  Could not run shortcut.')


print(f'\n  {name}  ● Running\n  {url}', flush=True)
with server:
    try:
        if sys.stdin.isatty():
            fd = sys.stdin.fileno()
            print('  [b] Chrome   [a] Ardia   [c] Copy link   [x] Stop\n')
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
print(f'  ○ {name} stopped')

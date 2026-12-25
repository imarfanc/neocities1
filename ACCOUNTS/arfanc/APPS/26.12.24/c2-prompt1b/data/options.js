const serverProjects = [
  {"name": "home2", "port": 26101, "command": "vpr dev", "enabled": true},
  {"name": "neocities1", "port": 8055, "command": "uv run serve.py", "enabled": true},
  {"name": "agent-spaces1", "port": 8060, "command": "uv run serve.py", "enabled": true},
  {"name": "cf6", "port": 26306, "command": "vpr dev", "enabled": false},
  {"name": "cf5", "port": 26305, "command": "vpr dev", "enabled": false},
  {"name": "t1", "port": 8790, "command": "deno task serve", "enabled": false},
  {"name": "html-library1", "port": 8123, "command": "./serve.sh", "enabled": false},
  {"name": "html-library2pr", "port": 8124, "command": "./serve.sh", "enabled": false},
];

const agentOptions = [
  {"value": "codex", "label": "Codex", "cwd": "~/Documents/GitHub", "enabled": true},
  {"value": "agy", "label": "agy", "cwd": "~/Documents/GitHub", "enabled": true},
  {"value": "claude", "label": "Claude", "cwd": "~/Documents/GitHub", "enabled": true},
  { value: "empty shell", cwd: "~/Documents/GitHub/apps1", label: "apps1", detail: "empty shell", enabled: false, shell: true }
];

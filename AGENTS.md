# neocities1

- accounts live in `ACCOUNTS/<account>/`. keep each account independently publishable, including its own `_shared/` resources.
- keep the local preview in `index.html`, `src/` and root `_shared/`. do not depend on an account or another checkout for preview assets.
- run `./serve.py` (default port 8055). run `node --test tests/*.test.mjs` after changing paths or browser behavior.
- run `node --test tests/preview.mjs` against the running preview with the same `PORT`.

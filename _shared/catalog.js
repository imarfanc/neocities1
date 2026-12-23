import { pageHref } from './tree.js';

const root = new URL('../', import.meta.url);

export async function loadCatalog() {
  const response = await fetch(new URL('_pages.json?metadata=1', root));
  if (!response.ok) throw Error('Page list unavailable');
  const data = await response.json();
  const entries = new Map();
  // Older preview servers only return paths.
  if (Array.isArray(data)) return { paths: data, icons: {}, entries };
  const { paths, icons = {}, manifests = [] } = data;
  if (manifests.length) {
    try {
      await import('./vendor/js-yaml/js-yaml.min.js');
    } catch (error) {
      console.warn('App metadata unavailable:', error);
      return { paths, icons, entries, launchers: data.launchers };
    }
    await Promise.all(manifests.map(async path => {
      try {
        const result = await fetch(new URL(pageHref(path), root));
        if (!result.ok) return;
        const app = window.jsyaml.load(await result.text());
        const directory = path.slice(0, path.lastIndexOf('/') + 1);
        const entry = directory + app.entry;
        if (app.schema_version !== 1 || !paths.includes(entry)) return;
        const title = app.title ?? app.name;
        if (typeof title !== 'string') return;
        entries.set(entry, { title });
        if (typeof app.icon === 'string') {
          const icon = new URL(app.icon, new URL(pageHref(path), root));
          if (icon.origin === root.origin) icons[entry] = { href: icon.href };
        }
      } catch (error) { console.warn('Skipping app manifest:', path, error); }
    }));
  }
  return { paths, icons, entries, launchers: data.launchers };
}

export function collectionFor(params) {
  return params.get('collection') === 'main'
    ? { folder: 'link-viewer', prefix: 'link-viewer-local-', title: 'Main links' }
    : { folder: 'archived-link-viewer', prefix: 'archived-link-viewer-', title: 'Older links' };
}

export function parseLinks(text) {
  const pages = JSON.parse(text);
  function validLink(item) {
    if (typeof item?.name !== 'string' || typeof item.link !== 'string') return false;
    try { return ['http:', 'https:'].includes(new URL(item.link).protocol); }
    catch { return false; }
  }
  const validSection = section => typeof section?.name === 'string' &&
    Array.isArray(section.links) && section.links.every(validLink);
  if (!Array.isArray(pages) || !pages.every(page =>
    Array.isArray(page?.sections) && page.sections.every(validSection))) {
    throw Error('Expected an array of pages with sections and named HTTP(S) links.');
  }
  return pages;
}

// Keep original indices even when sections have identical names, are sorted, or are empty.
export function visiblePages(pages, view) {
  return pages.map((page, pageIndex) => ({
    pageIndex,
    title: page.pageName || 'Untitled Page',
    sections: page.sections.map((section, index) => ({ ...section, index }))
      .filter(section => section.links.length)
      .sort((a, b) => (a.sortOrder || 0) - (b.sortOrder || 0)),
  })).filter(page => page.sections.length && (view === 'all' || view === page.pageIndex));
}

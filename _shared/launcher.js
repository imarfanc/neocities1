// Buttons stay hidden on static copies and outside the local preview.
export function setupLauncher(button, id, launchers) {
  if (!button || !launchers?.preview || !launchers[id] ||
      !['127.0.0.1', 'localhost'].includes(location.hostname)) return;
  const name = launchers[id];
  const label = id === 'agent' ? `${name} in Rex` : `Open in ${name}`;
  button.classList.toggle('grok-icon', id === 'ide' && !!launchers.grokIcon);
  button.textContent = label;
  button.hidden = false;
  button.addEventListener('click', async () => {
    button.disabled = true;
    button.textContent = 'Opening…';
    try {
      const response = await fetch('/_open-' + id, {
        method: 'POST', headers: { 'X-Preview': launchers.preview }
      });
      if (response.status !== 204) throw new Error('Launch failed');
      button.textContent = id === 'agent' ? 'Opened in Rex' : `Opened in ${name}`;
    } catch {
      button.textContent = `Could not open ${name}`;
    }
    setTimeout(() => {
      button.textContent = label;
      button.disabled = false;
    }, 2500);
  });
}

// Cua Driver guide: copy buttons and a setup checklist saved in localStorage.
(() => {
  const KEY = 'arfanc-cua-driver-guide-v1';
  const boxes = [...document.querySelectorAll('input[type="checkbox"][data-step]')];
  const progress = document.getElementById('progress');

  function readState() {
    try {
      return JSON.parse(localStorage.getItem(KEY) || '{}');
    } catch {
      return {};
    }
  }

  function showProgress() {
    const done = boxes.filter((box) => box.checked).length;
    if (progress) progress.textContent = `${done} of ${boxes.length} setup steps checked`;
  }

  const saved = readState();
  boxes.forEach((box) => {
    box.checked = Boolean(saved[box.dataset.step]);
    box.addEventListener('change', () => {
      const state = readState();
      state[box.dataset.step] = box.checked;
      try {
        localStorage.setItem(KEY, JSON.stringify(state));
      } catch {
        // Storage can be blocked; the checklist still works for this visit.
      }
      showProgress();
    });
  });
  showProgress();

  document.querySelectorAll('button[data-copy]').forEach((button) => {
    const label = button.textContent;
    button.addEventListener('click', async () => {
      const text = button.closest('.cmd')?.querySelector('code')?.textContent ?? '';
      try {
        await navigator.clipboard.writeText(text);
        button.textContent = 'Copied';
      } catch {
        button.textContent = 'Select to copy';
      }
      setTimeout(() => { button.textContent = label; }, 1600);
    });
  });
})();

// Copy buttons for the saved prompts.
document.querySelectorAll('button[data-copy]').forEach((button) => {
  const label = button.textContent;
  button.addEventListener('click', async () => {
    const text = button.closest('section').querySelector('.prompt').textContent;
    try {
      await navigator.clipboard.writeText(text);
      button.textContent = 'Copied';
    } catch {
      button.textContent = 'Select to copy';
    }
    setTimeout(() => { button.textContent = label; }, 1600);
  });
});

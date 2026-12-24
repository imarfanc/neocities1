// Copy buttons for the saved prompts.
document.querySelectorAll('button[data-copy]').forEach((button) => {
  const label = button.querySelector('.key-label');
  const original = label.textContent;
  const prompt = document.getElementById(button.dataset.copy);
  const status = button.closest('section').querySelector('.status');
  let timer;

  button.addEventListener('click', async () => {
    clearTimeout(timer);
    label.textContent = original;
    status.textContent = '';
    try {
      await navigator.clipboard.writeText(prompt.textContent);
      label.textContent = 'Copied';
      timer = setTimeout(() => { label.textContent = original; }, 2000);
    } catch {
      // Clipboard blocked or missing: select the text so it can be copied by hand.
      window.getSelection().selectAllChildren(prompt);
      status.textContent = 'The browser blocked copying. The prompt is selected: press ⌘C, or touch and hold it and choose Copy.';
    }
  });
});

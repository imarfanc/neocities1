const model = document.querySelector('#model');
const stages = document.querySelectorAll('[data-stage]');
const stack = model.innerHTML;
const shapes = [
  '<path fill="url(#front)" stroke="#ff9744" d="M-112 -100 0 -44V116L-112 60Z"/><path fill="url(#side)" stroke="#ff7739" d="M112 -100 0 -44V116L112 60Z"/><path fill="url(#top)" stroke="#ffd696" d="M-112 -100 0-156 112-100 0-44Z"/>',
  '<use href="#block"/>',
  stack
];
for (const button of stages) {
  button.onclick = () => {
    model.innerHTML = shapes[button.dataset.stage];
    for (const other of stages) other.setAttribute('aria-pressed', String(button === other));
  };
}
for (const box of document.querySelectorAll('.copy')) {
  const content = box.firstElementChild;
  const button = document.createElement('button');
  button.textContent = 'Copy';
  button.setAttribute('aria-label', 'Copy ' + content.textContent.slice(0, 42));
  button.onclick = async () => {
    try {
      await navigator.clipboard.writeText(content.textContent);
      button.textContent = 'Copied';
    } catch {
      const range = document.createRange();
      range.selectNodeContents(content);
      getSelection().removeAllRanges();
      getSelection().addRange(range);
      button.textContent = 'Press ⌘C';
    }
    setTimeout(() => button.textContent = 'Copy', 1600);
  };
  box.append(button);
}

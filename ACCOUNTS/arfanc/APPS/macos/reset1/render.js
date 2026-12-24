// Turns the guide's YAML into the page's HTML. Mistakes in the file throw an error that names the step.
const escape = value => String(value).replace(/[&<>"]/g, sign => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[sign]);

export function renderGuide(guide, runs = [], pageIds = []) {
  if (!Array.isArray(guide?.phases) || !guide.phases.length) throw new Error('The guide needs at least one phase.');
  const ids = new Set(pageIds);  // Ids the page itself uses, such as its buttons.
  const useId = (id, place) => {
    if (!/^[a-z][a-z0-9-]*$/.test(id ?? '')) throw new Error(`${place} needs an id made of lowercase letters, numbers and dashes.`);
    const own = [id, `${id}-title`, `${id}-heading`];
    if (own.some(name => ids.has(name))) throw new Error(`${place} uses the id “${id}”, which is already taken.`);
    own.forEach(name => ids.add(name));
  };
  const format = value => escape(value)
    .replace(/\{(system|verified)\}/g, (_, name) => {
      if (guide[name] == null) throw new Error(`The guide uses {${name}}, but no file sets ${name}.`);
      return escape(guide[name]);
    })
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');

  function renderBlocks(blocks, place, stepId, seen) {
    const list = (value, type) => {
      if (!Array.isArray(value)) throw new Error(`${place}: ${type} must be a list.`);
      return value;
    };
    const words = (value, type) => {
      if (typeof value !== 'string' && typeof value !== 'number') throw new Error(`${place}: ${type} must be text. Try putting it in double quotes.`);
      return format(value);
    };
    const box = (value, name) => {
      if (!value?.title) throw new Error(`${place}: ${name} needs a title and content.`);
      return `<aside class="${name}"><h3>${words(value.title, 'title')}</h3>${renderBlocks(value.content, place, stepId, seen)}</aside>`;
    };
    const types = {
      text: value => `<p>${words(value, 'text')}</p>`,
      heading: value => `<h3>${words(value, 'heading')}</h3>`,
      bullets: value => `<ul>${list(value, 'bullets').map(item => `<li>${words(item, 'bullets')}</li>`).join('')}</ul>`,
      tasks: value => `<ul class="tasks">${list(value, 'tasks').map(item => {
        const text = words(item, 'tasks');
        if (seen.has(item)) throw new Error(`${place} has the same task twice: ${item}`);
        seen.add(item);
        // The wording identifies a saved task, so adding or moving tasks can't tick the wrong one.
        return `<li><label><input type="checkbox" data-task="${escape(`${stepId}: ${item}`)}"><span>${text}</span></label></li>`;
      }).join('')}</ul>`,
      links: value => list(value, 'links').map(item => {
        const [name, address] = Object.entries(item ?? {})[0] ?? [];
        if (typeof address !== 'string') throw new Error(`${place}: write each link as name: address.`);
        const script = address.endsWith('.zsh.txt');
        const extra = script ? ` download="${escape(address.split('/').pop().replace(/\.txt$/, ''))}"` : ' target="_blank" rel="noopener noreferrer"';
        return `<a href="${escape(address)}"${extra}>${escape(name)}${script ? ' ↓' : ''}</a>`;
      }).join('\n'),
      installer: name => {
        if (typeof name !== 'string' || !/^[a-z0-9-]+\.zsh$/.test(name)) {
          throw new Error(`${place}: installer needs a .zsh filename.`);
        }
        const url = `helpers/${name}.txt`;
        return `<div class="helpers">
          <p>Download the script, then run <code>zsh ~/Downloads/${name}</code> in Terminal.</p>
          <a href="${url}" target="_blank" rel="noopener">View script</a>
          <button type="button" data-copy-script="${url}">Copy script</button>
          <a href="${url}" download="${name}">Download script</a>
          <span role="status"></span>
        </div>`;
      },
      image: (value, block) => `<figure>
        <img src="screens/${escape(value)}" width="400" height="250" alt="${escape(block.alt ?? '')}">
        <figcaption>Illustration · Not an exact screenshot</figcaption>
      </figure>`,
      note: value => box(value, 'note'),
      helpers: value => box(value, 'helpers'),
    };
    return list(blocks ?? [], 'content').map(block => {
      const type = Object.keys(block ?? {}).find(name => Object.hasOwn(types, name));
      if (!type) throw new Error(`${place} has a block that isn’t one of: ${Object.keys(types).join(', ')}.`);
      return types[type](block[type], block);
    }).join('');
  }

  const icon = name => `<svg aria-hidden="true"><use href="#${escape(name)}"/></svg>`;
  const nav = [];
  const sections = [];
  guide.phases.forEach((phase, index) => {
    const number = index + 1;
    useId(phase?.id, `Phase ${number}`);
    if (!phase.title) throw new Error(`Phase ${number} needs a title.`);
    if (!Array.isArray(phase.steps ?? [])) throw new Error(`Phase ${number}: steps must be a list.`);
    const name = item => escape(item.name ?? item.title);
    const steps = (phase.steps ?? []).map((step, place) => {
      const label = `${number}.${place + 1}`;
      useId(step?.id, `Step ${label}`);
      if (!step.title) throw new Error(`Step ${label} needs a title.`);
      return `<div class="step"${step.choose_one ? ' data-choose-one' : ''}>
        <input type="checkbox" id="${step.id}" aria-labelledby="${step.id}-title">
        <details>
          <summary><span class="title" id="${step.id}-title"><span class="number">${label}</span> ${format(step.title)}</span><span class="tally"></span></summary>
          ${renderBlocks(step.content, `Step ${label}`, step.id, new Set())}
        </details>
      </div>`;
    });
    nav.push(`<button aria-controls="${phase.id}" aria-pressed="false"${steps.length ? '' : ' class="empty"'}>
      <span class="tile">${icon(phase.icon ?? 'book')}</span>
      <span><small>Phase ${number}</small>${name(phase)}</span><span class="tally">${steps.length ? '' : 'Later'}</span>
    </button>`);
    const [before, after] = [guide.phases[index - 1], guide.phases[index + 1]];
    sections.push(`<section id="${phase.id}" aria-labelledby="${phase.id}-heading"${steps.length ? '' : ' class="empty"'}>
      <div class="heading"><h2 id="${phase.id}-heading" tabindex="-1"><span class="number">${number}.</span> ${escape(phase.title)}</h2>${steps.length
    ? `<button class="expand">${icon('expand')}<span>Expand all</span></button>` : ''}</div>
      ${phase.warning ? `<p class="warning">${format(phase.warning)}</p>` : ''}
      ${phase.text ? `<p class="intro">${format(phase.text)}</p>` : ''}
      <div class="steps">${steps.join('')}</div>
      <div class="actions">${before ? `<button class="back" data-phase="${index - 1}">${icon('next')}Back to ${name(before)}</button>` : ''}
        ${after ? `<button class="primary" data-phase="${index + 1}">Next: ${name(after)} ${icon('next')}</button>` : ''}</div>
    </section>`);
  });
  if (runs.length) {
    useId('notes', 'The Notes tab');
    const entries = runs.map((run, index) => {
      const place = `Run notes ${index + 1}`;
      if (!run?.title) throw new Error(`${place} needs a title and content.`);
      // Notes are a record, not a checklist, so they can't affect saved progress.
      if (JSON.stringify(run.content ?? []).includes('"tasks":')) throw new Error(`${place} can’t have tasks. Use bullets.`);
      return `<article class="run"><h3>${format(run.title)}</h3>${renderBlocks(run.content, place)}</article>`;
    });
    nav.push(`<button aria-controls="notes" aria-pressed="false" class="empty">
      <span class="tile">${icon('note')}</span>
      <span><small>Each run</small>Notes</span><span class="tally"></span>
    </button>`);
    sections.push(`<section id="notes" aria-labelledby="notes-heading" class="empty">
      <div class="heading"><h2 id="notes-heading" tabindex="-1">Run notes</h2></div>
      ${entries.join('')}
    </section>`);
  }
  return { nav: nav.join(''), sections: sections.join('') };
}

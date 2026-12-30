function setupCourseChoice(root: HTMLElement) {
  if (root.dataset.choiceReady === 'true') {
    return;
  }

  const buttons = Array.from(root.querySelectorAll<HTMLButtonElement>('[data-choice-option]'));
  const panels = Array.from(root.querySelectorAll<HTMLElement>('[data-choice-panel]'));
  const photos = Array.from(root.querySelectorAll<HTMLImageElement>('[data-choice-photo]'));
  const status = root.querySelector<HTMLElement>('[data-choice-status]');

  if (buttons.length < 2 || panels.length !== buttons.length || photos.length !== buttons.length) {
    return;
  }

  const choiceId = root.dataset.choiceId ?? '';
  const labelPrefix = root.dataset.choiceLabel ?? '';
  const overview = choiceId
    ? Array.from(document.querySelectorAll<HTMLElement>('[data-overview-course]')).find(
        (entry) => entry.dataset.overviewCourse === choiceId
      ) ?? null
    : null;

  root.dataset.choiceReady = 'true';
  let current = 0;

  function cleanText(node: Element | null | undefined) {
    return node?.textContent?.replace(/\s+/g, ' ').trim() ?? '';
  }

  function select(next: number) {
    const panel = panels[next];
    const button = buttons[next];

    if (!panel || !button || next === current) {
      return;
    }

    current = next;

    buttons.forEach((item, index) => {
      item.setAttribute('aria-pressed', String(index === next));
    });

    panels.forEach((item, index) => {
      const active = index === next;
      item.dataset.active = String(active);

      if (active) {
        item.removeAttribute('aria-hidden');
      } else {
        item.setAttribute('aria-hidden', 'true');
      }
    });

    photos.forEach((item, index) => {
      const active = index === next;
      item.dataset.active = String(active);

      if (active) {
        item.alt = item.dataset.photoAlt ?? '';
        item.removeAttribute('aria-hidden');
      } else {
        item.alt = '';
        item.setAttribute('aria-hidden', 'true');
      }
    });

    const name = cleanText(panel.querySelector('[data-choice-name]'));
    const allergen = cleanText(panel.querySelector('[data-choice-allergen]'));
    const label = cleanText(button);

    if (name) {
      root.setAttribute('aria-label', `${labelPrefix}${name}`);

      if (overview) {
        overview.textContent = name;
      }
    }

    if (status) {
      status.textContent = allergen
        ? `${label} selected: ${name}. Allergen: ${allergen}`
        : `${label} selected: ${name}.`;
    }
  }

  buttons.forEach((button, index) => {
    button.addEventListener('click', () => select(index));
  });
}

export function initCourseChoices() {
  document.querySelectorAll<HTMLElement>('[data-choice-root="true"]').forEach(setupCourseChoice);
}

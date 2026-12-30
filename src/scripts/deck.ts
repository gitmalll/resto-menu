const EASE = 'cubic-bezier(0.22, 1, 0.36, 1)';
const SWIPE_THRESHOLD = 48;
const SWIPE_MAX = 72;

interface MoveOptions {
  announce?: boolean;
  startOffset?: number;
  focusSlide?: boolean;
}

interface DragState {
  pointerId: number;
  startX: number;
  startY: number;
  lastX: number;
  axis: 'x' | 'y' | null;
  offset: number;
}

function setupDeck(root: HTMLElement) {
  const stage = root.querySelector<HTMLElement>('[data-deck-stage]');
  const slides = Array.from(root.querySelectorAll<HTMLElement>('[data-deck-slide]'));
  const prevButton = root.querySelector<HTMLButtonElement>('[data-deck-prev]');
  const nextButton = root.querySelector<HTMLButtonElement>('[data-deck-next]');
  const progress = root.querySelector<HTMLElement>('[data-deck-progress]');
  const thumb = root.querySelector<HTMLElement>('[data-deck-thumb]');
  const currentOutput = root.querySelector<HTMLElement>('[data-deck-current]');
  const nameOutput = root.querySelector<HTMLElement>('[data-deck-label]');
  const status = root.querySelector<HTMLElement>('[data-deck-status]');
  const resetButton = root.querySelector<HTMLButtonElement>('[data-deck-reset]');
  const allButton = root.querySelector<HTMLButtonElement>('[data-deck-all]');
  const dialog = root.querySelector<HTMLDialogElement>('[data-deck-overview]');
  const closeButton = dialog?.querySelector<HTMLButtonElement>('[data-deck-close]') ?? null;

  if (!stage || !prevButton || !nextButton || !progress || slides.length < 2) {
    return;
  }

  const stageEl: HTMLElement = stage;
  const prevEl: HTMLButtonElement = prevButton;
  const nextEl: HTMLButtonElement = nextButton;
  const progressEl: HTMLElement = progress;
  const lastIndex = slides.length - 1;
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  let current = 0;
  let animations: Animation[] = [];
  let generation = 0;
  let drag: DragState | null = null;

  function getLabel(index: number) {
    return slides[index]?.dataset.deckName ?? '';
  }

  function syncUi(announce: boolean) {
    const label = getLabel(current);

    if (currentOutput) {
      currentOutput.textContent = String(current + 1).padStart(2, '0');
    }

    if (nameOutput) {
      nameOutput.textContent = label;
    }

    progressEl.setAttribute('aria-valuenow', String(current + 1));
    progressEl.setAttribute('aria-valuetext', `Card ${current + 1} of ${slides.length}: ${label}`);
    progressEl.setAttribute('aria-valuemax', String(slides.length));

    if (thumb) {
      thumb.style.transform = `translate3d(${current * 100}%, 0, 0)`;
    }

    prevEl.setAttribute('aria-disabled', String(current === 0));
    nextEl.setAttribute('aria-disabled', String(current === lastIndex));

    if (announce && status) {
      status.textContent = `Card ${current + 1} of ${slides.length}: ${label}`;
    }
  }

  function settle() {
    slides.forEach((slide, index) => {
      slide.hidden = index !== current;
      slide.classList.remove('deck-slide--overlay', 'is-dragging');
      slide.style.opacity = '';
      slide.style.transform = '';
    });

    stageEl.classList.remove('is-transitioning', 'is-dragging');
    stageEl.style.height = '';
  }

  function stopAnimations() {
    generation += 1;

    if (drag) {
      try {
        if (stageEl.hasPointerCapture(drag.pointerId)) {
          stageEl.releasePointerCapture(drag.pointerId);
        }
      } catch {
        // The pointer may already be released.
      }
      drag = null;
    }

    if (animations.length > 0) {
      animations.forEach((animation) => {
        try {
          animation.cancel();
        } catch {
          // The animation may already have finished.
        }
      });
      animations = [];
    }

    settle();
  }

  function goTo(nextIndex: number, direction: number, options: MoveOptions = {}) {
    const target = Math.max(0, Math.min(lastIndex, nextIndex));

    if (target === current) {
      return;
    }

    const activeElement = document.activeElement;
    const focusWasInSlide =
      activeElement instanceof HTMLElement && activeElement.closest('[data-deck-slide]') !== null;
    const shouldFocusSlide = focusWasInSlide || options.focusSlide === true;

    stopAnimations();

    const oldIndex = current;
    current = target;

    const oldSlide = slides[oldIndex];
    const newSlide = slides[current];
    const oldHeight = oldSlide.offsetHeight;

    newSlide.hidden = false;

    if (shouldFocusSlide) {
      newSlide.focus({ preventScroll: true });
    }

    syncUi(options.announce !== false && !shouldFocusSlide);

    if (reducedMotion.matches || typeof stageEl.animate !== 'function') {
      oldSlide.hidden = true;
      return;
    }

    const offset = options.startOffset ?? 0;
    newSlide.classList.add('deck-slide--overlay');
    stageEl.classList.add('is-transitioning');
    stageEl.style.height = `${oldHeight}px`;
    void stageEl.offsetHeight;

    const newHeight = newSlide.offsetHeight;
    const exitX = offset !== 0 ? offset - direction * 32 : -direction * 10;
    const enterX = direction * (offset !== 0 ? 24 : 18);
    const gen = ++generation;

    const heightAnimation = stageEl.animate(
      [{ height: `${oldHeight}px` }, { height: `${newHeight}px` }],
      { duration: 420, easing: EASE }
    );
    const outAnimation = oldSlide.animate(
      [
        { opacity: 1, transform: `translate3d(${offset}px, 0, 0)` },
        { opacity: 0, transform: `translate3d(${exitX}px, 0, 0)` },
      ],
      { duration: 240, easing: 'ease-in', fill: 'forwards' }
    );
    const inAnimation = newSlide.animate(
      [
        { opacity: 0, transform: `translate3d(${enterX}px, 0, 0)` },
        { opacity: 1, transform: 'translate3d(0, 0, 0)' },
      ],
      { duration: 360, delay: 70, easing: EASE, fill: 'both' }
    );

    animations = [heightAnimation, outAnimation, inAnimation];

    void Promise.all(animations.map((animation) => animation.finished))
      .then(() => {
        if (gen !== generation) {
          return;
        }
        animations = [];
        settle();
      })
      .catch(() => {
        // Cancelled animations are handled by stopAnimations().
      });
  }

  function step(delta: number) {
    goTo(current + delta, delta);
  }

  function isDisabled(button: HTMLButtonElement) {
    return button.getAttribute('aria-disabled') === 'true';
  }

  prevEl.addEventListener('click', () => {
    if (isDisabled(prevEl) || current === 0) {
      return;
    }
    step(-1);
  });

  nextEl.addEventListener('click', () => {
    if (isDisabled(nextEl) || current === lastIndex) {
      return;
    }
    step(1);
  });

  function onKeydown(event: KeyboardEvent) {
    if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) {
      return;
    }

    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') {
      return;
    }

    if (document.querySelector('dialog[open]')) {
      return;
    }

    const target = event.target;

    if (target instanceof HTMLElement && target.closest('input, textarea, select, [contenteditable="true"]')) {
      return;
    }

    const direction = event.key === 'ArrowRight' ? 1 : -1;
    const targetIndex = current + direction;

    if (targetIndex < 0 || targetIndex > lastIndex) {
      return;
    }

    event.preventDefault();
    goTo(targetIndex, direction);
  }

  document.addEventListener('keydown', onKeydown);

  function canStartDrag(target: EventTarget | null) {
    if (!(target instanceof Element)) {
      return true;
    }

    return target.closest('button, a, input, select, textarea, label, [role="button"], dialog') === null;
  }

  stageEl.addEventListener('pointerdown', (event) => {
    if (!event.isPrimary || event.button !== 0 || !canStartDrag(event.target)) {
      return;
    }

    if (animations.length > 0) {
      return;
    }

    drag = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      lastX: event.clientX,
      axis: null,
      offset: 0,
    };
  });

  stageEl.addEventListener('pointermove', (event) => {
    if (!drag || event.pointerId !== drag.pointerId) {
      return;
    }

    const dx = event.clientX - drag.startX;
    const dy = event.clientY - drag.startY;

    drag.lastX = event.clientX;

    if (drag.axis === null) {
      if (Math.abs(dx) < 8 && Math.abs(dy) < 8) {
        return;
      }

      if (Math.abs(dx) <= Math.abs(dy) * 1.15) {
        drag = null;
        return;
      }

      drag.axis = 'x';
      stageEl.classList.add('is-dragging');

      try {
        stageEl.setPointerCapture(event.pointerId);
      } catch {
        // Capture is a progressive enhancement for the drag gesture.
      }
    }

    if (event.cancelable) {
      event.preventDefault();
    }

    const activeSlide = slides[current];
    activeSlide.classList.add('is-dragging');

    if (reducedMotion.matches) {
      drag.offset = dx;
      return;
    }

    const atStart = dx > 0 && current === 0;
    const atEnd = dx < 0 && current === lastIndex;
    const raw = atStart || atEnd ? dx * 0.22 : dx * 0.65;
    const offset = Math.max(-SWIPE_MAX, Math.min(SWIPE_MAX, raw));
    drag.offset = offset;
    activeSlide.style.transform = `translate3d(${offset}px, 0, 0)`;
  });

  function endDrag(event: PointerEvent) {
    if (!drag || event.pointerId !== drag.pointerId) {
      return;
    }

    const state = drag;
    drag = null;

    if (state.axis !== 'x') {
      return;
    }

    try {
      if (stageEl.hasPointerCapture(state.pointerId)) {
        stageEl.releasePointerCapture(state.pointerId);
      }
    } catch {
      // The pointer may already be released.
    }

    stageEl.classList.remove('is-dragging');

    const activeSlide = slides[current];
    const dx = state.lastX - state.startX;
    activeSlide.classList.remove('is-dragging');

    let targetIndex = current;

    if (dx <= -SWIPE_THRESHOLD) {
      targetIndex = current + 1;
    } else if (dx >= SWIPE_THRESHOLD) {
      targetIndex = current - 1;
    }

    if (targetIndex >= 0 && targetIndex <= lastIndex && targetIndex !== current) {
      goTo(targetIndex, targetIndex > current ? 1 : -1, { startOffset: state.offset });
      return;
    }

    const from = reducedMotion.matches ? 'translate3d(0, 0, 0)' : `translate3d(${state.offset}px, 0, 0)`;
    activeSlide.style.transform = '';

    if (from === 'translate3d(0px, 0, 0)' || reducedMotion.matches || typeof activeSlide.animate !== 'function') {
      return;
    }

    generation += 1;
    const gen = generation;
    const snap = activeSlide.animate(
      [{ transform: from }, { transform: 'translate3d(0, 0, 0)' }],
      { duration: 260, easing: EASE }
    );
    animations = [snap];

    void snap.finished
      .then(() => {
        if (gen !== generation) {
          return;
        }
        animations = [];
        settle();
      })
      .catch(() => {
        // Cancelled by the next navigation.
      });
  }

  stageEl.addEventListener('pointerup', endDrag);
  stageEl.addEventListener('pointercancel', endDrag);

  if (resetButton) {
    resetButton.addEventListener('click', () => {
      if (current !== 0) {
        goTo(0, -1);
      }
    });
  }

  function openOverview() {
    if (!dialog) {
      return;
    }

    if (typeof dialog.showModal === 'function') {
      if (!dialog.open) {
        dialog.showModal();
      }
    } else {
      dialog.setAttribute('open', '');
    }
  }

  function closeOverview() {
    if (!dialog) {
      return;
    }

    if (typeof dialog.close === 'function') {
      dialog.close();
    } else {
      dialog.removeAttribute('open');
    }
  }

  if (dialog) {
    allButton?.addEventListener('click', openOverview);
    closeButton?.addEventListener('click', closeOverview);
    dialog.addEventListener('click', (event) => {
      if (event.target === dialog) {
        closeOverview();
      }
    });
  }

  slides.forEach((slide, index) => {
    slide.hidden = index !== current;
  });
  syncUi(false);
}

export function initDeck() {
  document.querySelectorAll<HTMLElement>('[data-deck]').forEach(setupDeck);
}

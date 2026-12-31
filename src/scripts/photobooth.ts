type LayoutKey = 1 | 2 | 3 | 4;
type FrameKey = 'noir' | 'ivory' | 'film';

interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

interface FrameConfig {
  background: string;
  border: string;
  borderWidth: number;
  text: string;
  mutedText: string;
  pad: number;
  footer: number;
  radius: number;
}

const FRAME_LABELS: Record<FrameKey, string> = {
  noir: 'Noir Gold',
  ivory: 'Ivory Editorial',
  film: 'Film Minimal',
};

const FRAMES: Record<FrameKey, FrameConfig> = {
  noir: {
    background: '#0f0e0c',
    border: '#c9a45c',
    borderWidth: 4,
    text: '#f0e9dc',
    mutedText: 'rgba(240, 233, 220, 0.64)',
    pad: 52,
    footer: 120,
    radius: 22,
  },
  ivory: {
    background: '#f0e9dc',
    border: '#0f0e0c',
    borderWidth: 2,
    text: '#0f0e0c',
    mutedText: 'rgba(15, 14, 12, 0.62)',
    pad: 52,
    footer: 120,
    radius: 18,
  },
  film: {
    background: '#141210',
    border: '#141210',
    borderWidth: 0,
    text: '#f0e9dc',
    mutedText: 'rgba(240, 233, 220, 0.62)',
    pad: 56,
    footer: 140,
    radius: 8,
  },
};

const DIMENSIONS: Record<LayoutKey, { width: number; height: number }> = {
  1: { width: 1080, height: 1350 },
  2: { width: 1080, height: 1620 },
  3: { width: 1080, height: 1980 },
  4: { width: 1080, height: 1280 },
};

function parseLayout(value: string | undefined): LayoutKey {
  return value === '2' ? 2 : value === '3' ? 3 : value === '4' ? 4 : 1;
}

function parseFrame(value: string | undefined): FrameKey {
  return value === 'ivory' ? 'ivory' : value === 'film' ? 'film' : 'noir';
}

function getDateLabel() {
  try {
    return new Intl.DateTimeFormat('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    })
      .format(new Date())
      .toUpperCase();
  } catch {
    return 'MAISON NOCTURNE';
  }
}

function roundRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  radius: number
) {
  const r = Math.max(0, Math.min(radius, w / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function getCells(layout: LayoutKey, area: Rect): Rect[] {
  const gap = 18;

  if (layout === 1) {
    return [area];
  }

  if (layout === 2 || layout === 3) {
    const rows = layout;
    const cellH = (area.h - gap * (rows - 1)) / rows;
    return Array.from({ length: rows }, (_, index) => ({
      x: area.x,
      y: area.y + index * (cellH + gap),
      w: area.w,
      h: cellH,
    }));
  }

  const cellW = (area.w - gap) / 2;
  const cellH = (area.h - gap) / 2;
  return Array.from({ length: 4 }, (_, index) => {
    const col = index % 2;
    const row = Math.floor(index / 2);
    return {
      x: area.x + col * (cellW + gap),
      y: area.y + row * (cellH + gap),
      w: cellW,
      h: cellH,
    };
  });
}

function drawCover(
  ctx: CanvasRenderingContext2D,
  image: HTMLImageElement,
  rect: Rect,
  radius: number
) {
  const width = image.naturalWidth || image.width;
  const height = image.naturalHeight || image.height;

  if (!width || !height) {
    return;
  }

  ctx.save();
  roundRectPath(ctx, rect.x, rect.y, rect.w, rect.h, radius);
  ctx.clip();

  const scale = Math.max(rect.w / width, rect.h / height);
  const drawW = width * scale;
  const drawH = height * scale;
  ctx.drawImage(
    image,
    rect.x + (rect.w - drawW) / 2,
    rect.y + (rect.h - drawH) / 2,
    drawW,
    drawH
  );
  ctx.restore();
}

function drawEmptyCell(
  ctx: CanvasRenderingContext2D,
  rect: Rect,
  index: number,
  frame: FrameKey,
  cfg: FrameConfig
) {
  ctx.save();
  roundRectPath(ctx, rect.x, rect.y, rect.w, rect.h, 14);
  ctx.clip();
  ctx.fillStyle =
    frame === 'ivory' ? 'rgba(15, 14, 12, 0.06)' : 'rgba(240, 233, 220, 0.06)';
  ctx.fillRect(rect.x, rect.y, rect.w, rect.h);
  ctx.restore();

  ctx.save();
  ctx.strokeStyle =
    frame === 'ivory' ? 'rgba(15, 14, 12, 0.24)' : 'rgba(240, 233, 220, 0.2)';
  ctx.lineWidth = 2;
  ctx.setLineDash([10, 10]);
  roundRectPath(ctx, rect.x, rect.y, rect.w, rect.h, 14);
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.fillStyle = cfg.mutedText;
  ctx.font = '400 24px "Jost", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(`Photo ${index + 1}`, rect.x + rect.w / 2, rect.y + rect.h / 2);
  ctx.restore();
}

function drawFooter(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  frame: FrameKey,
  cfg: FrameConfig
) {
  const bottom = height - cfg.pad;
  const dateLabel = getDateLabel();

  ctx.save();

  if (frame === 'film') {
    ctx.textAlign = 'center';
    ctx.fillStyle = cfg.mutedText;
    ctx.font = '400 16px "Jost", sans-serif';
    ctx.fillText(dateLabel, width / 2, bottom - 72);
    ctx.fillStyle = cfg.text;
    ctx.font = '500 32px "Cormorant Garamond", Georgia, serif';
    ctx.fillText('Maison Nocturne · Birthday Dinner', width / 2, bottom - 30);
  } else if (frame === 'ivory') {
    ctx.strokeStyle = 'rgba(15, 14, 12, 0.22)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(cfg.pad, bottom - 98);
    ctx.lineTo(width - cfg.pad, bottom - 98);
    ctx.stroke();

    ctx.textAlign = 'left';
    ctx.fillStyle = cfg.text;
    ctx.font = '600 40px "Cormorant Garamond", Georgia, serif';
    ctx.fillText('Maison Nocturne', cfg.pad, bottom - 48);

    ctx.textAlign = 'right';
    ctx.fillStyle = cfg.mutedText;
    ctx.font = '400 16px "Jost", sans-serif';
    ctx.fillText(dateLabel, width - cfg.pad, bottom - 48);
  } else {
    ctx.strokeStyle = cfg.border;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(width / 2 - 32, bottom - 100);
    ctx.lineTo(width / 2 + 32, bottom - 100);
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.fillStyle = cfg.text;
    ctx.font = '600 42px "Cormorant Garamond", Georgia, serif';
    ctx.fillText('Maison Nocturne', width / 2, bottom - 50);

    ctx.fillStyle = cfg.mutedText;
    ctx.font = '400 16px "Jost", sans-serif';
    ctx.fillText(dateLabel, width / 2, bottom - 16);
  }

  ctx.restore();
}

function drawComposite(
  canvas: HTMLCanvasElement,
  images: (HTMLImageElement | null)[],
  layout: LayoutKey,
  frame: FrameKey
) {
  const dims = DIMENSIONS[layout];
  const cfg = FRAMES[frame];
  canvas.width = dims.width;
  canvas.height = dims.height;

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    return;
  }

  ctx.fillStyle = cfg.background;
  ctx.fillRect(0, 0, dims.width, dims.height);

  if (cfg.borderWidth > 0) {
    const inset = 18;
    ctx.strokeStyle = cfg.border;
    ctx.lineWidth = cfg.borderWidth;
    roundRectPath(
      ctx,
      inset,
      inset,
      dims.width - inset * 2,
      dims.height - inset * 2,
      cfg.radius
    );
    ctx.stroke();
  }

  const area: Rect = {
    x: cfg.pad,
    y: cfg.pad,
    w: dims.width - cfg.pad * 2,
    h: dims.height - cfg.pad * 2 - cfg.footer,
  };
  const cells = getCells(layout, area);

  cells.forEach((rect, index) => {
    const image = images[index] ?? null;
    if (image) {
      drawCover(ctx, image, rect, 14);
    } else {
      drawEmptyCell(ctx, rect, index, frame, cfg);
    }
  });

  drawFooter(ctx, dims.width, dims.height, frame, cfg);
}

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const image = new Image();
    image.decoding = 'async';
    image.onload = () => resolve(image);
    image.onerror = () => resolve(null);
    image.src = src;
  });
}

function waitForVideo(media: HTMLVideoElement) {
  return new Promise<void>((resolve) => {
    if (media.readyState >= 2 && media.videoWidth > 0) {
      resolve();
      return;
    }

    const timer = window.setTimeout(() => {
      media.removeEventListener('loadeddata', onReady);
      resolve();
    }, 1500);

    function onReady() {
      window.clearTimeout(timer);
      resolve();
    }

    media.addEventListener('loadeddata', onReady, { once: true });
  });
}

function delay(ms: number) {
  return new Promise<void>((resolve) => {
    window.setTimeout(resolve, ms);
  });
}

function setupPhotobooth(dialog: HTMLDialogElement) {
  const video = dialog.querySelector<HTMLVideoElement>('[data-photobooth-video]');
  const videoWrap = dialog.querySelector<HTMLElement>('[data-photobooth-video-wrap]');
  const videoNote = dialog.querySelector<HTMLElement>('[data-photobooth-video-note]');
  const countdown = dialog.querySelector<HTMLElement>('[data-photobooth-countdown]');
  const notice = dialog.querySelector<HTMLElement>('[data-photobooth-notice]');
  const closeButton = dialog.querySelector<HTMLButtonElement>('[data-photobooth-close]');
  const startButton = dialog.querySelector<HTMLButtonElement>('[data-photobooth-start]');
  const cameraButton = dialog.querySelector<HTMLButtonElement>('[data-photobooth-camera]');
  const resetButton = dialog.querySelector<HTMLButtonElement>('[data-photobooth-reset]');
  const downloadButton = dialog.querySelector<HTMLButtonElement>('[data-photobooth-download]');
  const slotsList = dialog.querySelector<HTMLOListElement>('[data-photobooth-slots]');
  const previewCanvas = dialog.querySelector<HTMLCanvasElement>('[data-photobooth-canvas]');
  const status = dialog.querySelector<HTMLElement>('[data-photobooth-status]');
  const layoutButtons = Array.from(
    dialog.querySelectorAll<HTMLButtonElement>('[data-photobooth-layout]')
  );
  const frameButtons = Array.from(
    dialog.querySelectorAll<HTMLButtonElement>('[data-photobooth-frame]')
  );

  if (
    !video ||
    !videoWrap ||
    !videoNote ||
    !countdown ||
    !notice ||
    !closeButton ||
    !startButton ||
    !cameraButton ||
    !resetButton ||
    !downloadButton ||
    !slotsList ||
    !previewCanvas ||
    !status
  ) {
    return;
  }

  const videoEl: HTMLVideoElement = video;
  const videoWrapEl: HTMLElement = videoWrap;
  const videoNoteEl: HTMLElement = videoNote;
  const countdownEl: HTMLElement = countdown;
  const noticeEl: HTMLElement = notice;
  const closeEl: HTMLButtonElement = closeButton;
  const startEl: HTMLButtonElement = startButton;
  const cameraEl: HTMLButtonElement = cameraButton;
  const resetEl: HTMLButtonElement = resetButton;
  const downloadEl: HTMLButtonElement = downloadButton;
  const slotsEl: HTMLOListElement = slotsList;
  const previewEl: HTMLCanvasElement = previewCanvas;
  const statusEl: HTMLElement = status;

  let layout: LayoutKey = 1;
  let frame: FrameKey = 'noir';
  let captures: (string | null)[] = [null];
  let stream: MediaStream | null = null;
  let cameraRequest: Promise<boolean> | null = null;
  let cameraDenied = false;
  let capturing = false;
  let sequenceToken = 0;
  let previewToken = 0;

  function announce(message: string) {
    statusEl.textContent = message;
  }

  function syncCameraUi() {
    const live = stream !== null;
    videoWrapEl.classList.toggle('is-live', live);
    videoWrapEl.classList.toggle('is-denied', !live && cameraDenied);
    cameraEl.hidden = live;
    noticeEl.hidden = !(cameraDenied && !live);
    videoNoteEl.hidden = live || cameraDenied;
  }

  function syncOptionButtons() {
    layoutButtons.forEach((button) => {
      button.setAttribute(
        'aria-pressed',
        String(parseLayout(button.dataset.photoboothLayout) === layout)
      );
    });
    frameButtons.forEach((button) => {
      button.setAttribute(
        'aria-pressed',
        String(parseFrame(button.dataset.photoboothFrame) === frame)
      );
    });
  }

  function updateControls() {
    const filled = captures.filter((src) => src !== null).length;
    const total = layout;

    startEl.disabled = capturing;
    cameraEl.disabled = capturing;
    downloadEl.disabled = capturing || filled < total;
    layoutButtons.forEach((button) => {
      button.disabled = capturing;
    });
    frameButtons.forEach((button) => {
      button.disabled = capturing;
    });

    if (filled === 0) {
      startEl.textContent = 'Start photos';
    } else if (filled < total) {
      startEl.textContent = 'Capture remaining';
    } else {
      startEl.textContent = 'Retake all';
    }
  }

  function hideCountdown() {
    countdownEl.hidden = true;
    countdownEl.textContent = '';
  }

  function refreshPreview() {
    const token = ++previewToken;

    void Promise.all(
      captures.map((src) => (src ? loadImage(src) : Promise.resolve(null)))
    ).then((images) => {
      if (token !== previewToken) {
        return;
      }
      drawComposite(previewEl, images, layout, frame);
    });
  }

  function handleFile(index: number, input: HTMLInputElement) {
    if (capturing) {
      return;
    }

    const file = input.files?.[0];
    input.value = '';

    if (!file) {
      return;
    }

    if (!file.type.startsWith('image/')) {
      announce('Please choose an image file.');
      return;
    }

    const reader = new FileReader();

    reader.onload = () => {
      if (typeof reader.result !== 'string') {
        return;
      }
      captures[index] = reader.result;
      renderSlots();
      refreshPreview();
      updateControls();
      announce(`Photo ${index + 1} of ${layout} uploaded.`);
    };

    reader.onerror = () => {
      announce('That image could not be read.');
    };

    reader.readAsDataURL(file);
  }

  function renderSlots() {
    slotsEl.replaceChildren();

    captures.forEach((src, index) => {
      const item = document.createElement('li');
      item.className = 'photobooth-slot';

      const thumb = document.createElement('div');
      thumb.className = 'photobooth-slot-thumb';

      if (src) {
        const image = document.createElement('img');
        image.src = src;
        image.alt = `Photo ${index + 1} of ${layout}`;
        thumb.append(image);
      } else {
        const number = document.createElement('span');
        number.className = 'photobooth-slot-number';
        number.textContent = String(index + 1);
        number.setAttribute('aria-hidden', 'true');
        thumb.append(number);
      }

      const actions = document.createElement('div');
      actions.className = 'photobooth-slot-actions';

      const captureButton = document.createElement('button');
      captureButton.type = 'button';
      captureButton.className = 'photobooth-slot-button';
      captureButton.textContent = src ? 'Retake' : 'Capture';
      captureButton.disabled = capturing;
      captureButton.setAttribute(
        'aria-label',
        `${src ? 'Retake' : 'Capture'} photo ${index + 1} of ${layout}`
      );
      captureButton.addEventListener('click', () => {
        if (!capturing) {
          void runSequence([index]);
        }
      });

      const uploadLabel = document.createElement('label');
      uploadLabel.className = 'photobooth-slot-upload';
      uploadLabel.textContent = 'Upload';

      const uploadInput = document.createElement('input');
      uploadInput.type = 'file';
      uploadInput.accept = 'image/*';
      uploadInput.className = 'photobooth-file-input';
      uploadInput.disabled = capturing;
      uploadInput.setAttribute('aria-label', `Upload photo ${index + 1} of ${layout}`);
      uploadInput.addEventListener('change', () => handleFile(index, uploadInput));

      uploadLabel.append(uploadInput);
      actions.append(captureButton, uploadLabel);
      item.append(thumb, actions);
      slotsEl.append(item);
    });
  }

  function stopCamera() {
    if (stream) {
      stream.getTracks().forEach((track) => track.stop());
      stream = null;
    }
    try {
      videoEl.pause();
    } catch {
      videoEl.srcObject = null;
    }
    videoEl.srcObject = null;
    syncCameraUi();
  }

  async function ensureCamera(): Promise<boolean> {
    if (stream) {
      return true;
    }

    if (cameraRequest) {
      return cameraRequest;
    }

    if (!navigator.mediaDevices?.getUserMedia) {
      cameraDenied = true;
      syncCameraUi();
      return false;
    }

    cameraRequest = (async () => {
      try {
        const nextStream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: 'user',
            width: { ideal: 1280 },
            height: { ideal: 720 },
          },
          audio: false,
        });

        if (!dialog.open) {
          nextStream.getTracks().forEach((track) => track.stop());
          return false;
        }

        stream = nextStream;
        cameraDenied = false;
        videoEl.srcObject = nextStream;

        try {
          await videoEl.play();
        } catch {
          videoEl.muted = true;
        }

        await waitForVideo(videoEl);
        syncCameraUi();
        announce('Camera ready.');
        return true;
      } catch {
        cameraDenied = true;
        syncCameraUi();
        announce('Camera access denied. Use Upload for each photo slot.');
        return false;
      } finally {
        cameraRequest = null;
      }
    })();

    return cameraRequest;
  }

  function grabFrame() {
    const width = videoEl.videoWidth;
    const height = videoEl.videoHeight;

    if (!width || !height) {
      return null;
    }

    const frameCanvas = document.createElement('canvas');
    frameCanvas.width = width;
    frameCanvas.height = height;

    const ctx = frameCanvas.getContext('2d');
    if (!ctx) {
      return null;
    }

    ctx.translate(width, 0);
    ctx.scale(-1, 1);
    ctx.drawImage(videoEl, 0, 0, width, height);
    return frameCanvas.toDataURL('image/jpeg', 0.92);
  }

  async function countdownAndCapture(index: number, token: number) {
    for (let count = 3; count >= 1; count -= 1) {
      if (token !== sequenceToken || !dialog.open) {
        return false;
      }

      countdownEl.hidden = false;
      countdownEl.textContent = String(count);
      await delay(1000);
    }

    if (token !== sequenceToken || !dialog.open) {
      return false;
    }

    hideCountdown();
    const src = grabFrame();

    if (!src) {
      announce('Could not capture the camera frame. Try Upload instead.');
      return false;
    }

    captures[index] = src;
    return true;
  }

  async function runSequence(indices: number[]) {
    if (capturing || indices.length === 0) {
      return;
    }

    const token = ++sequenceToken;
    const ready = await ensureCamera();

    if (token !== sequenceToken || !dialog.open) {
      return;
    }

    if (!ready) {
      announce('Camera unavailable. Use Upload for each photo slot.');
      syncCameraUi();
      return;
    }

    capturing = true;
    renderSlots();
    updateControls();

    try {
      for (const index of indices) {
        if (token !== sequenceToken || !dialog.open) {
          break;
        }

        announce(`Photo ${index + 1} of ${layout}. Countdown started.`);
        const captured = await countdownAndCapture(index, token);

        if (!captured) {
          break;
        }

        renderSlots();
        refreshPreview();
        updateControls();
        announce(`Photo ${index + 1} of ${layout} captured.`);
      }
    } finally {
      if (token === sequenceToken) {
        capturing = false;
        hideCountdown();
        renderSlots();
        refreshPreview();
        updateControls();

        if (captures.every((src) => src !== null)) {
          announce('All photos ready. Download PNG when you are happy with the layout.');
        }
      }
    }
  }

  function cancelCapture() {
    sequenceToken += 1;
    capturing = false;
    hideCountdown();
    renderSlots();
    updateControls();
  }

  function setLayout(next: LayoutKey) {
    if (capturing || next === layout) {
      return;
    }

    if (next !== layout) {
      sequenceToken += 1;
      captures = Array.from({ length: next }, (_, index) => captures[index] ?? null);
      layout = next;
      syncOptionButtons();
      renderSlots();
      refreshPreview();
      updateControls();
      announce(`${next} photo${next === 1 ? '' : 's'} layout selected.`);
    }
  }

  function setFrame(next: FrameKey) {
    if (capturing || next === frame) {
      return;
    }

    if (next !== frame) {
      frame = next;
      syncOptionButtons();
      refreshPreview();
      announce(`${FRAME_LABELS[next]} frame selected.`);
    }
  }

  async function downloadPng() {
    if (capturing || !captures.every((src) => src !== null)) {
      return;
    }

    downloadEl.disabled = true;

    try {
      await document.fonts.ready;

      const images = await Promise.all(
        captures.map((src) => (src ? loadImage(src) : Promise.resolve(null)))
      );

      if (images.some((image) => image === null)) {
        announce('One of the photos could not be loaded. Reset and try again.');
        return;
      }

      const exportCanvas = document.createElement('canvas');
      drawComposite(exportCanvas, images, layout, frame);

      const blob = await new Promise<Blob | null>((resolve) => {
        exportCanvas.toBlob(resolve, 'image/png');
      });

      if (!blob) {
        announce('Could not create the PNG. Please try again.');
        return;
      }

      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `maison-nocturne-photobooth-${layout}-${frame}.png`;
      document.body.append(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      announce('Photobooth PNG downloaded.');
    } finally {
      updateControls();
    }
  }

  function handleClose() {
    sequenceToken += 1;
    capturing = false;
    hideCountdown();
    stopCamera();
    renderSlots();
    updateControls();
  }

  function closeDialog() {
    if (typeof dialog.close === 'function' && dialog.open) {
      dialog.close();
    } else {
      dialog.removeAttribute('open');
      handleClose();
    }
  }

  function openDialog() {
    if (typeof dialog.showModal === 'function') {
      if (!dialog.open) {
        dialog.showModal();
      }
    } else {
      dialog.setAttribute('open', '');
    }

    void ensureCamera();
    refreshPreview();
  }

  closeEl.addEventListener('click', closeDialog);
  dialog.addEventListener('close', handleClose);
  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) {
      closeDialog();
    }
  });

  layoutButtons.forEach((button) => {
    button.addEventListener('click', () => {
      setLayout(parseLayout(button.dataset.photoboothLayout));
    });
  });

  frameButtons.forEach((button) => {
    button.addEventListener('click', () => {
      setFrame(parseFrame(button.dataset.photoboothFrame));
    });
  });

  startEl.addEventListener('click', () => {
    const emptyIndices = captures
      .map((src, index) => (src === null ? index : -1))
      .filter((index) => index >= 0);
    const indices =
      emptyIndices.length > 0
        ? emptyIndices
        : captures.map((_, index) => index);
    void runSequence(indices);
  });

  cameraEl.addEventListener('click', () => {
    void ensureCamera();
  });

  resetEl.addEventListener('click', () => {
    cancelCapture();
    captures = Array.from({ length: layout }, () => null);
    renderSlots();
    refreshPreview();
    updateControls();
    announce('Photobooth reset.');
  });

  downloadEl.addEventListener('click', () => {
    void downloadPng();
  });

  document.querySelectorAll<HTMLButtonElement>('[data-photobooth-open]').forEach((button) => {
    button.addEventListener('click', openDialog);
  });

  window.addEventListener('pagehide', stopCamera);

  syncOptionButtons();
  renderSlots();
  updateControls();
  syncCameraUi();
  refreshPreview();
  void document.fonts.ready.then(() => {
    refreshPreview();
  });
}

export function initPhotobooth() {
  const dialog = document.querySelector<HTMLDialogElement>('[data-photobooth]');

  if (dialog) {
    setupPhotobooth(dialog);
  }
}

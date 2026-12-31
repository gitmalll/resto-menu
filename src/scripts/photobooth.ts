type LayoutKey = 1 | 2 | 3 | 4 | 5;
type FrameKey = 'noir' | 'ivory' | 'film';

interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

interface Point {
  x: number;
  y: number;
}

interface Cubic {
  p0: Point;
  p1: Point;
  p2: Point;
  p3: Point;
}

interface Caption {
  title: string;
  subtitle: string;
  footerLine: string;
}

interface FrameConfig {
  background: string;
  border: string;
  borderWidth: number;
  text: string;
  subtitleText: string;
  metaText: string;
  mutedText: string;
  accent: string;
  ornament: string;
  ornamentWidth: number;
  ornamentStyle: 'botanical' | 'line';
  cellBorder: string;
  cellBorderWidth: number;
  pad: number;
  footerRatio: number;
  radius: number;
  borderInset: number;
}

interface Geometry {
  dims: { width: number; height: number };
  cfg: FrameConfig;
  footerHeight: number;
  footerTop: number;
  area: Rect;
  cells: Rect[];
}

const SERIF_FONT = '"Cormorant Garamond", Georgia, serif';
const SANS_FONT = '"Jost", sans-serif';
const CELL_GAP = 24;
const CELL_RADIUS = 6;
const SAMPLE_PHOTOS = [
  '/images/onion-rings.jpg',
  '/images/steak.png',
  '/images/pasta.jpg',
  '/images/velvet-red.jpg',
];

const LAYOUT_SLOTS: Record<LayoutKey, number> = { 1: 1, 2: 2, 3: 3, 4: 4, 5: 4 };

const LAYOUT_LABELS: Record<LayoutKey, string> = {
  1: '1 photo',
  2: '2 photos',
  3: '3 photos',
  4: '2x2 grid',
  5: '4 photo strip',
};

const LAYOUT_SLUGS: Record<LayoutKey, string> = {
  1: 'single',
  2: 'duo',
  3: 'trio',
  4: 'grid',
  5: 'strip',
};

const FRAME_LABELS: Record<FrameKey, string> = {
  noir: 'Noir Gold',
  ivory: 'Ivory Editorial',
  film: 'Film Minimal',
};

const FRAMES: Record<FrameKey, FrameConfig> = {
  noir: {
    background: '#0f0e0c',
    border: '#c9a45c',
    borderWidth: 2,
    text: '#f0e9dc',
    subtitleText: '#c9a45c',
    metaText: 'rgba(240, 233, 220, 0.82)',
    mutedText: 'rgba(240, 233, 220, 0.7)',
    accent: '#c9a45c',
    ornament: 'rgba(201, 164, 92, 0.84)',
    ornamentWidth: 1.8,
    ornamentStyle: 'botanical',
    cellBorder: '#c9a45c',
    cellBorderWidth: 2,
    pad: 100,
    footerRatio: 0.25,
    radius: 18,
    borderInset: 20,
  },
  ivory: {
    background: '#f2ede2',
    border: 'rgba(15, 14, 12, 0.28)',
    borderWidth: 1,
    text: '#0f0e0c',
    subtitleText: '#0f0e0c',
    metaText: '#554c3d',
    mutedText: '#5f5648',
    accent: '#9a8458',
    ornament: 'rgba(154, 132, 88, 0.64)',
    ornamentWidth: 1.5,
    ornamentStyle: 'botanical',
    cellBorder: 'rgba(15, 14, 12, 0.38)',
    cellBorderWidth: 1.5,
    pad: 92,
    footerRatio: 0.245,
    radius: 10,
    borderInset: 20,
  },
  film: {
    background: '#141210',
    border: 'rgba(240, 233, 220, 0.16)',
    borderWidth: 1,
    text: '#f0e9dc',
    subtitleText: 'rgba(240, 233, 220, 0.74)',
    metaText: 'rgba(240, 233, 220, 0.68)',
    mutedText: 'rgba(240, 233, 220, 0.56)',
    accent: 'rgba(201, 164, 92, 0.72)',
    ornament: 'rgba(240, 233, 220, 0.26)',
    ornamentWidth: 1.3,
    ornamentStyle: 'line',
    cellBorder: 'rgba(240, 233, 220, 0.18)',
    cellBorderWidth: 1.2,
    pad: 72,
    footerRatio: 0.23,
    radius: 3,
    borderInset: 14,
  },
};

const DIMENSIONS: Record<LayoutKey, { width: number; height: number }> = {
  1: { width: 1080, height: 1500 },
  2: { width: 1080, height: 1900 },
  3: { width: 900, height: 2400 },
  4: { width: 1080, height: 1420 },
  5: { width: 900, height: 2800 },
};

function parseLayout(value: string | undefined): LayoutKey {
  if (value === '1') {
    return 1;
  }
  if (value === '2') {
    return 2;
  }
  if (value === '3') {
    return 3;
  }
  if (value === '5') {
    return 5;
  }
  return 4;
}

function parseFrame(value: string | undefined): FrameKey {
  return value === 'ivory' ? 'ivory' : value === 'film' ? 'film' : 'noir';
}

function getDateLabel() {
  const date = new Date();
  const day = String(date.getDate()).padStart(2, '0');
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const year = String(date.getFullYear());
  return `${day}.${month}.${year}`;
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

function getDefaultFooterLine() {
  return `TABLE 01 · ${getDateLabel()} · PRIVATE TASTING`;
}

function getCells(layout: LayoutKey, area: Rect): Rect[] {
  if (layout === 1) {
    return [area];
  }

  if (layout === 2 || layout === 3 || layout === 5) {
    const rows = LAYOUT_SLOTS[layout];
    const cellH = (area.h - CELL_GAP * (rows - 1)) / rows;
    return Array.from({ length: rows }, (_, index) => ({
      x: area.x,
      y: area.y + index * (cellH + CELL_GAP),
      w: area.w,
      h: cellH,
    }));
  }

  const cellW = (area.w - CELL_GAP) / 2;
  const cellH = (area.h - CELL_GAP) / 2;
  return Array.from({ length: 4 }, (_, index) => {
    const col = index % 2;
    const row = Math.floor(index / 2);
    return {
      x: area.x + col * (cellW + CELL_GAP),
      y: area.y + row * (cellH + CELL_GAP),
      w: cellW,
      h: cellH,
    };
  });
}

function createGeometry(layout: LayoutKey, frame: FrameKey): Geometry {
  const dims = DIMENSIONS[layout];
  const cfg = FRAMES[frame];
  const footerHeight = Math.round(dims.height * cfg.footerRatio);
  const footerTop = dims.height - footerHeight;
  const area: Rect = {
    x: cfg.pad,
    y: cfg.pad,
    w: dims.width - cfg.pad * 2,
    h: footerTop - cfg.pad,
  };

  return {
    dims,
    cfg,
    footerHeight,
    footerTop,
    area,
    cells: getCells(layout, area),
  };
}

function measureTrackedText(ctx: CanvasRenderingContext2D, text: string, tracking: number) {
  if (!text) {
    return 0;
  }

  let width = 0;

  for (const char of text) {
    width += ctx.measureText(char).width + tracking;
  }

  return Math.max(0, width - tracking);
}

function drawTrackedText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  tracking: number,
  align: CanvasTextAlign
) {
  const width = measureTrackedText(ctx, text, tracking);
  let cursor = align === 'center' ? x - width / 2 : align === 'right' ? x - width : x;
  const previousAlign = ctx.textAlign;

  ctx.textAlign = 'left';

  for (const char of text) {
    ctx.fillText(char, cursor, y);
    cursor += ctx.measureText(char).width + tracking;
  }

  ctx.textAlign = previousAlign;
  return width;
}

function fitFontSize(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  weight: number,
  startSize: number,
  minSize: number,
  family: string,
  trackingRatio: number,
  style = 'normal'
) {
  let size = startSize;

  while (size > minSize) {
    ctx.font = `${style} ${weight} ${size}px ${family}`;

    if (measureTrackedText(ctx, text, size * trackingRatio) <= maxWidth) {
      break;
    }

    size = Math.max(minSize, size - 2);
  }

  ctx.font = `${style} ${weight} ${size}px ${family}`;
  return size;
}

function traceLeafPath(ctx: CanvasRenderingContext2D, length: number, width: number) {
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.bezierCurveTo(length * 0.28, -width, length * 0.72, -width * 0.9, length, 0);
  ctx.bezierCurveTo(length * 0.72, width * 0.9, length * 0.28, width, 0, 0);
  ctx.closePath();
}

function drawLeaf(
  ctx: CanvasRenderingContext2D,
  length: number,
  width: number,
  angle: number,
  color: string,
  lineWidth: number,
  fillColor?: string
) {
  ctx.save();
  ctx.rotate(angle);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  traceLeafPath(ctx, length, width);
  if (fillColor) {
    ctx.fillStyle = fillColor;
    ctx.fill();
  }
  ctx.strokeStyle = color;
  ctx.lineWidth = lineWidth;
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(length * 0.1, 0);
  ctx.quadraticCurveTo(length * 0.48, -width * 0.12, length * 0.86, 0);
  ctx.lineWidth = lineWidth * 0.7;
  ctx.stroke();
  ctx.restore();
}

function tracePetal(ctx: CanvasRenderingContext2D, length: number, width: number) {
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.bezierCurveTo(-width, -length * 0.3, -width * 0.86, -length * 0.78, 0, -length);
  ctx.bezierCurveTo(width * 0.86, -length * 0.78, width, -length * 0.3, 0, 0);
  ctx.closePath();
}

function drawRose(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  rotation: number,
  color: string,
  lineWidth: number,
  background: string
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(rotation);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  const layers = [
    { count: 5, offset: 0, len: radius, width: radius * 0.58, lw: lineWidth },
    { count: 5, offset: Math.PI / 5, len: radius * 0.74, width: radius * 0.44, lw: lineWidth * 0.95 },
    { count: 4, offset: Math.PI / 4, len: radius * 0.48, width: radius * 0.29, lw: lineWidth * 0.9 },
  ];

  layers.forEach((layer, layerIndex) => {
    for (let index = 0; index < layer.count; index += 1) {
      ctx.save();
      ctx.rotate(layer.offset + (index * Math.PI * 2) / layer.count);
      tracePetal(ctx, layer.len, layer.width);
      ctx.fillStyle = background;
      ctx.fill();
      ctx.strokeStyle = color;
      ctx.lineWidth = layer.lw;
      ctx.stroke();

      if (layerIndex < 2) {
        ctx.beginPath();
        ctx.moveTo(0, -layer.len * 0.3);
        ctx.quadraticCurveTo(layer.width * 0.28, -layer.len * 0.55, 0, -layer.len * 0.8);
        ctx.lineWidth = layer.lw * 0.62;
        ctx.stroke();
      }
      ctx.restore();
    }
  });

  ctx.beginPath();
  const steps = 64;
  for (let index = 0; index <= steps; index += 1) {
    const t = index / steps;
    const angle = -0.8 + t * Math.PI * 2 * 2.2;
    const r = radius * (0.06 + 0.22 * t);
    const x = Math.cos(angle) * r;
    const y = Math.sin(angle) * r;
    if (index === 0) {
      ctx.moveTo(x, y);
    } else {
      ctx.lineTo(x, y);
    }
  }
  ctx.strokeStyle = color;
  ctx.lineWidth = lineWidth * 0.88;
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(0, 0, Math.max(1.2, radius * 0.035), 0, Math.PI * 2);
  ctx.fillStyle = color;
  ctx.fill();
  ctx.restore();
}

function cubicPoint(curve: Cubic, t: number): Point {
  const u = 1 - t;
  return {
    x:
      u * u * u * curve.p0.x +
      3 * u * u * t * curve.p1.x +
      3 * u * t * t * curve.p2.x +
      t * t * t * curve.p3.x,
    y:
      u * u * u * curve.p0.y +
      3 * u * u * t * curve.p1.y +
      3 * u * t * t * curve.p2.y +
      t * t * t * curve.p3.y,
  };
}

function cubicTangentAngle(curve: Cubic, t: number) {
  const u = 1 - t;
  const dx =
    3 * u * u * (curve.p1.x - curve.p0.x) +
    6 * u * t * (curve.p2.x - curve.p1.x) +
    3 * t * t * (curve.p3.x - curve.p2.x);
  const dy =
    3 * u * u * (curve.p1.y - curve.p0.y) +
    6 * u * t * (curve.p2.y - curve.p1.y) +
    3 * t * t * (curve.p3.y - curve.p2.y);
  return Math.atan2(dy, dx);
}

function strokeCubic(
  ctx: CanvasRenderingContext2D,
  curve: Cubic,
  color: string,
  lineWidth: number
) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = lineWidth;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(curve.p0.x, curve.p0.y);
  ctx.bezierCurveTo(curve.p1.x, curve.p1.y, curve.p2.x, curve.p2.y, curve.p3.x, curve.p3.y);
  ctx.stroke();
  ctx.restore();
}

interface LeafPlacement {
  t: number;
  side: 1 | -1;
  length: number;
  width: number;
}

function drawLeavesOnCurve(
  ctx: CanvasRenderingContext2D,
  curve: Cubic,
  placements: LeafPlacement[],
  color: string,
  lineWidth: number,
  background: string
) {
  placements.forEach((placement) => {
    const point = cubicPoint(curve, placement.t);
    const tangent = cubicTangentAngle(curve, placement.t);
    ctx.save();
    ctx.translate(point.x, point.y);
    drawLeaf(
      ctx,
      placement.length,
      placement.width,
      tangent + placement.side * 0.95,
      color,
      lineWidth,
      background
    );
    ctx.restore();
  });
}

function drawTerminalLeaf(
  ctx: CanvasRenderingContext2D,
  curve: Cubic,
  length: number,
  width: number,
  color: string,
  lineWidth: number,
  background: string
) {
  ctx.save();
  ctx.translate(curve.p3.x, curve.p3.y);
  drawLeaf(ctx, length, width, cubicTangentAngle(curve, 1), color, lineWidth, background);
  ctx.restore();
}

function drawBotanicalOrnaments(ctx: CanvasRenderingContext2D, geo: Geometry) {
  const { dims, cfg, footerTop, footerHeight } = geo;
  const width = dims.width;
  const height = dims.height;
  const m = cfg.pad;
  const color = cfg.ornament;
  const lw = cfg.ornamentWidth;
  const bg = cfg.background;
  const leafW = m * 0.105;

  const topBranch: Cubic = {
    p0: { x: m * 0.78, y: m * 0.7 },
    p1: { x: m * 1.5, y: m * 0.48 },
    p2: { x: m * 2.3, y: m * 0.68 },
    p3: { x: m * 3.2, y: m * 0.54 },
  };
  const leftBranch: Cubic = {
    p0: { x: m * 0.68, y: m * 0.78 },
    p1: { x: m * 0.34, y: m * 1.5 },
    p2: { x: m * 0.72, y: m * 2.3 },
    p3: { x: m * 0.48, y: m * 3.15 },
  };

  [topBranch, leftBranch].forEach((branch) => strokeCubic(ctx, branch, color, lw));

  drawLeavesOnCurve(
    ctx,
    topBranch,
    [
      { t: 0.22, side: 1, length: m * 0.35, width: leafW },
      { t: 0.42, side: -1, length: m * 0.39, width: leafW },
      { t: 0.62, side: 1, length: m * 0.34, width: leafW },
      { t: 0.8, side: -1, length: m * 0.36, width: leafW },
    ],
    color,
    lw,
    bg
  );
  drawTerminalLeaf(ctx, topBranch, m * 0.38, leafW, color, lw, bg);

  drawLeavesOnCurve(
    ctx,
    leftBranch,
    [
      { t: 0.22, side: -1, length: m * 0.34, width: leafW },
      { t: 0.42, side: 1, length: m * 0.38, width: leafW },
      { t: 0.62, side: -1, length: m * 0.34, width: leafW },
      { t: 0.82, side: 1, length: m * 0.36, width: leafW },
    ],
    color,
    lw,
    bg
  );
  drawTerminalLeaf(ctx, leftBranch, m * 0.37, leafW, color, lw, bg);

  drawRose(ctx, m * 0.61, m * 0.61, m * 0.37, -0.35, color, lw, bg);

  const rightX = width - m * 0.62;
  const leafLength = m * 0.38;
  const lowerVine: Cubic = {
    p0: { x: rightX, y: height - m * 1.02 },
    p1: { x: width - m * 0.32, y: height - m * 1.55 },
    p2: { x: width - m * 0.86, y: footerTop + Math.min(m * 1.6, footerHeight * 0.35) },
    p3: { x: width - m * 0.58, y: footerTop - m * 0.02 },
  };
  const upperVine: Cubic = {
    p0: { x: width - m * 0.58, y: footerTop + m * 0.02 },
    p1: { x: width - m * 0.86, y: footerTop - m * 1.1 },
    p2: { x: width - m * 0.44, y: footerTop - m * 2.2 },
    p3: { x: width - m * 0.66, y: footerTop - Math.min(m * 3.6, geo.area.h * 0.38) },
  };
  const bloomLeft: Cubic = {
    p0: { x: width - m * 0.9, y: height - m * 0.88 },
    p1: { x: width - m * 1.36, y: height - m * 1.18 },
    p2: { x: width - m * 1.82, y: height - m * 1.18 },
    p3: { x: width - m * 2.28, y: height - m * 1.46 },
  };
  const bloomUp: Cubic = {
    p0: { x: width - m * 0.86, y: height - m * 1.0 },
    p1: { x: width - m * 1.1, y: height - m * 1.5 },
    p2: { x: width - m * 0.96, y: height - m * 2.05 },
    p3: { x: width - m * 1.24, y: height - m * 2.5 },
  };

  [lowerVine, upperVine, bloomLeft, bloomUp].forEach((branch) =>
    strokeCubic(ctx, branch, color, lw)
  );

  drawLeavesOnCurve(
    ctx,
    lowerVine,
    [
      { t: 0.18, side: -1, length: leafLength, width: leafW },
      { t: 0.34, side: 1, length: leafLength * 0.92, width: leafW },
      { t: 0.5, side: -1, length: leafLength, width: leafW },
      { t: 0.66, side: 1, length: leafLength * 0.9, width: leafW },
      { t: 0.82, side: -1, length: leafLength * 0.95, width: leafW },
    ],
    color,
    lw,
    bg
  );

  drawLeavesOnCurve(
    ctx,
    upperVine,
    [
      { t: 0.28, side: 1, length: leafLength * 0.9, width: leafW },
      { t: 0.52, side: -1, length: leafLength * 0.95, width: leafW },
      { t: 0.76, side: 1, length: leafLength * 0.88, width: leafW },
    ],
    color,
    lw,
    bg
  );
  drawRose(ctx, upperVine.p3.x, upperVine.p3.y, m * 0.14, 0.8, color, lw * 0.9, bg);

  drawLeavesOnCurve(
    ctx,
    bloomLeft,
    [
      { t: 0.42, side: -1, length: m * 0.4, width: leafW },
      { t: 0.72, side: 1, length: m * 0.36, width: leafW },
    ],
    color,
    lw,
    bg
  );
  drawTerminalLeaf(ctx, bloomLeft, m * 0.4, leafW, color, lw, bg);

  drawLeavesOnCurve(
    ctx,
    bloomUp,
    [
      { t: 0.38, side: 1, length: m * 0.36, width: leafW },
      { t: 0.7, side: -1, length: m * 0.34, width: leafW },
    ],
    color,
    lw,
    bg
  );
  drawTerminalLeaf(ctx, bloomUp, m * 0.36, leafW, color, lw, bg);

  drawRose(
    ctx,
    width - m * 0.62,
    height - m * 0.62,
    m * 0.42,
    -0.65,
    color,
    lw,
    bg
  );
}

function drawLineOrnaments(ctx: CanvasRenderingContext2D, geo: Geometry) {
  const { dims, cfg } = geo;
  const inset = cfg.borderInset + 18;
  const size = 26;
  const color = cfg.ornament;
  const lw = cfg.ornamentWidth;

  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = lw;
  ctx.lineCap = 'round';

  const corners: Array<[number, number, number, number]> = [
    [inset, inset, 1, 1],
    [dims.width - inset, inset, -1, 1],
    [inset, dims.height - inset, 1, -1],
    [dims.width - inset, dims.height - inset, -1, -1],
  ];

  corners.forEach(([x, y, sx, sy]) => {
    ctx.beginPath();
    ctx.moveTo(x, y + sy * size);
    ctx.lineTo(x, y);
    ctx.lineTo(x + sx * size, y);
    ctx.stroke();
  });

  ctx.restore();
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
  roundRectPath(ctx, rect.x, rect.y, rect.w, rect.h, CELL_RADIUS);
  ctx.clip();

  const gradient = ctx.createLinearGradient(
    rect.x,
    rect.y,
    rect.x + rect.w,
    rect.y + rect.h
  );
  if (frame === 'ivory') {
    gradient.addColorStop(0, 'rgba(15, 14, 12, 0.09)');
    gradient.addColorStop(0.55, 'rgba(154, 132, 88, 0.12)');
    gradient.addColorStop(1, 'rgba(15, 14, 12, 0.05)');
  } else {
    gradient.addColorStop(0, 'rgba(201, 164, 92, 0.16)');
    gradient.addColorStop(0.55, 'rgba(240, 233, 220, 0.06)');
    gradient.addColorStop(1, 'rgba(201, 164, 92, 0.04)');
  }
  ctx.fillStyle = gradient;
  ctx.fillRect(rect.x, rect.y, rect.w, rect.h);
  ctx.restore();

  ctx.save();
  ctx.fillStyle = cfg.mutedText;
  ctx.font = `500 ${frame === 'film' ? 14 : 16}px ${SANS_FONT}`;
  ctx.textBaseline = 'middle';
  drawTrackedText(
    ctx,
    `PHOTO ${String(index + 1).padStart(2, '0')}`,
    rect.x + rect.w / 2,
    rect.y + rect.h / 2,
    2.2,
    'center'
  );
  ctx.restore();
}

function drawCellBorder(ctx: CanvasRenderingContext2D, rect: Rect, cfg: FrameConfig) {
  const inset = cfg.cellBorderWidth / 2;
  ctx.save();
  roundRectPath(
    ctx,
    rect.x + inset,
    rect.y + inset,
    rect.w - cfg.cellBorderWidth,
    rect.h - cfg.cellBorderWidth,
    CELL_RADIUS
  );
  ctx.strokeStyle = cfg.cellBorder;
  ctx.lineWidth = cfg.cellBorderWidth;
  ctx.stroke();
  ctx.restore();
}

function drawFilmFrameNumber(
  ctx: CanvasRenderingContext2D,
  rect: Rect,
  index: number,
  cfg: FrameConfig
) {
  const label = String(index + 1).padStart(2, '0');
  const x = rect.x + 12;
  const y = rect.y + 12;
  const w = 40;
  const h = 24;

  ctx.save();
  ctx.fillStyle = 'rgba(15, 14, 12, 0.58)';
  roundRectPath(ctx, x, y, w, h, 4);
  ctx.fill();
  ctx.strokeStyle = 'rgba(240, 233, 220, 0.18)';
  ctx.lineWidth = 1;
  ctx.stroke();

  ctx.font = `500 13px ${SANS_FONT}`;
  ctx.fillStyle = cfg.text;
  ctx.textBaseline = 'middle';
  drawTrackedText(ctx, label, x + w / 2, y + h / 2 + 0.5, 1.6, 'center');
  ctx.restore();
}

function drawFooter(
  ctx: CanvasRenderingContext2D,
  geo: Geometry,
  frame: FrameKey,
  cfg: FrameConfig,
  caption: Caption
) {
  const { dims, footerHeight, footerTop } = geo;
  const padX = cfg.pad;
  const contentWidth = dims.width - padX * 2;
  const reservedRight = frame === 'film' ? 0 : cfg.pad * 1.9;
  const maxWidth = Math.max(200, contentWidth - reservedRight);
  const title = caption.title.trim() || 'Maison Nocturne';
  const subtitle = caption.subtitle.trim();
  const meta = caption.footerLine.trim();
  const baseTitle = frame === 'film' ? 54 : 72;
  const baseSubtitle = frame === 'film' ? 34 : 46;
  const baseMeta = frame === 'film' ? 14 : 17;

  const titleSize = fitFontSize(ctx, title, maxWidth, 600, baseTitle, 36, SERIF_FONT, 0);
  const subtitleSize = subtitle
    ? fitFontSize(ctx, subtitle, maxWidth, 500, baseSubtitle, 26, SERIF_FONT, 0, 'italic')
    : 0;
  const metaSize = meta
    ? fitFontSize(ctx, meta, maxWidth, 500, baseMeta, 11, SANS_FONT, 0.16)
    : 0;

  const titleLineH = titleSize * 0.9;
  const subtitleLineH = subtitle ? subtitleSize * 0.9 : 0;
  const gapSub = subtitle ? 6 : 0;
  const gapMeta = meta ? 30 : 0;
  const ruleH = meta ? 18 : 0;
  const metaLineH = meta ? Math.max(metaSize * 1.5, 20) : 0;
  const blockH =
    titleLineH +
    (subtitle ? gapSub + subtitleLineH : 0) +
    (meta ? gapMeta + ruleH + metaLineH : 0);
  const startY = footerTop + Math.max(44, (footerHeight - blockH) / 2);
  let top = startY;

  ctx.save();
  ctx.textBaseline = 'alphabetic';

  ctx.font = `600 ${titleSize}px ${SERIF_FONT}`;
  ctx.fillStyle = cfg.text;
  drawTrackedText(ctx, title, padX, top + titleSize * 0.82, 0, 'left');
  top += titleLineH;

  if (subtitle) {
    top += gapSub;
    ctx.font = `italic 500 ${subtitleSize}px ${SERIF_FONT}`;
    ctx.fillStyle = cfg.subtitleText;
    drawTrackedText(ctx, subtitle, padX, top + subtitleSize * 0.82, 0, 'left');
    top += subtitleLineH;
  }

  if (meta) {
    top += gapMeta;
    ctx.strokeStyle = cfg.accent;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(padX, top);
    ctx.lineTo(padX + Math.min(58, maxWidth * 0.12), top);
    ctx.stroke();
    top += ruleH;

    ctx.font = `500 ${metaSize}px ${SANS_FONT}`;
    ctx.fillStyle = cfg.metaText;
    drawTrackedText(
      ctx,
      meta,
      padX,
      top + metaSize * 0.82,
      Math.max(1.3, metaSize * 0.16),
      'left'
    );
  }

  ctx.restore();
}

function drawComposite(
  canvas: HTMLCanvasElement,
  images: (HTMLImageElement | null)[],
  layout: LayoutKey,
  frame: FrameKey,
  caption: Caption
) {
  const geo = createGeometry(layout, frame);
  const { dims, cfg } = geo;
  canvas.width = dims.width;
  canvas.height = dims.height;

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    return;
  }

  ctx.fillStyle = cfg.background;
  ctx.fillRect(0, 0, dims.width, dims.height);

  if (cfg.borderWidth > 0) {
    const inset = cfg.borderInset;
    ctx.save();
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
    ctx.restore();
  }

  geo.cells.forEach((rect, index) => {
    const image = images[index] ?? null;
    if (image) {
      drawCover(ctx, image, rect, CELL_RADIUS);
    } else {
      drawEmptyCell(ctx, rect, index, frame, cfg);
    }
    drawCellBorder(ctx, rect, cfg);
    if (frame === 'film') {
      drawFilmFrameNumber(ctx, rect, index, cfg);
    }
  });

  if (cfg.ornamentStyle === 'botanical') {
    drawBotanicalOrnaments(ctx, geo);
  } else {
    drawLineOrnaments(ctx, geo);
  }
  drawFooter(ctx, geo, frame, cfg, caption);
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
  const titleInput = dialog.querySelector<HTMLInputElement>('[data-photobooth-title]');
  const subtitleInput = dialog.querySelector<HTMLInputElement>('[data-photobooth-subtitle]');
  const footerLineInput = dialog.querySelector<HTMLInputElement>('[data-photobooth-footer-line]');
  const previewNote = dialog.querySelector<HTMLElement>('[data-photobooth-preview-note]');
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
    !titleInput ||
    !subtitleInput ||
    !footerLineInput ||
    !previewNote ||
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
  const titleEl: HTMLInputElement = titleInput;
  const subtitleEl: HTMLInputElement = subtitleInput;
  const footerLineEl: HTMLInputElement = footerLineInput;
  const previewNoteEl: HTMLElement = previewNote;
  const statusEl: HTMLElement = status;

  let layout: LayoutKey = 4;
  let frame: FrameKey = 'noir';
  let captures: (string | null)[] = Array.from({ length: LAYOUT_SLOTS[layout] }, () => null);
  let stream: MediaStream | null = null;
  let cameraRequest: Promise<boolean> | null = null;
  let cameraDenied = false;
  let capturing = false;
  let sequenceToken = 0;
  let previewToken = 0;
  const samplesPromise = Promise.all(SAMPLE_PHOTOS.map(loadImage));

  function announce(message: string) {
    statusEl.textContent = message;
  }

  function getCaption(): Caption {
    return {
      title: titleEl.value.trim() || 'Maison Nocturne',
      subtitle: subtitleEl.value.trim(),
      footerLine: footerLineEl.value.trim(),
    };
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
    const total = LAYOUT_SLOTS[layout];

    startEl.disabled = capturing;
    cameraEl.disabled = capturing;
    titleEl.disabled = capturing;
    subtitleEl.disabled = capturing;
    footerLineEl.disabled = capturing;
    previewNoteEl.hidden = filled === total;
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

    void Promise.all([
      Promise.all(captures.map((src) => (src ? loadImage(src) : Promise.resolve(null)))),
      samplesPromise,
    ]).then(([capturedImages, sampleImages]) => {
      if (token !== previewToken) {
        return;
      }
      const images = capturedImages.map(
        (image, index) => image ?? sampleImages[index % sampleImages.length] ?? null
      );
      drawComposite(previewEl, images, layout, frame, getCaption());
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
      announce(`Photo ${index + 1} of ${LAYOUT_SLOTS[layout]} uploaded.`);
    };

    reader.onerror = () => {
      announce('That image could not be read.');
    };

    reader.readAsDataURL(file);
  }

  function renderSlots() {
    const total = LAYOUT_SLOTS[layout];
    slotsEl.replaceChildren();

    captures.forEach((src, index) => {
      const item = document.createElement('li');
      item.className = 'photobooth-slot';

      const thumb = document.createElement('div');
      thumb.className = 'photobooth-slot-thumb';

      if (src) {
        const image = document.createElement('img');
        image.src = src;
        image.alt = `Photo ${index + 1} of ${total}`;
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
        `${src ? 'Retake' : 'Capture'} photo ${index + 1} of ${total}`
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
      uploadInput.setAttribute('aria-label', `Upload photo ${index + 1} of ${total}`);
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

    const total = LAYOUT_SLOTS[layout];

    try {
      for (const index of indices) {
        if (token !== sequenceToken || !dialog.open) {
          break;
        }

        announce(`Photo ${index + 1} of ${total}. Countdown started.`);
        const captured = await countdownAndCapture(index, token);

        if (!captured) {
          break;
        }

        renderSlots();
        refreshPreview();
        updateControls();
        announce(`Photo ${index + 1} of ${total} captured.`);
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
      captures = Array.from({ length: LAYOUT_SLOTS[next] }, (_, index) => captures[index] ?? null);
      layout = next;
      syncOptionButtons();
      renderSlots();
      refreshPreview();
      updateControls();
      announce(`${LAYOUT_LABELS[next]} layout selected.`);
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
      drawComposite(exportCanvas, images, layout, frame, getCaption());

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
      link.download = `maison-nocturne-photobooth-${LAYOUT_SLUGS[layout]}-${frame}.png`;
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

  titleEl.addEventListener('input', refreshPreview);
  subtitleEl.addEventListener('input', refreshPreview);
  footerLineEl.addEventListener('input', refreshPreview);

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
    captures = Array.from({ length: LAYOUT_SLOTS[layout] }, () => null);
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

  if (!footerLineEl.value.trim()) {
    footerLineEl.value = getDefaultFooterLine();
  }
  if (!subtitleEl.value.trim()) {
    subtitleEl.value = '& Celebration';
  }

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

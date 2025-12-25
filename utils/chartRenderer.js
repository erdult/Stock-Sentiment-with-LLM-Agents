import jpeg from "jpeg-js";

// Very small line chart renderer to JPEG using raw pixel buffer + jpeg-js.
// points: array of numbers (y values). width/height: pixels
export function renderLineChartToJpeg(points = [], opts = {}) {
  const width = opts.width || 800;
  const height = opts.height || 200;
  const bg = opts.bg || { r: 255, g: 255, b: 255 };
  const line = opts.line || { r: 30, g: 136, b: 229 };
  const line2 = opts.line2 || { r: 255, g: 140, b: 0 };

  // points: array of objects {y: Number | null}
  const ys1 = points.map(p => (typeof p === 'object' ? p.y : p));
  const points2 = opts.points2 || [];
  const ys2 = points2.map(p => (typeof p === 'object' ? p.y : p));

  if (ys1.length === 0 && ys2.length === 0) {
    const frameData = Buffer.alloc(width * height * 4, 255);
    const rawImageData = { data: frameData, width, height };
    return jpeg.encode(rawImageData, 80).data;
  }

  // compute scales independently for visual clarity
  const validYs1 = ys1.filter(v => Number.isFinite(v));
  const validYs2 = ys2.filter(v => Number.isFinite(v));

  const minY1 = validYs1.length ? Math.min(...validYs1) : 0;
  const maxY1 = validYs1.length ? Math.max(...validYs1) : 1;
  const span1 = (maxY1 - minY1) || 1;

  const minY2 = validYs2.length ? Math.min(...validYs2) : 0;
  const maxY2 = validYs2.length ? Math.max(...validYs2) : 1;
  const span2 = (maxY2 - minY2) || 1;

  const frameData = Buffer.alloc(width * height * 4);
  // fill background
  for (let i = 0; i < width * height; i++) {
    frameData[i * 4 + 0] = bg.r;
    frameData[i * 4 + 1] = bg.g;
    frameData[i * 4 + 2] = bg.b;
    frameData[i * 4 + 3] = 0xff;
  }

  // compute pixel pts for series 1 and 2 using the same X positions
  const len = Math.max(ys1.length, ys2.length);
  const pts1 = [];
  const pts2 = [];
  for (let i = 0; i < len; i++) {
    const x = Math.round((i / Math.max(1, len - 1)) * (width - 20) + 10);
    const y1 = Number.isFinite(ys1[i]) ? height - 10 - Math.round(((ys1[i] - minY1) / span1) * (height - 20)) : null;
    const y2 = Number.isFinite(ys2[i]) ? height - 10 - Math.round(((ys2[i] - minY2) / span2) * (height - 20)) : null;
    if (y1 !== null) pts1.push({ x, y: y1 });
    if (y2 !== null) pts2.push({ x, y: y2 });
  }

  // draw axes (light grey)
  const axCol = { r: 230, g: 230, b: 230 };
  for (let x = 8; x < width - 8; x++) {
    setPixel(frameData, width, height, x, height - 8, axCol);
  }
  for (let y = 8; y < height - 8; y++) {
    setPixel(frameData, width, height, 8, y, axCol);
  }

  // draw series 1
  for (let i = 1; i < pts1.length; i++) {
    drawLine(frameData, width, height, pts1[i - 1].x, pts1[i - 1].y, pts1[i].x, pts1[i].y, line);
  }

  // draw series 2
  for (let i = 1; i < pts2.length; i++) {
    drawLine(frameData, width, height, pts2[i - 1].x, pts2[i - 1].y, pts2[i].x, pts2[i].y, line2);
  }

  const rawImageData = { data: frameData, width, height };
  return jpeg.encode(rawImageData, 85).data;
}

function setPixel(buf, width, height, x, y, col) {
  if (x < 0 || x >= width || y < 0 || y >= height) return;
  const idx = (y * width + x) * 4;
  buf[idx + 0] = col.r;
  buf[idx + 1] = col.g;
  buf[idx + 2] = col.b;
  buf[idx + 3] = 0xff;
}

// Bresenham
function drawLine(buf, width, height, x0, y0, x1, y1, col) {
  let dx = Math.abs(x1 - x0);
  let sx = x0 < x1 ? 1 : -1;
  let dy = -Math.abs(y1 - y0);
  let sy = y0 < y1 ? 1 : -1;
  let err = dx + dy;

  while (true) {
    setPixel(buf, width, height, x0, y0, col);
    if (x0 === x1 && y0 === y1) break;
    let e2 = 2 * err;
    if (e2 >= dy) { err += dy; x0 += sx; }
    if (e2 <= dx) { err += dx; y0 += sy; }
  }
}

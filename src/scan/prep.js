/* the two clean-ups of the strip (used in a worker, or here when workers are not available) */
function boxBlur(v, w, h, r) {   // mean over a (2r+1)² square, with an integral image
  const I = new Float64Array((w + 1) * (h + 1));
  for (let y = 0; y < h; y++) { let row = 0; for (let x = 0; x < w; x++) { row += v[y * w + x]; I[(y + 1) * (w + 1) + x + 1] = I[y * (w + 1) + x + 1] + row; } }
  const out = new Float32Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const x0 = Math.max(0, x - r), x1 = Math.min(w, x + r + 1), y0 = Math.max(0, y - r), y1 = Math.min(h, y + r + 1);
    out[y * w + x] = (I[y1 * (w + 1) + x1] - I[y0 * (w + 1) + x1] - I[y1 * (w + 1) + x0] + I[y0 * (w + 1) + x0]) / ((x1 - x0) * (y1 - y0));
  }
  return out;
}
/* contrast stretched between the 1st and 99th percentiles (histogram, no sorting), to grey RGBA */
function stretchRGBA(v, cut = 0.01) {
  let mn = Infinity, mx = -Infinity;
  for (const x of v) { if (x < mn) mn = x; if (x > mx) mx = x; }
  const B = 1024, hist = new Uint32Array(B), span = (mx - mn) || 1;
  for (const x of v) hist[Math.min(B - 1, ((x - mn) / span * B) | 0)]++;
  const nLo = v.length * cut, nHi = v.length * (1 - cut);
  let acc = 0, lo = mn, hi = mx;
  for (let i = 0; i < B; i++) { const prev = acc; acc += hist[i]; if (prev <= nLo && acc > nLo) lo = mn + span * i / B; if (prev < nHi && acc >= nHi) { hi = mn + span * (i + 1) / B; break; } }
  const k = 255 / Math.max(1, hi - lo), out = new Uint8ClampedArray(v.length * 4);
  for (let i = 0; i < v.length; i++) { const x = (v[i] - lo) * k; out[i * 4] = out[i * 4 + 1] = out[i * 4 + 2] = x; out[i * 4 + 3] = 255; }
  return out;
}
export function cleanups(rgba, w, h) {
  const v = new Float32Array(w * h);
  for (let i = 0, j = 0; j < v.length; i += 4, j++) v[j] = rgba[i] * 0.299 + rgba[i + 1] * 0.587 + rgba[i + 2] * 0.114;
  const soft = boxBlur(v, w, h, 2), a = new Float32Array(v.length);
  for (let i = 0; i < v.length; i++) a[i] = v[i] + 1.6 * (v[i] - soft[i]);   // unsharp mask
  const bg = boxBlur(v, w, h, 18), b = new Float32Array(v.length);
  for (let i = 0; i < v.length; i++) b[i] = 128 + (v[i] - bg[i]);           // dark text on any background
  return [stretchRGBA(a), stretchRGBA(b)];
}

/* Card scanner, reading part: camera frame → cleaned-up images of the card's bottom strip → text.
   Tesseract runs in the browser (files copied to public/ocr by scripts/copy-ocr.mjs). */

const BASE = import.meta.env.BASE_URL + "ocr/";
let readersP = null;

/* two readers working side by side (one per clean-up of the image): a frame is read in the time of one */
export function getReaders() {
  readersP ||= (async () => {
    const { createWorker, PSM } = await import("tesseract.js");
    const make = async () => {
      const w = await createWorker("eng", 1, { workerPath: BASE + "worker.min.js", corePath: BASE, langPath: BASE.replace(/\/$/, ""), workerBlobURL: false });
      await w.setParameters({ tessedit_char_whitelist: "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789/ ", tessedit_pageseg_mode: PSM.SPARSE_TEXT });
      return w;
    };
    return Promise.all([make(), make()]);
  })().catch(e => { readersP = null; throw e; });
  return readersP;
}
export const getReader = () => getReaders().then(r => r[0]);

/* where the card sits in the camera image: the on-screen frame, mapped from the displayed video to its real pixels */
export function frameInVideo(video, frameEl) {
  // the picture fills the scan box (drawn with "cover"): measure the box, not the video element
  const vr = (video.parentElement || video).getBoundingClientRect(), fr = frameEl.getBoundingClientRect();
  const vw = video.videoWidth, vh = video.videoHeight;
  const scale = Math.max(vr.width / vw, vr.height / vh);   // the video is shown with object-fit: cover
  const ox = (vr.width - vw * scale) / 2, oy = (vr.height - vh * scale) / 2;
  return { x: (fr.left - vr.left - ox) / scale, y: (fr.top - vr.top - oy) / scale, w: fr.width / scale, h: fr.height / scale };
}

/* bottom strip of the card, full width: recent cards print code and number on the left,
   older ones (« 98/99 ») on the right; a bit taller than needed to forgive the framing */
export function stripCanvas(src, r, width = 1100) {
  const sx = r.x, sy = r.y + r.h * 0.85, sw = r.w, sh = r.h * 0.18;   // a little past the frame: forgives a card held a bit low
  const c = document.createElement("canvas");
  c.width = width; c.height = Math.round(width * sh / sw);
  const g = c.getContext("2d", { willReadFrequently: true });
  g.imageSmoothingQuality = "high";
  g.drawImage(src, sx, sy, sw, sh, 0, 0, c.width, c.height);
  return c;
}

/* two clean-ups that fail on different cards: sharpened contrast, and "flattened" (background lighting removed),
   computed in a worker (the camera picture stays smooth meanwhile) */
let worker = null, wid = 0;
const pending = new Map();
function prepWorker() {
  if (worker !== null) return worker;
  try {
    worker = new Worker(new URL("./prep.worker.js", import.meta.url), { type: "module" });
    worker.onmessage = e => { const p = pending.get(e.data.id); if (p) { pending.delete(e.data.id); p(e.data); } };
    worker.onerror = () => { worker = false; for (const p of pending.values()) p(null); pending.clear(); };
  } catch { worker = false; }
  return worker;
}
const toCanvas = (rgba, w, h) => {
  const c = document.createElement("canvas"); c.width = w; c.height = h;
  c.getContext("2d").putImageData(new ImageData(rgba, w, h), 0, 0); return c;
};
export async function variants(strip) {
  const w = strip.width, h = strip.height;
  const rgba = strip.getContext("2d", { willReadFrequently: true }).getImageData(0, 0, w, h).data;
  const wk = prepWorker();
  let out = null;
  if (wk) {
    const id = ++wid;
    out = await new Promise(res => { pending.set(id, res); wk.postMessage({ id, rgba, w, h }, [rgba.buffer]); });
  }
  if (!out) { const { cleanups } = await import("./prep.js"); const [a, b] = cleanups(strip.getContext("2d").getImageData(0, 0, w, h).data, w, h); out = { a, b }; }
  return [toCanvas(out.a, w, h), toCanvas(out.b, w, h)];
}

/* reads one camera frame: both clean-ups at the same time, one text each */
export async function readFrame(src, rect) {
  const rs = await getReaders();
  const vs = await variants(stripCanvas(src, rect));
  return Promise.all(vs.map((c, i) => rs[i % rs.length].recognize(c).then(r => r.data.text)));
}

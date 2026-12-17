/* Clean-ups of the card's bottom strip for the text reader, done off the main thread so the camera picture stays smooth.
   In: { id, rgba (Uint8ClampedArray), w, h } — out: { id, a, b } two grey RGBA pictures (sharpened, flattened). */
import { cleanups } from "./prep.js";
self.onmessage = e => {
  const { id, rgba, w, h } = e.data;
  const [a, b] = cleanups(rgba, w, h);
  self.postMessage({ id, a, b }, [a.buffer, b.buffer]);
};

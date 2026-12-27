/* Turns a PDF into pictures the photo reader can read, on the owner's own device.
   pdf.js 4.10.38 (Mozilla, Apache 2.0, in pdfjs/) loads only when someone picks a PDF. */
const WIDE = 1240, TALL = 1750, OVERLAP = 140;
export const MOST = 8; // pictures per PDF, since the reader has a daily limit

export async function pdfPages(file) {
  const lib = await import('./pdfjs/pdf.min.mjs');
  lib.GlobalWorkerOptions.workerSrc = new URL('./pdfjs/pdf.worker.min.mjs', import.meta.url).href;
  const task = lib.getDocument({ data: await file.arrayBuffer(), isEvalSupported: false });
  try {
    const doc = await task.promise, pictures = [];
    let pages = 0;
    for (; pages < doc.numPages && pictures.length < MOST; pages++) {
      const page = await doc.getPage(pages + 1), scale = WIDE / page.getViewport({ scale: 1 }).width;
      const high = page.getViewport({ scale }).height;
      // A web page saved as one long sheet is cut into overlapping pieces.
      for (let top = 0; pictures.length < MOST; top += TALL - OVERLAP) {
        const cv = Object.assign(document.createElement('canvas'), { width: WIDE, height: Math.ceil(Math.min(TALL, high - top)) });
        await page.render({ canvasContext: cv.getContext('2d'), viewport: page.getViewport({ scale, offsetY: -top }) }).promise;
        const blob = await new Promise(done => cv.toBlob(done, 'image/jpeg', 0.88));
        if (!blob) throw new Error('could not draw the page');
        pictures.push(blob);
        if (top + TALL >= high) break;
        if (pictures.length === MOST) return { pictures, cut: true };
      }
    }
    return { pictures, cut: pages < doc.numPages };
  } finally { task.destroy(); }
}

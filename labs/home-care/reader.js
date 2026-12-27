/* Reading a receipt from a photo, with the same reader Car care uses: a relay in AWS hands the photo to a model on a PC Joey
   runs, gets the fields back and deletes the photo. It knows car services, so only the company, phone, date, total and
   description are used here. What it reads is a clue: the owner checks every field. */
const RELAY = 'https://6fomm76cr3mnnc4gnejwui6nke0cuyvq.lambda-url.us-east-1.on.aws';
const pause = ms => new Promise(done => setTimeout(done, ms));

// Redrawing a photo makes it small enough to send and drops its hidden data, such as GPS.
export async function shrink(file, most = 1600, qualities = [0.88], size = Infinity) {
  const img = await createImageBitmap(file, { imageOrientation: 'from-image' });
  const k = Math.min(1, most / Math.max(img.width, img.height));
  const cv = Object.assign(document.createElement('canvas'), { width: Math.round(img.width * k), height: Math.round(img.height * k) });
  cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height);
  let blob;
  for (const q of qualities) {
    blob = await new Promise(done => cv.toBlob(done, 'image/jpeg', q));
    if (blob && blob.size <= size) break;
  }
  if (!blob) throw new Error('could not shrink the photo');
  return blob;
}

// The fields, or null when the PC is off or busy. Throws when the photo couldn't be read.
export async function readReceipt(blob) {
  const ask = async (path, body) => {
    const res = await fetch(RELAY + path, { signal: AbortSignal.timeout(15000), ...(body && { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }) });
    if (!res.ok) throw new Error(`relay answered ${res.status}`);
    return res.json();
  };
  const job = await ask('/jobs', { kind: 'receipt' });
  if (!job.online) return null;
  const form = new FormData();
  for (const [k, v] of Object.entries(job.upload.fields)) form.append(k, v);
  form.append('file', blob);
  if (!(await fetch(job.upload.url, { method: 'POST', body: form, signal: AbortSignal.timeout(45000) })).ok) throw new Error('upload failed');
  await ask(`/jobs/${job.id}/ready`, {});
  for (const end = Date.now() + 60000; Date.now() < end;) {
    await pause(1200);
    const now = await ask(`/jobs/${job.id}`);
    if (now.status === 'done') return now.fields;
    if (now.status === 'failed') break;
  }
  throw new Error('not read');
}

// The first pages of a PDF as pictures, and whether there were more. Car care's old lab page has Mozilla's pdf.js, so it's shared, not copied.
export async function pagesOf(file) {
  const { pdfPages } = await import('../family-driver/pages.js');
  const { pictures, cut } = await pdfPages(file);
  return { pictures: pictures.slice(0, 4), cut: cut || pictures.length > 4 };
}

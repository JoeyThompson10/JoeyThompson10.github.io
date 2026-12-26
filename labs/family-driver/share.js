/* A car's for-sale page travels inside its own link, after the #, which browsers never
   send to a server. So nothing is stored anywhere, and the link is the history. */

export const TOP = 15; // newest records in the link, so the QR code stays easy to scan

const pipe = async (bytes, stream) => new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(stream)).arrayBuffer());
const to64 = bytes => btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const from64 = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));

// "z" marks compressed data, "j" plain, for browsers without CompressionStream.
export async function pack(data) {
  const bytes = new TextEncoder().encode(JSON.stringify(data));
  return 'CompressionStream' in window ? `z${to64(await pipe(bytes, new CompressionStream('deflate-raw')))}` : `j${to64(bytes)}`;
}

export async function unpack(s) {
  const bytes = from64(s.slice(1));
  return JSON.parse(new TextDecoder().decode(s[0] === 'z' ? await pipe(bytes, new DecompressionStream('deflate-raw')) : bytes));
}

export function qrSvg(text) {
  const qr = window.qrcode(0, 'L');
  qr.addData(text, 'Byte');
  qr.make();
  const n = qr.getModuleCount(), q = 4;
  let d = '';
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (qr.isDark(y, x)) d += `M${x + q} ${y + q}h1v1h-1z`;
  return `<svg class="qr" viewBox="0 0 ${n + q * 2} ${n + q * 2}" role="img" aria-label="QR code that opens this car’s page" shape-rendering="crispEdges"><rect width="100%" height="100%" fill="#fff"/><path d="${d}" fill="#000"/></svg>`;
}

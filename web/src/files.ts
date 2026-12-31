// Reads the files a maker attaches. They stay in the browser and go only to Google with the request.
import type { SiteFile } from './gemini';

export const ACCEPT = '.pdf,.docx,.txt,.md,.csv,.json,.html,image/png,image/jpeg,image/webp,image/gif';
export const MAX_FILES = 8, MAX_SEND = 14_000_000;

const dataUrl = (b: Blob) => new Promise<string>((ok, no) => { const r = new FileReader(); r.onload = () => ok(String(r.result)); r.onerror = () => no(new Error('Could not read that file.')); r.readAsDataURL(b); });

/** Shrink a picture so it loads fast and fits when published. */
export async function shrinkImage(file: File, max = 1200): Promise<string> {
  const img = await createImageBitmap(file).catch(() => { throw new Error(`${file.name} is not a picture this browser can open.`); });
  for (let side = max; ; side = Math.round(side * 0.75)) {
    const k = Math.min(1, side / Math.max(img.width, img.height));
    const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(img.width * k)); c.height = Math.max(1, Math.round(img.height * k));
    c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height);
    const url = c.toDataURL('image/webp', 0.82);   // keeps see-through areas; browsers without WebP give PNG
    if (url.length < 350_000 || side < 300) return url;
  }
}

export async function readFile(file: File): Promise<SiteFile> {
  const name = file.name, ext = name.split('.').pop()!.toLowerCase();
  if (file.type.startsWith('image/')) {
    const url = await shrinkImage(file);
    return { kind: 'image', name, url, mime: url.slice(5, url.indexOf(';')), size: url.length };
  }
  if (ext === 'pdf') {
    if (file.size > 10_000_000) throw new Error(`${name} is over 10 MB.`);
    const data = (await dataUrl(file)).split(',')[1];
    return { kind: 'pdf', name, data, size: data.length };
  }
  if (file.size > 10_000_000) throw new Error(`${name} is over 10 MB.`);
  let text: string;
  if (ext === 'docx') text = (await (await import('mammoth')).default.extractRawText({ arrayBuffer: await file.arrayBuffer() })).value;
  else if (['txt', 'md', 'csv', 'json', 'html', 'htm'].includes(ext)) text = await file.text();
  else throw new Error(`${name}: use PDF, Word (.docx), text or a picture.`);
  if (!text.trim()) throw new Error(`No text found in ${name}.`);
  text = text.slice(0, 200_000);
  return { kind: 'text', name, text, size: text.length };
}

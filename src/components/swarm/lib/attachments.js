export const MAX_IMAGE_BYTES = 8 * 1024 * 1024;
export const MAX_DOCS = 3;
export const MAX_DOC_CHARS = 60_000;
const MAX_EDGE = 1600;

const TEXT_FILE = /\.(txt|md|markdown|json|jsonl|csv|tsv|log|html?|css|scss|xml|ya?ml|ini|conf|cfg|toml|sql|py|jsx?|tsx?|mjs|cjs|sh|bash|go|rb|rs|java|c|cc|cpp|h|hpp|cs|swift|kt|php|r|tex|srt|vtt)$/i;
export const ACCEPT = 'image/*,text/*,.md,.markdown,.json,.jsonl,.csv,.tsv,.log,.xml,.yaml,.yml,.ini,.conf,.toml,.sql,.py,.js,.jsx,.ts,.tsx,.sh,.go,.rb,.rs,.java,.c,.cpp,.h,.cs,.swift,.kt,.php,.r,.tex,.srt,.vtt';

export const isImage = (file) => file.type.startsWith('image/') && file.type !== 'image/svg+xml';
const mb = (bytes) => `${(bytes / 1024 / 1024).toFixed(1)} MB`;

/** A phone photo becomes a few hundred KB, small enough to send quickly. */
export async function readImage(file) {
  if (file.size > MAX_IMAGE_BYTES) throw new Error(`${file.name || 'That image'} is ${mb(file.size)}. Images can be up to 8 MB.`);
  let bitmap;
  try { bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' }); } catch {
    throw new Error(`This browser can't open ${file.name || 'that image'}. Try a JPG or PNG.`);
  }
  const scale = Math.min(1, MAX_EDGE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#fff';   // JPEG has no transparency
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return { name: file.name || 'Pasted image', dataUrl: canvas.toDataURL('image/jpeg', 0.86) };
}

export async function readDocument(file) {
  const name = file.name || 'document.txt';
  if (!TEXT_FILE.test(name) && !file.type.startsWith('text/')) {
    throw new Error(`${name} isn't a text file. Use .txt, .md, .csv, .json or code. For a PDF, paste its text.`);
  }
  if (file.size > MAX_DOC_CHARS * 4) throw new Error(`${name} is too long. Documents can have up to ${MAX_DOC_CHARS.toLocaleString()} characters.`);
  const text = await file.text();
  if (text.includes('\u0000')) throw new Error(`${name} isn't a text file.`);
  if (!text.trim()) throw new Error(`${name} is empty.`);
  if (text.length > MAX_DOC_CHARS) {
    throw new Error(`${name} has ${text.length.toLocaleString()} characters. Documents can have up to ${MAX_DOC_CHARS.toLocaleString()}.`);
  }
  return { name, text };
}

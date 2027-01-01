// The typeface of the site as css with the letters inside, for a file that has to look the same anywhere. '' when it can't be had: then the
// typeface of the system is used. Work Sans is under the Open Font License, which allows this.
const FROM = 'https://fonts.googleapis.com/css2?family=Work+Sans:wght@400..700&display=swap'
let coming = null

const inText = (blob) => new Promise((yes, no) => { const r = new FileReader(); r.onload = () => yes(r.result); r.onerror = () => no(r.error); r.readAsDataURL(blob) })
async function fetched() {
  const signal = AbortSignal.timeout(4000), css = await (await fetch(FROM, { signal })).text(), parts = [...css.matchAll(/\/\* latin(?:-ext)? \*\/\s*(@font-face\s*\{[^}]*\})/g)].map((m) => m[1])
  return (await Promise.all(parts.map(async (part) => {
    const url = /url\((https:\/\/fonts\.gstatic\.com\/[^)]+\.woff2)\)/.exec(part)?.[1], res = url && await fetch(url, { signal })
    return res?.ok ? part.replace(url, (await inText(await res.blob())).replace(/^data:[^;,]*/, 'data:font/woff2')) : ''
  }))).join('\n')
}
export const typeface = () => (coming ??= fetched().catch(() => { coming = null; return '' }))

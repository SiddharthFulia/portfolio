// PDF files made here: a form, a book with chapters and links, a page that is
// turned and cut, and a page with hidden layers.
import { readFileSync } from 'node:fs'
import { fontFile } from '../../src/tools/kits/pdf/fontFile.js'
import { PDFDocument, PDFHexString, PDFRawStream, decodePDFRawStream, PDFName, PDFString, StandardFonts, degrees, rgb } from '@cantoo/pdf-lib'

const made = async (name, build) => {
  const doc = await PDFDocument.create()
  await build(doc, await doc.embedFont(StandardFonts.Helvetica), await doc.embedFont(StandardFonts.HelveticaBold))
  return { name, mimeType: 'application/pdf', buffer: Buffer.from(await doc.save()) }
}
const A4 = [595.28, 841.89]

export const FORM = await made('form.pdf', async (doc, font) => {
  const [a, b] = [doc.addPage(A4), doc.addPage(A4)], form = doc.getForm()
  a.drawText('Application', { x: 60, y: 760, size: 24, font }); b.drawText('Second sheet', { x: 60, y: 760, size: 24, font }); doc.addPage(A4).drawText('Third sheet', { x: 60, y: 760, size: 24, font })
  form.createTextField('person.name').addToPage(a, { x: 60, y: 680, width: 240, height: 26 })
  const notes = form.createTextField('notes'); notes.enableMultiline(); notes.addToPage(a, { x: 60, y: 560, width: 300, height: 90 })
  form.createCheckBox('agree').addToPage(a, { x: 60, y: 510, width: 20, height: 20 })
  const size = form.createRadioGroup('size'); size.addOptionToPage('small', a, { x: 60, y: 460, width: 20, height: 20 }); size.addOptionToPage('large', b, { x: 60, y: 660, width: 20, height: 20 })
  const city = form.createDropdown('city'); city.addOptions(['Berlin', 'Mumbai', 'Oslo']); city.addToPage(a, { x: 60, y: 400, width: 160, height: 26 })
  const only = form.createTextField('second'); only.setText('kept'); only.addToPage(b, { x: 60, y: 600, width: 200, height: 26 })
})

const CHAPTERS = ['Beginnings', 'The middle part', 'Endings']
export const BOOK = await made('book.pdf', async (doc, font, bold) => {
  doc.setTitle('A small book'); doc.setAuthor('Nobody'); doc.setSubject('Testing'); doc.setKeywords(['one', 'two'])
  const c = doc.context, pages = CHAPTERS.flatMap((title, i) => {
    const p = doc.addPage(A4)
    p.drawText(title, { x: 60, y: 740, size: 26, font: bold })
    for (let k = 0; k < 6; k++) p.drawText(`Line ${k + 1} of chapter ${i + 1}, written in small letters for reading.`, { x: 60, y: 690 - k * 18, size: 11, font })
    const q = doc.addPage(A4); q.drawText(`More of chapter ${i + 1}.`, { x: 60, y: 740, size: 11, font })
    return [p, q]
  })
  // chapter 1 has a part below it, chapter 3 is found by a name
  const refs = [0, 1, 2, 3].map(() => c.nextRef()), root = c.nextRef(), to = (i) => [pages[i].ref, PDFName.of('XYZ'), 0, 800, 0]
  c.assign(refs[0], c.obj({ Title: PDFHexString.fromText('Beginnings'), Parent: root, Next: refs[1], First: refs[3], Last: refs[3], Count: 1, Dest: to(0) }))
  c.assign(refs[3], c.obj({ Title: PDFHexString.fromText('A part of it'), Parent: refs[0], Dest: to(1) }))
  c.assign(refs[1], c.obj({ Title: PDFHexString.fromText('The middle part'), Parent: root, Prev: refs[0], Next: refs[2], A: { S: 'GoTo', D: to(2) } }))
  c.assign(refs[2], c.obj({ Title: PDFHexString.fromText('Endings'), Parent: root, Prev: refs[1], Dest: PDFString.of('end') }))
  c.assign(root, c.obj({ Type: 'Outlines', First: refs[0], Last: refs[2], Count: 4 }))
  doc.catalog.set(PDFName.of('Outlines'), root)
  doc.catalog.set(PDFName.of('Names'), c.obj({ Dests: { Names: [PDFString.of('end'), to(4)] } }))
  const link = (rect, more) => pages[0].node.addAnnot(c.register(c.obj({ Type: 'Annot', Subtype: 'Link', Rect: rect, Border: [0, 0, 0], ...more })))
  link([60, 500, 200, 520], { Dest: to(4) })
  link([60, 470, 200, 490], { A: { S: 'URI', URI: PDFString.of('https://example.com/a?b=1') } })
})

// 400 x 300 shown on its side, and only the part from (50, 40) on
export const TURNED = await made('turned.pdf', async (doc, font) => {
  const p = doc.addPage([500, 400])
  p.drawText('Sideways', { x: 80, y: 200, size: 30, font }); p.drawRectangle({ x: 50, y: 40, width: 20, height: 20, color: rgb(1, 0, 0) })
  p.setCropBox(50, 40, 400, 300); p.setRotation(degrees(90))
})

// An empty sheet, a sheet with a few specks, one with a little text, one with a pale grey ground
export const GAPS = await made('gaps.pdf', async (doc, font) => {
  doc.addPage(A4).drawText('Has text', { x: 60, y: 700, size: 14, font })
  doc.addPage(A4)
  const s = doc.addPage(A4); for (const [x, y] of [[200, 300], [400, 610]]) s.drawRectangle({ x, y, width: 1, height: 1, color: rgb(0.3, 0.3, 0.3) })
  doc.addPage(A4).drawText('Also', { x: 60, y: 700, size: 12, font })
})
const paged = (name, words) => made(name, async (doc, font) => words.forEach((w) => doc.addPage(A4).drawText(w, { x: 60, y: 700, size: 20, font })))
const FRONTS = await paged('fronts.pdf', ['1', '3', '5']), BACKS = await paged('backs.pdf', ['6', '4', '2'])

/** All that a file holds as one text: every object, and every stream unpacked. */
export async function everything(doc) {
  const out = []
  for (const [, o] of doc.context.enumerateIndirectObjects()) {
    out.push(String(o).replace(/<([0-9a-fA-F]{4,})>/g, (m, h) => { const b = Buffer.from(h, 'hex'); return ` ${b.toString('latin1')} ${h.toUpperCase().startsWith('FEFF') ? b.subarray(2).swap16().toString('utf16le') : ''} ` }))
    if (o instanceof PDFRawStream) try { out.push(Buffer.from(decodePDFRawStream(o).decode()).toString('latin1').replace(/<([0-9a-fA-F]+)>/g, (m, h) => Buffer.from(h, 'hex').toString('latin1'))) } catch { /* a picture */ }
  }
  return out.join('\n')
}

/** Pieces of text with their places on the page as it is seen, from the bottom left. */
export async function places(bytes, password) {
  const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs'), doc = await pdfjs.getDocument({ data: new Uint8Array(bytes), password, verbosity: 0 }).promise, out = []
  for (let i = 1; i <= doc.numPages; i++) {
    const p = await doc.getPage(i), v = p.getViewport({ scale: 1 }), { items } = await p.getTextContent()
    for (const t of items) if (t.str.trim()) { const [x, y] = v.convertToViewportPoint(t.transform[4], t.transform[5]); out.push({ page: i, str: t.str, x, y: v.height - y, w: t.width, size: Math.hypot(t.transform[0], t.transform[1]), W: v.width, H: v.height }) }
  }
  return out
}
const at = async (r, str) => { const all = (await places(r.bytes)).filter((t) => (str instanceof RegExp ? str.test(t.str) : t.str === str)); if (!all.length) throw new Error(`no "${str}" on the pages`); return all }
const near = (a, b, by = 1.5) => { if (Math.abs(a - b) > by) throw new Error(`${a} should be ${b}`) }
/** The colour the visitor sees in the result, at a share of the width and the height of a page. */
const seen = async (page, n, fx, fy) => { const c = page.locator('.tl-results .tl-pdf .tl-pdf-page canvas').nth(n); await c.scrollIntoViewIfNeeded(); await page.waitForFunction((e) => 'ready' in e.dataset, await c.elementHandle()); return c.evaluate((e, [fx, fy]) => [...e.getContext('2d').getImageData(Math.floor(e.width * fx), Math.floor(e.height * fy), 1, 1).data].slice(0, 3), [fx, fy]) }
const alike = (a, b, by = 12) => { if (a.some((x, i) => Math.abs(x - b[i]) > by)) throw new Error(`the colour is ${a}, it should be ${b}`) }
const sizes = async (help, r) => (await help.pdf(r.bytes)).getPages().map((p) => { const { width, height } = p.getCropBox(); return p.getRotation().angle % 180 ? [height, width] : [width, height] })

// A photo without loss (a slow change of colours with some grain), and one that is see-through on its left half
const raw = (w, h) => { const b = new Uint8Array(w * h * 3); let s = 7; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; const n = (s >>> 28) - 8, p = (y * w + x) * 3; b[p] = Math.max(0, Math.min(255, (x / w) * 255 + n)); b[p + 1] = Math.max(0, Math.min(255, (y / h) * 255 + n)); b[p + 2] = 120 + n } return b }
export const PHOTO = await made('photo.pdf', async (doc, font) => {
  const c = doc.context, base = { Type: 'XObject', Subtype: 'Image', BitsPerComponent: 8 }, p = doc.addPage(A4)
  const mask = c.register(c.flateStream(Uint8Array.from({ length: 400 * 300 }, (_, i) => (i % 400 < 200 ? 0 : 255)), { ...base, Width: 400, Height: 300, ColorSpace: 'DeviceGray' }))
  const big = c.register(c.flateStream(raw(2400, 1600), { ...base, Width: 2400, Height: 1600, ColorSpace: 'DeviceRGB' })), half = c.register(c.flateStream(raw(400, 300), { ...base, Width: 400, Height: 300, ColorSpace: 'DeviceRGB', SMask: mask }))
  p.drawText('A page with photos', { x: 60, y: 780, size: 18, font })
  p.node.normalize(); p.node.setXObject(PDFName.of('A'), big); p.node.setXObject(PDFName.of('B'), half)
  p.node.addContentStream(c.register(c.stream('q 480 0 0 320 60 420 cm /A Do Q q 200 0 0 150 60 200 cm /B Do Q')))
})
// Paragraphs, headings by size and by weight, lists, a header and page numbers on each of four pages
const report = (name, second) => made(name, async (doc, font, bold) => {
  const slanted = await doc.embedFont(StandardFonts.HelveticaOblique)
  for (let i = 1; i <= 4; i++) {
    const p = doc.addPage(A4), t = (s, x, y, size, f = font) => p.drawText(s, { x, y, size, font: f })
    t('Harbour report 2027', 60, 805, 9); t(`Page ${i} of 4`, 270, 30, 9)
    if (i > 1) { t(`Text of ${i === 2 ? second : `page ${i}`}, one line only.`, 60, 740, 11); continue }
    t('The old harbour', 60, 740, 24, bold); t('How it began', 60, 690, 15, bold)
    t('Ships have stopped here for as long as anybody can remember, and the first', 60, 660, 11); t('wall was built by people who sold salt and rope to those who came by. It was re-', 60, 645, 11); t('paired many times.', 60, 630, 11)
    t('A second paragraph starts here.', 60, 600, 11)
    t('\u2022 Salt', 70, 570, 11); t('\u2022 Rope', 70, 555, 11); t('1. Come in', 70, 530, 11); t('2. Tie up', 70, 515, 11)
    t('A word in ', 60, 480, 11); t('bold', 60 + font.widthOfTextAtSize('A word in ', 11), 480, 11, bold); t(' and one ', 60 + font.widthOfTextAtSize('A word in ', 11) + bold.widthOfTextAtSize('bold', 11), 480, 11); t('slanted.', 60 + font.widthOfTextAtSize('A word in  and one ', 11) + bold.widthOfTextAtSize('bold', 11), 480, 11, slanted)
    t('Tonnes', 60, 440, 11); t('Year', 220, 440, 11); t('1,200', 60, 425, 11); t('1899', 220, 425, 11)
  }
})
export const REPORT = await report('report.pdf', 'page 2'), REPORT2 = await report('report-new.pdf', 'sheet 7')
const LETTERHEAD = await made('paper.pdf', async (doc, font) => { const p = doc.addPage(A4); p.drawText('ACME LTD', { x: 400, y: 800, size: 14, font }); p.drawRectangle({ x: 0, y: 830, width: 595.28, height: 11.89, color: rgb(0, 0, 1) }) })

const first = (list) => list.map((t) => t.split(/\s{2,}| (?=Line|More)/)[0])
const button = (page, name) => page.getByRole('button', { name, exact: true })
const put = async (page, ...files) => { await page.locator('.tl-page input[type=file]').first().setInputFiles(files) }
const result = async (page, help) => { await page.locator('.tl-results .tl-result-line').first().waitFor(); await page.waitForFunction(() => !document.querySelector('.tl-panel[aria-busy=true]')); return help.save(page.locator('.tl-results .tl-result-line').first().getByRole('button', { name: 'Download' })) }

// One list of pictures and fonts for three pages; words that can't be seen: spoken for a picture, in a note, in a layer that is switched off
const SHARED = await made('shared.pdf', async (doc, font) => {
  const c = doc.context, picture = (n, tint) => c.register(c.flateStream(Uint8Array.from({ length: n * n * 3 }, (_, i) => (i * tint) % 251), { Type: 'XObject', Subtype: 'Image', BitsPerComponent: 8, Width: n, Height: n, ColorSpace: 'DeviceRGB' }))
  const layer = c.register(c.obj({ Type: 'OCG', Name: PDFString.of('SECRET layer') })), res = c.register(c.obj({ Font: { F1: font.ref }, XObject: { Open: picture(20, 3), Shut: picture(31, 7) }, Properties: { L1: layer } }))
  const page = (code) => { const p = doc.addPage(A4); p.node.set(PDFName.of('Resources'), res); p.node.set(PDFName.of('Contents'), c.register(c.stream(code))); return p }
  const a = page('BT /F1 20 Tf 60 700 Td (Open words) Tj ET /Figure <</Alt (SECRET face \\(x\\)) /MCID 1>> BDC q 100 0 0 100 60 500 cm /Open Do Q EMC')
  a.node.addAnnot(c.register(c.obj({ Type: 'Annot', Subtype: 'Text', Rect: [300, 700, 320, 720], Contents: PDFString.of('SECRET note') })))
  page('BT /F1 20 Tf 60 700 Td (SECRET person) Tj ET q 200 0 0 200 60 400 cm /Shut Do Q'); page('BT /F1 20 Tf 60 700 Td (Third) Tj ET /OC /L1 BDC BT /F1 20 Tf 60 600 Td (SECRET below) Tj ET EMC')
  doc.catalog.set(PDFName.of('OCProperties'), c.obj({ OCGs: [layer], D: { OFF: [layer], Order: [layer] } }))
})

// The word QUIMBY in every place it can hide. Page 1 shows it, page 2 only shares things with it: a font that got its letters in the
// order they came, a photo with a remark, notes, spoken words, remarks in the drawing; and there is an old version at the end of the file
const HIDDEN = 'QUIMBY', own = (name) => new Uint8Array(readFileSync(new URL(`../../node_modules/pdfjs-dist/standard_fonts/${name}.ttf`, import.meta.url)))
const EVIL = await made('letter to quimby.pdf', async (doc, font) => {
  const c = doc.context, s = PDFString.of(HIDDEN), xmp = () => c.register(c.stream(`<x>${HIDDEN}</x>`, { Type: 'Metadata', Subtype: 'XML' })); doc.registerFontkit(fontFile)
  const letters = await doc.embedFont(own('LiberationSans-Regular'), { subset: true }), [a, b] = [doc.addPage(A4), doc.addPage(A4)]
  a.drawText(HIDDEN, { x: 60, y: 760, size: 40, font: letters }); a.drawText(`Client: ${HIDDEN}, 12 Mill Lane`, { x: 60, y: 700, size: 14, font }); b.drawText('Second page, open.', { x: 60, y: 760, size: 14, font: letters })
  doc.setTitle(HIDDEN); doc.catalog.set(PDFName.of('Metadata'), xmp()); b.node.set(PDFName.of('Metadata'), xmp()); b.node.set(PDFName.of('PieceInfo'), c.obj({ App: { Private: s } })); b.node.set(PDFName.of('Mine'), s)
  await doc.attach(new TextEncoder().encode(HIDDEN), `${HIDDEN}.txt`); doc.addJavaScript('hello', `app.alert("${HIDDEN}")`); doc.catalog.set(PDFName.of('PageLabels'), c.obj({ Nums: [0, { P: s, S: 'D' }] }))
  const look = c.register(c.stream(`0.9 g 0 0 30 30 re f % ${HIDDEN}`, { Type: 'XObject', Subtype: 'Form', BBox: [0, 0, 30, 30], Resources: {}, Metadata: xmp() })); for (const kind of ['Text', 'Stamp', 'FileAttachment']) b.node.addAnnot(c.register(c.obj({ Type: 'Annot', Subtype: kind, Rect: [300, 600, 330, 630], Contents: s, T: s, AP: { N: look } })))
  const box = doc.getForm().createTextField(`client.${HIDDEN}`); box.setText('open'); box.addToPage(b, { x: 60, y: 500, width: 160, height: 24 }); box.acroField.dict.set(PDFName.of('TU'), s)
  b.node.normalize(); b.node.addContentStream(c.register(c.stream(`% ${HIDDEN}\n/Span <</ActualText (${HIDDEN}) /Who (${HIDDEN}) /Deep <</More (${HIDDEN})>> >> BDC 0 0 1 rg 60 440 40 20 re f EMC /${HIDDEN} MP\n`)))
  // the smallest JPEG there is (one grey dot), with the word in front of it, inside and after its end
  const jpg = Buffer.from('/9j/2wBDAAEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQH/wAALCAABAAEBAREA/8QAFAABAAAAAAAAAAAAAAAAAAAACf/EABQQAQAAAAAAAAAAAAAAAAAAAAD/2gAIAQEAAD8AVN//2Q==', 'base64'), part = (m, t) => Buffer.concat([Buffer.from([0xff, m, 0, t.length + 2]), Buffer.from(t, 'latin1')])
  b.node.newXObject('Photo', c.register(c.stream(new Uint8Array(Buffer.concat([jpg.subarray(0, 2), part(0xe1, `Exif\0\0${HIDDEN}`), part(0xfe, HIDDEN), jpg.subarray(2), Buffer.from(HIDDEN)])), { Type: 'XObject', Subtype: 'Image', Width: 1, Height: 1, BitsPerComponent: 8, ColorSpace: 'DeviceGray', Filter: ['DCTDecode'] }))); const [photo] = [...b.node.Resources().lookup(PDFName.of('XObject')).keys()].slice(-1)
  b.node.addContentStream(c.register(c.stream(`q 50 0 0 50 400 300 cm ${photo} Do Q`)))
})
{ // an update at the end of the file, with an object that nothing uses
  const old = EVIL.buffer, at = old.length + 1, size = 900
  EVIL.buffer = Buffer.concat([old, Buffer.from(`\n${size} 0 obj\n<</Old (${HIDDEN})>>\nendobj\nxref\n${size} 1\n${String(at).padStart(10, '0')} 00000 n \ntrailer\n<</Size ${size + 1}/Root ${/\/Root (\d+ \d+ R)/.exec(old.toString('latin1'))?.[1] ?? '1 0 R'}/Prev ${Number(/startxref\s+(\d+)\s+%%EOF\s*$/.exec(old.toString('latin1'))[1])}>>\nstartxref\n${at + size.toString().length + 7 + `<</Old (${HIDDEN})>>\nendobj\n`.length}\n%%EOF\n% ${HIDDEN}\n`)])
}
// Red words: whatever of them sticks out of a black box can be seen. One is parted at the end of a line
const REDS = await made('reds.pdf', async (doc) => {
  doc.registerFontkit(fontFile); const slanted = await doc.embedFont(own('LiberationSans-Italic'), { subset: true }), bold = await doc.embedFont(own('LiberationSans-Bold'), { subset: true }), color = rgb(1, 0, 0), p = doc.addPage(A4)
  p.drawText('fj\u017b\u00c5gf', { x: 60, y: 700, size: 60, font: slanted, color }); p.drawText('\u017b\u00c5gfj', { x: 60, y: 560, size: 60, font: bold, color }); p.drawText('Some words and Quim-', { x: 60, y: 400, size: 20, font: bold }); p.drawText('by at the end.', { x: 60, y: 375, size: 20, font: bold })
  doc.addPage(A4).drawText('Quimby again, and Quimbyton', { x: 60, y: 700, size: 20, font: bold })
})

// "Harbour plan, open words", locked with AES-256 in its first form (revision 5), the password is "h\u00e4fen \u00df"
const OLD_LOCK = 'JVBERi0xLjcKJeLjz9MKMSAwIG9iago8PC9UeXBlL0NhdGFsb2cvUGFnZXMgMiAwIFI+PgplbmRvYmoKMiAwIG9iago8PC9UeXBlL1BhZ2VzL0tpZHNbMyAwIFJdL0NvdW50IDE+PgplbmRvYmoKMyAwIG9iago8PC9UeXBlL1BhZ2UvUGFyZW50IDIgMCBSL01lZGlhQm94WzAgMCA1OTUgODQyXS9Db250ZW50cyA0IDAgUi9SZXNvdXJjZXM8PC9Gb250PDwvRiA1IDAgUj4+Pj4+PgplbmRvYmoKNCAwIG9iago8PC9MZW5ndGggODA+PgpzdHJlYW0KugoEHbhP8AxFMB8MuOACzFywJR413cblxNmIOf+nJskp5dgdbIos2rlBw+OZ4Vy6SlCep22M4wcGX1atrsO3EkQuFCrHK+Mgqt0LWMXi+V8KZW5kc3RyZWFtCmVuZG9iago1IDAgb2JqCjw8L1R5cGUvRm9udC9TdWJ0eXBlL1R5cGUxL0Jhc2VGb250L0hlbHZldGljYT4+CmVuZG9iago2IDAgb2JqCjw8L1RpdGxlIDw2NDEzMmIwY2JhNGFjZjQ5NGUwYmE4YTU0YTA2ODk5OTg3OTQwODA5ZTM5ZWI0YTg0YmIwMGE4MjJiZDZjYzdkPj4+CmVuZG9iago3IDAgb2JqCjw8L0ZpbHRlci9TdGFuZGFyZC9WIDUvUiA1L0xlbmd0aCAyNTYvUCAtMzkwNC9VIDw4ODRiYmI0ODhkMWI4NzYyZGZjYWViYTAzNzFiNTY0MWJjMzFjMTZjZGIxNDFmYmQ0MzU0MTZjMWM0MWM5MjdlZjU3OGE0OGM5ZWUzYWNlNjJkOGVmOTExZGQ0YTJjMTY+L08gPGJiZTI5Nzk2M2JhNTgxYWJkMDgwMjk5OWExZmJmMjkwNzUxOTAyODY3NzI3MDkyZjViY2FmMzg1ZWExMGYxMzBhNDI5N2FiYWI1OGM4ZTU4MGIyMjBhNTRiMzNjMDI1ZD4vVUUgPDZmM2MxMGI1YWFiZGM2MmM4OTE5YjllYWEyYmM0OTJhZWJlZDFiNGUyYjFlOTFhNTIwYTBhYzc1ZWUwZTI2MDY+L09FIDw2YjdlMjQ4NTZiMTVmNTI4NDllYWJiZDVmMzQyNGU3NGEzNTc3YzdmNWIxYmE4OWM4NWVmYTA1YTllNmFiODgwPi9QZXJtcyA8MGU3ZTZiMGExMzAwNTZhOTJkMGY1YjY3MDE1NzRmNzA+L0NGPDwvU3RkQ0Y8PC9BdXRoRXZlbnQvRG9jT3Blbi9DRk0vQUVTVjMvTGVuZ3RoIDMyPj4+Pi9TdG1GL1N0ZENGL1N0ckYvU3RkQ0Y+PgplbmRvYmoKeHJlZgowIDgKMDAwMDAwMDAwMCA2NTUzNSBmIAowMDAwMDAwMDE1IDAwMDAwIG4gCjAwMDAwMDAwNjAgMDAwMDAgbiAKMDAwMDAwMDExMSAwMDAwMCBuIAowMDAwMDAwMjIyIDAwMDAwIG4gCjAwMDAwMDAzNTAgMDAwMDAgbiAKMDAwMDAwMDQxMyAwMDAwMCBuIAowMDAwMDAwNTA2IDAwMDAwIG4gCnRyYWlsZXIKPDwvU2l6ZSA4L1Jvb3QgMSAwIFIvSW5mbyA2IDAgUi9FbmNyeXB0IDcgMCBSL0lEWzw5ZjdlZWEyZTU5MjdiZDI4NTM3ZmI3NzAzNWJjYTQ2Nz48OWY3ZWVhMmU1OTI3YmQyODUzN2ZiNzcwMzViY2E0Njc+XT4+CnN0YXJ0eHJlZgoxMDI5CiUlRU9GCg=='
// Eight pages with one font of their own; a photo in one colour; a table between two lines, one cell goes on below, one is empty
const EIGHT = await made('eight.pdf', async (doc) => { doc.registerFontkit(fontFile); const f = await doc.embedFont(own('LiberationSans-Regular'), { subset: true }); for (let i = 1; i <= 8; i++) doc.addPage(A4).drawText(`Page ${i}: the quick brown fox jumps over the lazy dog, 0123456789`, { x: 60, y: 700, size: 12, font: f }) })
const PHOTO_RED = await made('red.pdf', async (doc, font) => { const c = doc.context, p = doc.addPage(A4); p.drawText('One photo', { x: 60, y: 780, size: 18, font }); p.node.normalize(); p.node.setXObject(PDFName.of('A'), c.register(c.flateStream(Uint8Array.from({ length: 80 * 60 * 3 }, (_, i) => [200, 60, 20][i % 3]), { Type: 'XObject', Subtype: 'Image', BitsPerComponent: 8, Width: 80, Height: 60, ColorSpace: 'DeviceRGB' }))); p.node.addContentStream(c.register(c.stream('q 300 0 0 225 60 400 cm /A Do Q'))) })
const TABLE = await made('table.pdf', async (doc, font, bold) => {
  const p = doc.addPage(A4), t = (s, x, y, f = font) => p.drawText(s, { x, y, size: 11, font: f }), end = (s, x, y, f = font) => t(s, x - f.widthOfTextAtSize(s, 11), y, f)
  t('Before the table.', 60, 740); t('Thing', 60, 700, bold); end('Pieces', 330, 700, bold); end('Price', 460, 700, bold); t('Rope, twenty metres', 60, 680); end('3', 330, 680); end('24.50', 460, 680); t('and a bit', 60, 667); t('Lamp', 60, 647); end('9.00', 460, 647); t('Anchor', 60, 627); end('12', 330, 627); end('1,180.00', 460, 627); t('After the table.', 60, 580)
})

// Words in a Chinese font and in Symbol that are not in the file, a fax picture (JBIG2, left half black) and a JPEG 2000 (all middle grey):
// each needs a helper file of pdf.js, and the built version has to have them all
const u16 = (n) => [n >> 8, n & 255], u32 = (n) => [n >>> 24, (n >> 16) & 255, ...u16(n & 65535)]
const ODD = await made('odd.pdf', async (doc) => {
  const c = doc.context, page = doc.addPage([400, 400]), put = (o) => c.register(c.obj(o)), picture = (bytes, size, more) => c.register(c.stream(Uint8Array.from(bytes), { Type: 'XObject', Subtype: 'Image', Width: size, Height: size, ColorSpace: 'DeviceGray', ...more }))
  const looks = put({ Type: 'FontDescriptor', FontName: 'STSong-Light', Flags: 6, FontBBox: [-25, -254, 1000, 880], ItalicAngle: 0, Ascent: 880, Descent: -120, CapHeight: 880, StemV: 93 })
  const song = put({ Type: 'Font', Subtype: 'CIDFontType0', BaseFont: 'STSong-Light', CIDSystemInfo: { Registry: PDFString.of('Adobe'), Ordering: PDFString.of('GB1'), Supplement: 2 }, DW: 1000, FontDescriptor: looks })
  const bits = `001${'00110101'}${'000001101010'}1${'111'.repeat(63)}${'000000000001'.repeat(2)}`, fax = bits.match(/.{1,8}/g).map((b) => parseInt(b.padEnd(8, '0'), 2)), area = [...u32(64), ...u32(64), ...u32(0), ...u32(0)]
  const part = (n, type, data) => [...u32(n), type, 0, 1, ...u32(data.length), ...data], jbig = [...part(0, 48, [...area, 0, 0, 0]), ...part(1, 38, [...area, 0, 1, ...fax])]
  const j2k = [0xff, 0x4f, 0xff, 0x51, ...u16(41), 0, 0, ...[32, 32, 0, 0, 32, 32, 0, 0].flatMap(u32), 0, 1, 7, 1, 1, 0xff, 0x52, 0, 12, 0, 0, 0, 1, 0, 0, 4, 4, 0, 1, 0xff, 0x5c, 0, 4, 0x40, 0x40, 0xff, 0x90, 0, 10, 0, 0, ...u32(15), 0, 1, 0xff, 0x93, 0, 0xff, 0xd9]
  page.node.set(PDFName.of('Resources'), c.obj({
    Font: { Z: put({ Type: 'Font', Subtype: 'Type0', BaseFont: 'STSong-Light', Encoding: 'GBK-EUC-H', DescendantFonts: [song] }), S: put({ Type: 'Font', Subtype: 'Type1', BaseFont: 'Symbol' }) },
    XObject: { P: picture(jbig, 64, { BitsPerComponent: 1, Filter: 'JBIG2Decode' }), G: picture(j2k, 32, { BitsPerComponent: 8, Filter: 'JPXDecode' }) },
  }))
  page.node.set(PDFName.of('Contents'), c.register(c.stream('BT /Z 40 Tf 40 320 Td <D6D0CEC4> Tj ET BT /S 40 Tf 220 320 Td (abc) Tj ET q 200 0 0 200 40 60 cm /P Do Q q 100 0 0 100 270 60 cm /G Do Q')))
})

const sheet = (page, n) => page.locator('.pf-sheet').nth(n - 1)
/** The result once the table has n pages (and one of them this name). */
const organized = async (page, help, n, name) => { if (name) await page.getByRole('button', { name }).first().waitFor(); await page.locator('.tl-results', { hasText: `${n} pages` }).waitFor(); await page.waitForTimeout(500); return result(page, help) }
/** Pressing on the page of a board, at a share of its width and height. */
const spot = async (page, x, y) => { const l = page.locator('.pf-layer'); await l.waitFor(); await page.waitForFunction(() => 'ready' in (document.querySelector('.pf-paper canvas')?.dataset ?? {})); await l.scrollIntoViewIfNeeded(); let r = await l.boundingBox(); const h = page.viewportSize().height; if (r.y + y * r.height > h - 20 || r.y + y * r.height < 90) { await page.evaluate((d) => scrollBy(0, d), r.y + y * r.height - h / 2); await page.waitForTimeout(150); r = await l.boundingBox() } return [r.x + x * r.width, r.y + y * r.height] }
const tapAt = async (page, x, y, finger) => { const p = await spot(page, x, y); if (finger) await page.touchscreen.tap(...p); else await page.mouse.click(...p); await page.waitForTimeout(120) }
const dragAt = async (page, from, to) => { await spot(page, ...to); const a = await spot(page, ...from), r = await page.locator('.pf-layer').boundingBox(), b = [r.x + to[0] * r.width, r.y + to[1] * r.height]; await page.mouse.move(...a); await page.mouse.down(); await page.mouse.move((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, { steps: 4 }); await page.mouse.move(...b, { steps: 4 }); await page.mouse.up(); await page.waitForTimeout(150) }
/** Where a thing lies on the board: left, top, right, bottom as shares of the page. */
const share = async (page, thing) => { const [t, l] = [await thing.boundingBox(), await page.locator('.pf-layer').boundingBox()]; return [(t.x - l.x) / l.width, (t.y - l.y) / l.height, (t.x + t.width - l.x) / l.width, (t.y + t.height - l.y) / l.height] }
/** Where something dark is in a page of the result, within an area; the same shares. */
const inkOf = async (page, n, area) => { await seen(page, n, 0.5, 0.5); await page.waitForTimeout(400); return page.locator('.tl-results .tl-pdf-page canvas').nth(n).evaluate((c, [l, t, r, b]) => { const w = c.width, h = c.height, d = c.getContext('2d').getImageData(0, 0, w, h).data; let x0 = 9, y0 = 9, x1 = -1, y1 = -1; for (let y = Math.floor(t * h); y < b * h; y++) for (let x = Math.floor(l * w); x < r * w; x++) if (d[(y * w + x) * 4] + d[(y * w + x) * 4 + 1] < 330) { x0 = Math.min(x0, x / w); x1 = Math.max(x1, (x + 1) / w); y0 = Math.min(y0, y / h); y1 = Math.max(y1, (y + 1) / h) } return [x0, y0, x1, y1] }, area) }
const scribble = async (page) => { const c = page.locator('.pf-pad canvas'), r = await c.boundingBox(); await page.mouse.move(r.x + r.width * 0.2, r.y + r.height * 0.5); await page.mouse.down(); for (let i = 0; i <= 40; i++) await page.mouse.move(r.x + r.width * (0.2 + i / 70), r.y + r.height * (0.5 + 0.3 * Math.sin(i / 3))); await page.mouse.up() }
const opened = async (bytes) => (await import('pdfjs-dist/legacy/build/pdf.mjs')).getDocument({ data: new Uint8Array(bytes), verbosity: 0 }).promise
const notes = async (bytes, kind) => { const d = await opened(bytes), out = []; for (let i = 1; i <= d.numPages; i++) out.push(...(await (await d.getPage(i)).getAnnotations()).filter((a) => a.subtype === kind)); return out }
const outline = async (bytes) => { const d = await opened(bytes), list = async (l) => Promise.all((l ?? []).map(async (o) => [o.title, (await d.getPageIndex((typeof o.dest === 'string' ? await d.getDestination(o.dest) : o.dest)[0])) + 1, await list(o.items)])); return list(await d.getOutline()) }
/** What the fields of a file show, as fixed words on the page. */
const fieldLook = async (bytes) => { const d = await PDFDocument.load(bytes); d.getForm().flatten(); return places(await d.save()) }

export default {
  "merge-pdf": [
    { files: ["three.pdf", "one.pdf"], check: async ([r], { pdf, words, assert }) => { assert.equal((await pdf(r.bytes)).getPageCount(), 4); assert.deepEqual(await words(r.bytes), ["Page 1", "Page 2", "Page 3", "Page 1"]); } },
    // three pages and then an empty one, so that the next file starts on a new sheet; the form still works
    { files: ["three.pdf", FORM], with: { front: true }, check: async ([r], { pdf, words, assert }) => { const d = await pdf(r.bytes), w = await words(r.bytes); assert.equal(w.length, 7); assert.equal(w[3], ""); assert.match(w[4], /^Application/); assert.equal(d.getForm().getTextField("second").getText(), "kept"); } },
    { files: ["one.pdf", "locked.pdf"], error: /locked/ },
    { files: ["one.pdf", "broken.pdf"], error: /not a PDF/ },
  ],
  "split-pdf": [
    { files: ["three.pdf"], check: async (out, { words, assert }) => { assert.equal(out.length, 3); assert.deepEqual(await words(out[2].bytes), ["Page 3"]); } },
    { files: [BOOK], with: { how: "chapters" }, check: async (out, { words, assert }) => { assert.deepEqual(out.map((o) => o.name), ["01-Beginnings.pdf", "02-The middle part.pdf", "03-Endings.pdf"]); assert.match((await words(out[1].bytes))[0], /^The middle part/); } },
    { files: [BOOK], with: { how: "every", every: 4 }, check: async (out, { pdf, assert }) => assert.deepEqual(await Promise.all(out.map(async (o) => (await pdf(o.bytes)).getPageCount())), [4, 2]) },
    { files: [BOOK], with: { how: "ranges", pages: "1-2, 6" }, check: async (out, { words, assert }) => { assert.equal(out.length, 2); assert.deepEqual(await words(out[1].bytes), ["More of chapter 3."]); } },
    { files: [BOOK], with: { how: "size", mb: 1 }, check: async (out, { pdf, assert }) => { assert.equal(out.length, 1); assert.equal((await pdf(out[0].bytes)).getPageCount(), 6); } },
    { files: ["one.pdf"], error: /only one page/ },
    { files: ["three.pdf"], with: { how: "chapters" }, error: /no bookmarks/ },
    { files: ["three.pdf"], with: { how: "ranges", pages: "2-9" }, error: /3 pages/ },
    { do: async (page, help) => { await put(page, BOOK); await page.getByRole('button', { name: /^Page 4/ }).click(); await button(page, 'Split').click(); await result(page, help); help.assert.equal(await page.locator('.tl-results .tl-result-line').count(), 2) } },
  ],
  "extract-pdf-pages": [
    { files: [BOOK], with: { pages: "5, 1" }, check: async ([r], { words, assert }) => assert.deepEqual(first(await words(r.bytes)), ["Endings", "Beginnings"]) },
    { files: ["three.pdf"], with: { pages: "2-", each: true }, check: async (out, { words, assert }) => { assert.equal(out.length, 2); assert.deepEqual(await words(out[0].bytes), ["Page 2"]); } },
    { files: ["three.pdf"], error: /Tap the pages/ },
    { phone: true, do: async (page, help) => { await put(page, BOOK); await page.getByRole('button', { name: 'Page 2', exact: true }).tap(); await page.getByRole('button', { name: 'Page 3', exact: true }).tap(); help.assert.equal(await page.getByLabel('Pages', { exact: true }).inputValue(), '2-3'); await button(page, 'Take them out').tap(); help.assert.equal((await help.words((await result(page, help)).bytes)).length, 2) } },
  ],
  "delete-pdf-pages": [
    { files: ["three.pdf"], with: { pages: "2" }, check: async ([r], { words, assert }) => assert.deepEqual(await words(r.bytes), ["Page 1", "Page 3"]) },
    // the text of the deleted page may not be anywhere in the file, also not in a stream nobody uses
    { files: [BOOK], with: { pages: "3-4" }, check: async ([r], { pdf, assert }) => { const all = await everything(await pdf(r.bytes)); assert.match(all, /chapter 1/); assert.doesNotMatch(all, /chapter 2|middle/); } },
    { files: ["three.pdf"], with: { pages: "1-3" }, error: /at least one/ },
  ],
  "rotate-pdf": [
    { files: ["three.pdf"], with: { which: "odd" }, check: async ([r], { pdf, assert }) => assert.deepEqual((await pdf(r.bytes)).getPages().map((p) => p.getRotation().angle), [90, 0, 90]) },
    { files: [TURNED], with: { turn: "270" }, check: async ([r], { pdf, assert }) => assert.equal((await pdf(r.bytes)).getPage(0).getRotation().angle, 0) },
    { files: ["three.pdf"], with: { which: "some", pages: "2", turn: "180" }, check: async ([r], { pdf, assert }) => assert.deepEqual((await pdf(r.bytes)).getPages().map((p) => p.getRotation().angle), [0, 180, 0]) },
    { files: ["one.pdf"], with: { which: "even" }, error: /only one page/ },
  ],
  "reverse-pdf": [
    { files: ["three.pdf"], check: async ([r], { words, assert }) => assert.deepEqual(await words(r.bytes), ["Page 3", "Page 2", "Page 1"]) },
    { files: ["one.pdf"], error: /both ends/ },
  ],
  "interleave-pdf": [
    { files: [FRONTS, BACKS], check: async ([r], { words, assert }) => assert.deepEqual(await words(r.bytes), ["1", "2", "3", "4", "5", "6"]) },
    { files: [FRONTS, BACKS], with: { back: false }, check: async ([r], { words, assert }) => assert.deepEqual(await words(r.bytes), ["1", "6", "3", "4", "5", "2"]) },
    { files: [FRONTS, "one.pdf"], error: /3 pages and the second has 1 page/ },
  ],
  "remove-empty-pages": [
    { files: [GAPS], check: async ([r], { words, assert }) => { assert.deepEqual(await words(r.bytes), ["Has text", "Also"]); assert.match(r.note, /2, 3/); } },
    { files: [GAPS], with: { how: "fully" }, check: async ([r], { words, assert }) => assert.equal((await words(r.bytes)).length, 3) },
    { files: ["three.pdf"], check: async (out, { assert }) => { assert.equal(out.length, 0); assert.match(out.text, /None/); } },
    { files: ["locked.pdf"], error: /locked/ },
  ],
  "count-pdf-pages": [
    { files: ["three.pdf", "one.pdf"], check: async (out, { assert }) => { assert.match(out.text, /\b4\b/); assert.match(out.text, /Letter/); assert.match(out.text, /3 sheets/); } },
    { files: ["broken.pdf"], error: /not a PDF/ },
  ],
  "page-numbers": [
    { files: ["three.pdf"], with: { look: "pageof" }, check: async ([r], { assert }) => { const t = await at(r, /of 3$/); assert.deepEqual(t.map((x) => x.str), ["Page 1 of 3", "Page 2 of 3", "Page 3 of 3"]); t.forEach((x) => near(x.x + x.w / 2, x.W / 2)); } },
    // the cover stays free, the second page is number 1, at the bottom right 10 mm from both edges
    { files: ["three.pdf"], with: { first: 2, start: 1, place: "br", look: "dash" }, check: async ([r], { assert }) => { const t = await at(r, /^- \d -$/); assert.deepEqual(t.map((x) => [x.page, x.str]), [[2, "- 1 -"], [3, "- 2 -"]]); near(t[1].x + t[1].w, t[1].W - 28.35); near(t[1].y, 28.35); } },
    // a page that is turned and cut in the file gets its number where the reader sees the bottom
    { files: [TURNED], with: { place: "bl" }, check: async ([r]) => { const [t] = await at(r, "1"); near(t.x, 28.35); near(t.y, 28.35); } },
    { files: [BOOK], with: { look: "roman", start: 3 }, check: async ([r], { assert }) => assert.deepEqual((await at(r, /^[ivx]+$/)).map((x) => x.str), ["iii", "iv", "v", "vi", "vii", "viii"]) },
    { files: ["one.pdf"], with: { look: "own", own: "\u0421\u0442\u0440. {n} \u0141" }, check: async ([r]) => at(r, "\u0421\u0442\u0440. 1 \u0141") },
    { files: ["one.pdf"], with: { first: 4 }, error: /only 1 page/ },
    { files: ["one.pdf"], with: { first: "x" }, error: /whole number/ },
  ],
  "bates-numbers": [
    { files: ["three.pdf", "one.pdf"], with: { before: "AB-", start: 9, digits: 4 }, check: async (out, { assert }) => { assert.deepEqual((await at(out[0], /^AB-/)).map((x) => x.str), ["AB-0009", "AB-0010", "AB-0011"]); assert.equal((await at(out[1], /^AB-/))[0].str, "AB-0012"); assert.match(out[1].note, /AB-0012 to AB-0012/); } },
    { files: ["one.pdf"], with: { start: "1.5" }, error: /whole number/ },
  ],
  "header-footer-pdf": [
    { files: ["three.pdf"], with: { tl: "{title}", tr: "right", bc: "{page} / {pages}" }, check: async ([r]) => { near((await at(r, "A test"))[0].x, 28.35); const [x] = await at(r, "right"); near(x.x + x.w, x.W - 28.35); await at(r, "3 / 3"); } },
    { files: ["one.pdf"], with: { tl: "", tr: "", bc: "" }, error: /at least one/ },
    // too long for the page: the letters get smaller, and it says so
    { files: ["one.pdf"], with: { tl: "", tr: "right", tc: "A line that is longer than the page is wide. ".repeat(4), bc: "" }, check: async ([r], { assert }) => { const [t] = await at(r, /^A line/), [z] = await at(r, "right"); assert.ok(t.x > 28 && t.x + t.w < z.x, `${t.x} to ${t.x + t.w}, then ${z.x}`); assert.match(r.note, /letters are \d(\.\d)? pt instead of 9/); } },
  ],
  "watermark-pdf": [
    { files: ["three.pdf"], with: { text: "SECRET", angle: 0, size: 100, opacity: 100, color: "#00aa00" }, check: async ([r], { page }) => { const t = await at(r, "SECRET"); if (t.length !== 3) throw new Error("not on every page"); near(t[0].x + t[0].w / 2, t[0].W / 2, 2); near(t[0].w, t[0].W * 0.94, 2); } },
    // the logo is see-through around an orange square: in the middle orange over white at half strength, beside it nothing
    { files: ["one.pdf", "logo.png"], with: { angle: 0, size: 100, opacity: 50 }, check: async ([r], { page }) => { alike(await seen(page, 0, 0.5, 0.5), [255, 196, 128]); alike(await seen(page, 0, 0.12, 0.5), [255, 255, 255]); } },
    { files: ["one.pdf"], with: { how: "tiles", size: 20 }, check: async ([r], { assert }) => assert.ok((await at(r, "CONFIDENTIAL")).length > 10) },
    { files: ["one.pdf"], with: { text: " " }, error: /Write the words/ },
    { files: ["logo.png"], error: /Add the PDF/ },
  ],
  "stamp-pdf": [
    { files: ["three.pdf"], with: { angle: 0 }, check: async ([r], { assert }) => { const t = await at(r, "PAID"); assert.equal(t.length, 1); assert.equal(t[0].page, 1); assert.ok(t[0].x > t[0].W / 2 && t[0].y > t[0].H * 0.8); await at(r, new RegExp(`${new Date().getFullYear()}$`)); } },
    { files: ["one.pdf"], with: { pages: "3" }, error: /1 page/ },
    // a long line below stays on the page
    { files: ["one.pdf"], with: { angle: 0, line: "received at the office of the harbour master ".repeat(4) }, check: async ([r], { assert }) => { const [t] = await at(r, /^received/); assert.ok(t.x > 0 && t.x + t.w < t.W, `${t.x} to ${t.x + t.w} of ${t.W}`); assert.match(r.note, /so that the words fit/); } },
  ],
  "letterhead-pdf": [
    { files: ["three.pdf", LETTERHEAD], check: async ([r], { page, assert }) => { assert.equal((await at(r, "ACME LTD")).length, 3); await at(r, "Page 1"); alike(await seen(page, 0, 0.5, 0.006), [0, 0, 255]); } },
    { files: ["three.pdf", LETTERHEAD], with: { after: "first" }, check: async ([r], { assert }) => assert.equal((await at(r, "ACME LTD")).length, 1) },
    { files: ["three.pdf", LETTERHEAD, "one.pdf"], error: /Two files/ },
  ],
  "pages-per-sheet": [
    // a font that all pages share is in the new file once, not once for each page
    { files: [EIGHT], with: { per: "4" }, check: async ([r], { assert }) => assert.ok(r.bytes.length < 1.5 * EIGHT.buffer.length, `${r.bytes.length} bytes from ${EIGHT.buffer.length}`) },
    { files: [BOOK], with: { per: "4", gap: 0 }, check: async ([r], { assert }) => { const t = await at(r, /^(Beginnings|The middle part|Endings)$/); assert.deepEqual(t.map((x) => x.page), [1, 1, 2]); near(t[0].size, 13); near(t[0].y, 421 + 370, 2); near(t[1].y, 370, 2); near(t[1].x, 30, 1); } },
    { files: ["three.pdf"], with: { per: "2" }, check: async ([r], help) => { const s = await sizes(help, r); help.assert.equal(s.length, 2); help.assert.ok(s[0][0] > s[0][1]); } },
    { files: ["locked.pdf"], error: /locked/ },
  ],
  "booklet-pdf": [
    // six pages on two sheets: 8 | 1, 2 | 7, 6 | 3, 4 | 5 and the places of 7 and 8 stay empty
    { files: [BOOK], check: async ([r], { assert }) => { const t = (await at(r, /^(Beginnings|The middle part|Endings|More of chapter \d\.)$/)).map((x) => [x.page, x.x < x.W / 2 ? "left" : "right", x.str.replace("More of chapter ", "")]); assert.deepEqual(t, [[1, "right", "Beginnings"], [2, "left", "1."], [3, "left", "3."], [3, "right", "The middle part"], [4, "left", "2."], [4, "right", "Endings"]]); } },
    { files: ["one.pdf"], error: /at least 3/ },
  ],
  "poster-pdf": [
    // the picture of it has as many sheets as the file
    { files: ["one.pdf"], with: { across: 3 }, check: async ([r], help) => { const n = (await sizes(help, r)).length; help.assert.equal(await help.page.locator(".pf-poster i").count(), n); help.assert.ok(n > 3); } },
    // the orange box is at the lower left of the page, so it is on the sheet of the last row, first column
    { files: ["one.pdf"], with: { lap: 0, marks: false }, check: async ([r], help) => { const s = await sizes(help, r); help.assert.equal(s.length, 4); alike(await seen(help.page, 2, 0.4, 0.8), [255, 102, 0]); alike(await seen(help.page, 0, 0.5, 0.8), [255, 255, 255]); help.assert.match(r.note, /40 × 56 cm/); } },
    { files: ["one.pdf"], with: { page: 2 }, error: /no page/ },
  ],
  "resize-pdf": [
    { files: ["three.pdf"], with: { paper: "a5" }, check: async ([r], help) => { const s = await sizes(help, r); near(s[0][0], 419.53, 0.1); near(s[2][0], 595.28, 0.1); const [t] = await at(r, "Page 1"); near(t.size, 32 * 419.53 / 595, 0.3); near(t.x, 60 * 419.53 / 595, 0.6); } },
    { files: [TURNED], with: { paper: "own", w: 300 / 2.8346, h: 360 / 2.8346, how: "keep" }, check: async ([r], help) => { const s = await sizes(help, r); near(s[0][0], 300, 0.1); near(s[0][1], 360, 0.1); const [t] = await at(r, "Sideways"), [was] = await at({ bytes: TURNED.buffer }, "Sideways"); near(t.x, was.x, 0.1); near(t.y, was.y - 20, 0.1); } },
    // fields move with the page
    { files: [FORM], with: { paper: "a5" }, check: async ([r], { pdf }) => { const wide = async (b) => (await pdf(b)).getForm().getTextField("person.name").acroField.getWidgets()[0].getRectangle().width; near(await wide(r.bytes), await wide(FORM.buffer) * 419.53 / 595.28, 0.1); } },
    { files: ["one.pdf"], with: { paper: "own", w: "a" }, error: /between 10/ },
  ],
  "margins-pdf": [
    { files: ["one.pdf"], with: { mm: 10, how: "grow" }, check: async ([r], help) => { const [s] = await sizes(help, r); near(s[0], 595 + 56.7, 0.1); near((await at(r, "Page 1"))[0].x, 60 + 28.35, 0.2); } },
    { files: ["one.pdf"], with: { mm: 0, bind: 20 }, check: async ([r]) => { const [t] = await at(r, "Page 1"); near(t.size, 32 * (595 - 56.7) / 595, 0.2); near(t.x, 56.7 + 60 * (595 - 56.7) / 595, 0.4); } },
    { files: ["one.pdf"], with: { mm: 0 }, error: /how much white/ },
  ],
  "grey-pdf": [
    { files: ["one.pdf"], check: async ([r], { page }) => { await at(r, "Page 1"); const c = await seen(page, 0, 0.2, 0.89); if (Math.max(...c) - Math.min(...c) > 3) throw new Error(`still coloured: ${c}`); alike(c, [136, 136, 136], 14); alike(await seen(page, 0, 0.9, 0.5), [255, 255, 255], 2); } },
    { files: ["one.pdf"], with: { how: "pics" }, check: async ([r], { page, words, assert }) => { assert.deepEqual(await words(r.bytes), [""]); alike(await seen(page, 0, 0.2, 0.89), [136, 136, 136], 6); } },
    { files: ["broken.pdf"], error: /not a PDF/ },
  ],
  "dark-pdf": [
    { files: ["one.pdf"], with: { look: "dark" }, check: async ([r], { page }) => { await at(r, "Page 1"); alike(await seen(page, 0, 0.9, 0.5), [0, 0, 0], 3); alike(await seen(page, 0, 0.2, 0.89), [0, 153, 255], 4); } },
    { files: ["one.pdf"], with: { look: "sepia" }, check: async (out, { page }) => alike(await seen(page, 0, 0.9, 0.5), [246, 234, 210], 3) },
    // a photo keeps its colours on dark paper, or not
    { files: [PHOTO_RED], with: { look: "dark" }, check: async (out, { page }) => { alike(await seen(page, 0, 0.35, 0.4), [200, 60, 20], 4); alike(await seen(page, 0, 0.9, 0.9), [0, 0, 0], 3); } },
    { files: [PHOTO_RED], with: { look: "dark", pics: false }, check: async (out, { page }) => alike(await seen(page, 0, 0.35, 0.4), [55, 195, 235], 4) },
    { files: ["locked.pdf"], error: /locked/ },
  ],
  "pdf-to-text": [
    { files: [REPORT], check: async (out, { assert }) => { assert.match(out.text, /anybody can remember, and the first wall was built by people who sold salt and rope to those who came by\. It was repaired many times\.\n\nA second paragraph starts here\.\n\n\u2022 Salt\n\u2022 Rope/); assert.doesNotMatch(out.text, /Harbour report|Page 2 of 4/); assert.match(out.text, /Text of page 4/); } },
    { files: [REPORT], with: { how: "lines", edges: false, pages: "2" }, check: async (out, { assert }) => assert.match(out.text, /Harbour report 2027\nPage 2 of 4\nText of page 2, one line only\./) },
    { files: [REPORT], with: { how: "page", pages: "1" }, check: async (out, { assert }) => { const l = out.text.split("\n"), a = l.find((x) => /Tonnes/.test(x)), b = l.find((x) => /1,200/.test(x)); assert.equal(a.indexOf("Year"), b.indexOf("1899")); assert.ok(a.indexOf("Year") > 15); } },
    { files: [ODD], check: (out, { assert }) => assert.match(out.text, /\u4e2d\u6587\s*\u03b1\u03b2\u03c7/) },
    { files: [GAPS], with: { pages: "2" }, error: /no text/ },
  ],
  "pdf-to-markdown": [
    { files: [REPORT], check: async (out, { assert }) => { assert.match(out.text, /\n# The old harbour\n\n## How it began\n\nShips have/); assert.match(out.text, /\n- Salt\n- Rope\n\n1\. Come in/); assert.match(out.text, /\n1\. Come in\n2\. Tie up\n/); assert.match(out.text, /\n\| Tonnes \| Year \|\n\| ---: \| ---: \|\n\| 1,200 \| 1899 \|\n/); assert.match(out.text, /A word in \*\*bold\*\* and one \*slanted\.\*/); } },
    { files: ["locked.pdf"], error: /locked/ },
  ],
  "pdf-to-word": [
    { files: [REPORT], check: async ([r], { zip, assert }) => { const z = zip(r.bytes), x = Buffer.from(z["word/document.xml"]).toString(); assert.equal(r.name, "report.docx"); assert.match(x, /<w:pStyle w:val="Heading1"\/><\/w:pPr><w:r><w:t xml:space="preserve">The old harbour/); assert.match(x, /<w:b\/><\/w:rPr><w:t xml:space="preserve">bold/); assert.match(x, /numId w:val="1"\/><\/w:numPr><\/w:pPr><w:r><w:t xml:space="preserve">Salt/); assert.equal((x.match(/<w:p>/g)).length, (x.match(/<\/w:p>/g)).length); assert.ok(z["[Content_Types].xml"]); } },
    // a table with a wrapped cell and an empty one; numbers stand on the right; the picture of it says the same
    { files: [TABLE], check: async ([r], { zip, assert, page }) => {
      const x = Buffer.from(zip(r.bytes)["word/document.xml"]).toString(), rows = [...x.matchAll(/<w:tr>(.*?)<\/w:tr>/g)].map((m) => [...m[1].matchAll(/<w:tc>(.*?)<\/w:tc>/g)].map((c) => [...c[1].matchAll(/<w:t [^>]*>([^<]*)/g)].map((t) => t[1]).join("")));
      assert.deepEqual(rows, [["Thing", "Pieces", "Price"], ["Rope, twenty metres and a bit", "3", "24.50"], ["Lamp", "", "9.00"], ["Anchor", "12", "1,180.00"]]); assert.match(x, /<w:jc w:val="right"\/>/); assert.match(x, /Before the table\./); assert.match(x, /After the table\./);
      assert.match(await page.locator(".pf-doc").innerText(), /Anchor\s+12\s+1,180\.00/); assert.match(r.note, /1 table/);
    } },
    { files: [GAPS], with: { pages: "2" }, error: /no text/ },
  ],
  "pdf-word-count": [
    // "Page 1", "Page 2" and "Page 3" are six words
    { files: ["three.pdf"], with: { edges: false }, check: async (out, { assert }) => { assert.match(out.text, /Words\s+6\b/); assert.match(out.text, /less than a minute/); } },
    { files: [BOOK, "one.pdf"], /* 5 in the titles, 18 lines of 11, 3 of 4, and "Page 1" */ with: { edges: false }, check: async (out, { assert }) => assert.match(out.text, /Words in 2 files\s+217\b/) },
    { files: ["broken.pdf"], error: /not a PDF/ },
  ],
  "search-pdfs": [
    { files: [BOOK, REPORT, "one.pdf"], with: { q: "chapter 2" }, check: async (out, { assert }) => { assert.match(out.text, /7 times/); assert.match(out.text, /in 1 of 3 files/); } },
    // over the end of a line, and in both ways of writing
    { files: [REPORT], with: { q: "The FIRST wall" }, check: async (out, { assert }) => { assert.match(out.text, /1 time\b/); assert.match(out.text, /remember, and the first wall was built/); } },
    { files: [REPORT], with: { q: "and", whole: true, exact: true }, check: async (out, { assert }) => assert.match(out.text, /3 times/) },
    // every place is marked in the list and on its page
    { files: [BOOK], with: { q: "CHAPTER 2" }, check: async (out, { page, assert }) => {
      assert.equal(await page.locator(".pf-found-list mark").count(), 7); assert.equal(await page.locator(".pf-found-list mark").first().innerText(), "chapter 2"); await page.locator(".pf-found-sheet > i").nth(5).waitFor(); assert.equal(await page.locator(".pf-found-sheet > i").count(), 6);
      await page.locator(".pf-found-list button").nth(6).click(); await page.getByRole("img", { name: "Page 4 of book.pdf" }).waitFor(); await page.waitForFunction(() => document.querySelectorAll(".pf-found-sheet > i").length === 1); const [a, b] = [await page.locator(".pf-found-sheet > i").boundingBox(), await page.locator(".pf-found-sheet").boundingBox()]; near((a.x - b.x) / b.width, 0.15, 0.03); near((a.y - b.y) / b.height, 0.115, 0.02);
    } },
    { files: [REPORT], with: { q: "submarine" }, check: async (out, { assert }) => assert.match(out.text, /Not found/) },
    { files: [REPORT], error: /what to look for/ },
  ],
  "pdf-links": [
    { files: [BOOK], check: async (out, { assert }) => { assert.match(out.text, /https:\/\/example\.com\/a\?b=1/); assert.match(out.text, /1 more link leads/); } },
    { files: ["one.pdf"], check: async (out, { assert }) => assert.match(out.text, /None/) },
    { files: ["broken.pdf"], error: /not a PDF/ },
  ],
  "protect-pdf": [
    { do: async (page, help) => {
      const { assert } = help; await put(page, help.file("three.pdf")); await page.getByLabel("Password to open it", { exact: true }).fill("correct horse 9"); await button(page, "Protect").click();
      const { bytes } = await result(page, help);
      await assert.rejects(help.pdf(bytes), /encrypt/i); await assert.rejects(help.pdf(bytes, "wrong")); await assert.rejects(help.words(bytes), /password/i); await assert.rejects(help.words(bytes, "wrong"), /password/i);
      assert.deepEqual(await help.words(bytes, "correct horse 9"), ["Page 1", "Page 2", "Page 3"]); assert.equal((await help.pdf(bytes, "correct horse 9")).getPageCount(), 3);
      assert.match(await page.locator(".pf-locked").innerText(), /it stays closed\s+Tried with it: it opens, 3 pages\s+Printing is allowed/); const raw = Buffer.from(bytes).toString("latin1"); assert.match(raw, /\/AESV3/); assert.doesNotMatch(raw, /A test|correct horse/); assert.doesNotMatch(page.url(), /horse/);
    } },
    // without the right to print and copy: another password would be needed to change that
    { do: async (page, help) => { await put(page, help.file("one.pdf")); await page.getByLabel("Password to open it", { exact: true }).fill("p\u00e4ss"); await page.getByText("Whoever opens it may print").click(); await button(page, "Protect").click(); const { bytes } = await result(page, help); await help.assert.rejects(help.words(bytes), /password/i); const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs"), d = await pdfjs.getDocument({ data: new Uint8Array(bytes), password: "p\u00e4ss", verbosity: 0 }).promise, may = [...await d.getPermissions()]; help.assert.ok(may && !may.includes(pdfjs.PermissionFlag.PRINT) && may.includes(pdfjs.PermissionFlag.COPY)); } },
    // programs read this sign as an ordinary 2, or don't
    { do: async (page, help) => { await put(page, help.file("one.pdf")); await page.getByLabel("Password to open it", { exact: true }).fill("20 m\u00b2"); await button(page, "Protect").click(); await page.getByText(/disagree about "\u00b2"/).waitFor(); void help; } },
    { files: ["one.pdf"], error: /Choose a password/ },
    { do: async (page, help) => { await put(page, help.file("locked.pdf")); await page.getByLabel("Password to open it", { exact: true }).fill("x"); await button(page, "Protect").click(); await page.getByText(/locked\.pdf is locked/).waitFor() } },
  ],
  "unlock-pdf": [
    // a damaged file is not "not locked", and its name is said once
    { do: async (page, help) => { await put(page, { name: "torn.pdf", mimeType: "application/pdf", buffer: Buffer.from("%PDF-1.7\n1 0 obj << /Type /Catalog >>\nendobj nothing more") }); await button(page, "Unlock").click(); help.assert.match(await page.locator(".tl-note[data-kind=error]").innerText(), /^torn\.pdf is damaged/); } },
    { do: async (page, help) => { await put(page, help.file("locked.pdf")); await page.getByLabel("Its password", { exact: true }).fill("secret"); await button(page, "Unlock").click(); const { bytes } = await result(page, help); help.assert.deepEqual(await help.words(bytes), ["Page 1"]); help.assert.equal((await help.pdf(bytes)).getPageCount(), 1) } },
    { do: async (page, help) => { await put(page, help.file("locked.pdf")); await page.getByLabel("Its password", { exact: true }).fill("nope"); await button(page, "Unlock").click(); await page.getByText(/password does not open/).waitFor(); help.assert.equal(await page.locator(".tl-result-line").count(), 0) } },
    // opens for everybody, but only asks programs not to print
    { do: async (page, help) => { const d = await help.pdf(help.file("one.pdf").buffer); d.encrypt({ ownerPassword: "boss", permissions: { printing: false, copying: false } }); await put(page, { name: "limits.pdf", mimeType: "application/pdf", buffer: Buffer.from(await d.save()) }); await button(page, "Unlock").click(); const { bytes } = await result(page, help); help.assert.doesNotMatch(Buffer.from(bytes).toString("latin1"), /\/Encrypt/); help.assert.deepEqual(await help.words(bytes), ["Page 1"]) } },
    // letters outside English, in a file that was locked by another program in the way of 2008
    { do: async (page, help) => { await put(page, { name: "old.pdf", mimeType: "application/pdf", buffer: Buffer.from(OLD_LOCK, "base64") }); await page.getByLabel("Its password", { exact: true }).fill("h\u00e4fen \u00df"); await button(page, "Unlock").click(); const { bytes } = await result(page, help); help.assert.deepEqual(await help.words(bytes), ["Harbour plan, open words"]) } },
    // turned in between: the new file is not taken for a locked one
    { do: async (page, help) => { const d = await help.pdf(help.file("three.pdf").buffer); d.encrypt({ ownerPassword: "boss", permissions: { printing: false } }); await page.goto(page.url().replace("unlock-pdf", "reverse-pdf")); await put(page, { name: "limits.pdf", mimeType: "application/pdf", buffer: Buffer.from(await d.save()) }); const { bytes } = await result(page, help); help.assert.equal((await help.pdf(bytes)).getPageCount(), 3) } },
    { files: ["one.pdf"], error: /not locked/ },
    { files: ["locked.pdf"], error: /needs its password/ },
  ],
  "pdf-info": [
    { files: [BOOK], check: async (out, { assert }) => { for (const t of [/Pages\s+6/, /A small book/, /Nobody/, /one two|one, two/, /2 links/, /Helvetica-Bold/, /A4/]) assert.match(out.text, t); } },
    { files: [FORM], check: async (out, { assert }) => assert.match(out.text, /6 form fields/) },
    { files: ["locked.pdf"], error: /locked/ },
  ],
  "remove-pdf-metadata": [
    { files: [BOOK], check: async ([r], { pdf, words, assert }) => { const d = await PDFDocument.load(r.bytes, { updateMetadata: false }), all = await everything(d); assert.equal(d.getTitle(), undefined); assert.equal(d.getAuthor(), undefined); assert.doesNotMatch(all, /A small book|Nobody|Testing|pdf-lib/); assert.doesNotMatch(Buffer.from(r.bytes).toString("latin1"), /pdf-lib|\/Info/); assert.match((await words(r.bytes))[0], /^Beginnings/); assert.match(r.note, /things removed/); } },
    // and it is said what it was
    { do: async (page, help) => { await put(page, BOOK); await result(page, help); const t = await page.locator(".pf-gone").innerText(); for (const w of [/Title\s+A small book\s+removed/, /Author\s+Nobody\s+removed/, /Created\s+\d{4}-\d\d-\d\d/]) help.assert.match(t, w); } },
    // a photo whose kind is written as a list, with words behind its end
    { do: async (page, help) => { await put(page, EVIL); const { bytes } = await result(page, help), all = await everything(await help.pdf(bytes)); help.assert.doesNotMatch(all, /Exif|XMP/); } },
    // the place a photo was taken at
    { do: async (page, help) => {
      const jpg = help.file("photo.jpg").buffer, note = Buffer.concat([Buffer.from("Exif\0\0"), Buffer.from("GPS 52.5200 N 13.4050 E")]), app = Buffer.concat([Buffer.from([0xff, 0xe1, 0, note.length + 2]), note]), d = await PDFDocument.create({ updateMetadata: false });
      const img = await d.embedJpg(Buffer.concat([jpg.subarray(0, 2), app, jpg.subarray(2)])); d.addPage([640, 400]).drawImage(img, { x: 0, y: 0, width: 640, height: 400 });
      const before = Buffer.from(await d.save()); help.assert.match(before.toString("latin1"), /GPS 52/); await put(page, { name: "place.pdf", mimeType: "application/pdf", buffer: before });
      const { bytes } = await result(page, help); help.assert.doesNotMatch(Buffer.from(bytes).toString("latin1"), /GPS 52/); alike(await seen(page, 0, 0.25, 0.25), [255, 0, 0]);
    } },
    { files: ["broken.pdf"], error: /not a PDF/ },
  ],
  "edit-pdf-details": [
    { do: async (page, help) => { await put(page, { name: "torn.pdf", mimeType: "application/pdf", buffer: Buffer.from("%PDF-1.7\n1 0 obj << /Type /Catalog >>\nendobj nothing more") }); await page.waitForTimeout(800); await page.locator(".tl-note[data-kind=error]:visible").first().waitFor(); help.assert.deepEqual(await page.locator(".tl-note[data-kind=error]:visible").allInnerTexts(), ['torn.pdf is damaged. "Repair a PDF" may be able to save it.']); } },
    { do: async (page, help) => { await put(page, BOOK); const title = page.getByLabel("Title", { exact: true }); await page.waitForFunction(() => [...document.querySelectorAll("input")].some((e) => e.value === "A small book")); await title.fill("\u0141\u00f3d\u017a \u6f22\u5b57"); await page.getByLabel("Author").fill(""); await button(page, "Save the details").click(); const d = await help.pdf((await result(page, help)).bytes); help.assert.equal(d.getTitle(), "\u0141\u00f3d\u017a \u6f22\u5b57"); help.assert.equal(d.getAuthor(), undefined); help.assert.equal(d.getSubject(), "Testing") } },
    { do: async (page, help) => { await put(page, BOOK); await page.waitForFunction(() => [...document.querySelectorAll("input")].some((e) => e.value === "A small book")); await button(page, "Save the details").click(); await page.getByText(/Nothing is different yet/).waitFor() } },
  ],
  "pdf-to-jpg": [
    // 72 dpi: a point is a pixel
    { files: ["three.pdf"], with: { dpi: 72 }, check: async (out, { image, assert }) => { assert.deepEqual(out.map((o) => o.name), ["three-1.jpg", "three-2.jpg", "three-3.jpg"]); const p = await image(out[1].bytes, "image/jpeg"); assert.deepEqual([p.width, p.height], [612, 792]); alike(p.at(120, 792 - 90), [255, 102, 0]); alike(p.at(400, 400), [255, 255, 255], 3); } },
    { files: ["three.pdf"], with: { dpi: 72, long: true, pages: "1-2" }, check: async ([r], { image, assert }) => { const p = await image(r.bytes, "image/jpeg"); assert.equal(p.width, 612); near(p.height, 842 * 612 / 595 + 792, 2); alike(p.at(120, p.height - 90), [255, 102, 0]); } },
    { files: [TURNED], with: { dpi: 72 }, check: async ([r], { image, assert }) => { const p = await image(r.bytes, "image/jpeg"); assert.deepEqual([p.width, p.height], [300, 400]); alike(p.at(8, 8), [255, 0, 0]); } },
    { files: ["one.pdf"], with: { pages: "2" }, error: /1 page/ },
  ],
  "pdf-to-png": [
    { files: ["one.pdf"], with: { dpi: 72, clear: true }, check: async ([r], { image, assert }) => { assert.equal(r.name, "one.png"); const p = await image(r.bytes); assert.equal(p.at(400, 400)[3], 0); alike(p.at(120, 842 - 90), [255, 102, 0], 2); } },
    { files: [ODD], with: { dpi: 72 }, check: async ([r], { image }) => { const p = await image(r.bytes); alike(p.at(90, 240), [0, 0, 0]); alike(p.at(190, 240), [255, 255, 255]); alike(p.at(320, 290), [128, 128, 128], 3); let ink = 0; for (let y = 40; y < 90; y++) for (let x = 40; x < 120; x++) if (p.at(x, y)[0] < 90) ink++; if (ink < 200) throw new Error(`the Chinese words are not drawn (${ink})`); } },
    { files: ["locked.pdf"], error: /locked/ },
  ],
  "jpg-to-pdf": [
    { files: ["photo.jpg", "tall.webp"], with: { margin: 0 }, check: async ([r], help) => { const s = await sizes(help, r); help.assert.equal(s.length, 2); near(s[0][0], 841.89, 0.1); near(s[1][0], 595.28, 0.1); alike(await seen(help.page, 0, 0.3, 0.3), [255, 0, 0]); alike(await seen(help.page, 0, 0.7, 0.3), [0, 255, 0]); } },
    // a JPG that is upright goes in without being written again
    { files: ["photo.jpg"], with: { paper: "fit", margin: 0 }, check: async ([r], { pdf, file, assert }) => { assert.ok(Buffer.from(r.bytes).includes(file("photo.jpg").buffer)); const [p] = (await pdf(r.bytes)).getPages(); near(p.getWidth(), 640 * 72 / 150, 0.1); } },
    { files: ["photo.jpg", "logo.png", "drawing.svg", "tall.webp"], with: { per: "4" }, check: async ([r], { pdf, assert }) => assert.equal((await pdf(r.bytes)).getPageCount(), 1) },
    { files: ["broken.jpg"], error: /not a picture/ },
  ],
  "scan-to-pdf": [
    // yellowish paper in a shadow from left to right with a dark line: white and black afterwards
    { do: async (page, help) => {
      const b64 = await page.evaluate(async () => { const c = Object.assign(document.createElement("canvas"), { width: 900, height: 1200 }), x = c.getContext("2d"), g = x.createLinearGradient(0, 0, 900, 0); g.addColorStop(0, "#8f887a"); g.addColorStop(1, "#ece4d0"); x.fillStyle = g; x.fillRect(0, 0, 900, 1200); x.fillStyle = "#2a2a30"; x.fillRect(100, 600, 700, 8); const b = await new Promise((r) => c.toBlob(r, "image/jpeg", 0.95)); return btoa(Array.from(new Uint8Array(await b.arrayBuffer()), (v) => String.fromCharCode(v)).join("")) });
      await put(page, { name: "letter.jpg", mimeType: "image/jpeg", buffer: Buffer.from(b64, "base64") }); await result(page, help);
      const box = [0.5, 0.5]; for (const fx of [0.12, 0.5, 0.88]) { const c = await seen(page, 0, fx, 0.3); if (Math.min(...c) < 240) throw new Error(`the paper is ${c}`) } void box;
      let dark = 255; for (let y = 0.48; y < 0.53; y += 0.002) dark = Math.min(dark, Math.max(...await seen(page, 0, 0.3, y))); if (dark > 90) throw new Error(`the line is only ${dark}`);
    } },
    { files: ["broken.png"], error: /not a picture/ },
  ],
  "extract-pdf-images": [
    { files: [PHOTO], check: async (out, { image, assert }) => { assert.equal(out.length, 2); const big = await image(out[0].bytes); assert.deepEqual([big.width, big.height], [2400, 1600]); alike(big.at(1200, 800), [127, 127, 120], 14); const half = await image(out[1].bytes); assert.equal(half.at(50, 100)[3], 0); assert.equal(half.at(350, 100)[3], 255); } },
    { do: async (page, help) => { const d = await PDFDocument.create(), jpg = help.file("photo.jpg").buffer, i = await d.embedJpg(jpg); d.addPage([640, 400]).drawImage(i, { x: 0, y: 0, width: 640, height: 400 }); await put(page, { name: "x.pdf", mimeType: "application/pdf", buffer: Buffer.from(await d.save()) }); await button(page, "Take the pictures out").click(); const r = await result(page, help); help.assert.ok(Buffer.from(r.bytes).equals(jpg)) } },
    { files: ["one.pdf"], error: /no pictures/ },
  ],
  "compress-pdf": [
    { files: [PHOTO], with: { level: "medium" }, check: async ([r], { page, assert }) => { assert.ok(r.bytes.length < PHOTO.buffer.length / 5, `${r.bytes.length} of ${PHOTO.buffer.length}`); await at(r, "A page with photos"); alike(await seen(page, 0, (60 + 240) / 595, 1 - (420 + 160) / 842), [127, 127, 120], 16); alike(await seen(page, 0, (60 + 50) / 595, 1 - 275 / 842), [255, 255, 255], 3); const big = (await PDFDocument.load(r.bytes)).context.enumerateIndirectObjects().map(([, o]) => o.dict?.lookup?.(PDFName.of("Width"))?.asNumber?.() ?? 0); assert.ok(Math.max(...big) <= 1684); } },
    { files: [PHOTO], with: { how: "pics", level: "strong" }, check: async ([r], { words, assert }) => { assert.match((await words(r.bytes))[0], /A page with photos/); assert.ok(r.bytes.length < 200000); } },
    { files: ["locked.pdf"], error: /locked/ },
  ],
  "repair-pdf": [
    // the end of the file is missing, and with it the list of where everything is
    { do: async (page, help) => { const b = help.file("three.pdf").buffer, d = await PDFDocument.load(b), plain = Buffer.from(await d.save({ useObjectStreams: false })), cut = plain.subarray(0, plain.lastIndexOf("xref") - 1); await put(page, { name: "cut.pdf", mimeType: "application/pdf", buffer: cut }); await button(page, "Repair").click(); help.assert.deepEqual(await help.words((await result(page, help)).bytes), ["Page 1", "Page 2", "Page 3"]) } },
    { do: async (page, help) => { const d = await PDFDocument.load(help.file("three.pdf").buffer), b = Buffer.from(await d.save({ useObjectStreams: false })), s = b.toString("latin1").replace(/startxref\n\d+/, "startxref\n99999"); await put(page, { name: "wrong.pdf", mimeType: "application/pdf", buffer: Buffer.from(s, "latin1") }); await button(page, "Repair").click(); help.assert.equal((await help.pdf((await result(page, help)).bytes)).getPageCount(), 3) } },
    { files: ["broken.pdf"], error: /not a PDF/ },
  ],
  "flatten-pdf": [
    { files: [FORM], check: async ([r], { pdf, words, assert }) => { const d = await pdf(r.bytes); assert.equal(d.getForm().getFields().length, 0); assert.match((await words(r.bytes))[1], /kept/); assert.equal(d.getPage(1).node.Annots()?.size() ?? 0, 0); } },
    { files: ["one.pdf"], error: /flat already/ },
  ],
  "text-to-pdf": [
    { do: async (page, help) => { await page.getByLabel("Your text").fill("First line\nSecond line\n\n\u0141\u00f3d\u017a, \u041c\u043e\u0441\u043a\u0432\u0430"); const r = await result(page, help), t = await places(r.bytes); help.assert.equal(r.name, "First line.pdf"); help.assert.deepEqual(t.filter((x) => x.y > 60).map((x) => x.str), ["First line", "Second line", "\u0141\u00f3d\u017a, \u041c\u043e\u0441\u043a\u0432\u0430"]); near(t[0].x, 22 * 72 / 25.4, 0.5); near(t[0].size, 11, 0.1); near(t[0].y - t[1].y, 11 * 1.45, 0.1) } },
    // nothing is lost at the breaks of lines and pages
    { do: async (page, help) => { const words = Array.from({ length: 3000 }, (_, i) => `w${i}`); await page.getByLabel("Your text").fill(words.join(" ")); const r = await result(page, help), w = (await help.words(r.bytes)).map((t) => t.replace(/\d+ \/ \d+\s*$/, "")).join(" ").split(/\s+/).filter(Boolean); help.assert.deepEqual(w, words) } },
    // spaces and tabs in front of a line stay
    { do: async (page, help) => { await page.getByLabel("Your text").fill("Shopping\n    milk\n\tbread"); const t = await places((await result(page, help)).bytes), x = (w) => t.find((p) => p.str.trim() === w); const left = (p) => p.x + p.w; help.assert.ok(left(x("milk")) > x("Shopping").x + 25 && left(x("bread")) > x("Shopping").x + 32, JSON.stringify(t.map((p) => [p.str, p.x, p.w]))); } },
    { do: async (page) => { await page.getByLabel("Your text").fill("x"); await page.goto(`${page.url().split("?")[0]}?size=24&margin=50&paper=a6`); await page.getByLabel("Your text").fill("x"); await page.getByText(/leave no room/).waitFor() } },
  ],
  "markdown-to-pdf": [
    { do: async (page, help) => {
      await page.getByLabel("Your Markdown").fill("# Title\n\nSome **bold** and a [link](https://example.com/x).\n\n## Part\n\n1. one\n2. two\n\n| A | B |\n|---|--:|\n| left | 12 |\n\n```\n| not | a table |\n```\n");
      const r = await result(page, help), t = await places(r.bytes), d = await help.pdf(r.bytes), find = (s) => t.find((x) => x.str === s) ?? (() => { throw new Error(`no "${s}"`) })();
      near(find("Title").size, 11 * 1.9, 0.1); find("bold"); help.assert.match((await help.words(r.bytes))[0], /\|\s+not \| a table\s+\|/); help.assert.match((await help.words(r.bytes))[0], /1\.\s+one\s+2\.\s+two/); near(find("A").x, find("left").x, 0.5); near(find("B").x + find("B").w, find("12").x + find("12").w, 1); help.assert.equal(d.getTitle(), "Title");
      const all = await everything(d); help.assert.match(all, /https:\/\/example\.com\/x/); help.assert.match(all, /Outlines/);
    } },
    { do: async (page) => { await page.getByLabel("Your Markdown").fill("<!-- only a comment -->"); await page.getByText(/nothing in this Markdown/).waitFor() } },
  ],
  "csv-to-pdf": [
    { do: async (page, help) => { await page.getByLabel("Your table").fill('name;sum\n"Lovelace; B.";12,50\nAda;1.000,00'); const r = await result(page, help), t = await places(r.bytes), f = (s) => t.find((x) => x.str === s); help.assert.ok(f("Lovelace; B.")); near(f("12,50").x + f("12,50").w, f("1.000,00").x + f("1.000,00").w, 1) } },
    // the names of the columns are on every page
    { do: async (page, help) => { await page.getByLabel("Your table").fill(`no,text\n${Array.from({ length: 200 }, (_, i) => `${i + 1},row ${i + 1}`).join("\n")}`); const w = await help.words((await result(page, help)).bytes); help.assert.ok(w.length > 3); w.forEach((p) => help.assert.match(p, /^no\s+text/)); help.assert.match(w.at(-1), /row 200/) } },
    { do: async (page) => { await page.getByLabel("Your table").fill('a,"b\n1,2'); await page.getByText(/never closed/).waitFor() } },
  ],
  "paper-pdf": [
    { do: async (page, help) => {
      const lines = (s) => [...s.matchAll(/(-?[\d.]+) (-?[\d.]+) m\s+(-?[\d.]+) (-?[\d.]+) l/g)].map((m) => m.slice(1).map(Number)), r = await result(page, help), l = lines(await everything(await help.pdf(r.bytes)));
      near(l[0][1] - l[1][1], 7 * 72 / 25.4, 0.02); near(l[0][0], 10 * 72 / 25.4, 0.02); help.assert.equal(l.length, 39); // 277 mm / 7 mm
    } },
    { do: async (page, help) => { await page.goto(`${page.url()}?kind=dots&pages=20`); const r = await result(page, help); help.assert.equal((await help.pdf(r.bytes)).getPageCount(), 20); help.assert.ok(r.bytes.length < 15000) } },
    { do: async (page) => { await page.goto(`${page.url()}?color=red`); await page.getByText(/don't know the colour/).waitFor() } },
  ],
  "calendar-pdf": [
    // 1 February 2027 is a Monday, and the month has 28 days: four full weeks. Week 5 starts there.
    { do: async (page, help) => { await page.goto(`${page.url()}?kind=months&from=2027-02&months=2&weeks=1`); const r = await result(page, help), t = (await places(r.bytes)).filter((x) => x.page === 1); help.assert.ok(t.some((x) => x.str === "February")); const one = t.find((x) => x.str === "1"), mon = t.find((x) => x.str === "Monday"), last = t.find((x) => x.str === "28"), sun = t.find((x) => x.str === "Sunday"); near(one.x, mon.x, 3); near(last.x, sun.x, 3); help.assert.ok(!t.some((x) => x.str === "29")); help.assert.ok(t.some((x) => x.str === "5" && x.x < mon.x)) } },
    { do: async (page, help) => { await page.goto(`${page.url()}?from=2028-01&language=de-DE&first=sun`); const w = await help.words((await result(page, help)).bytes); help.assert.equal(w.length, 1); help.assert.match(w[0], /M\u00e4rz/); help.assert.equal((w[0].match(/\b29\b/g)).length, 12) } },
    // a note that is too long for its day says so, a list of notes grows
    { do: async (page, help) => { await page.goto(`${page.url()}?kind=months&from=2027-03&months=1`); await page.getByLabel("Days with a note").fill(`2027-03-14 ${"a very long note for this day ".repeat(12)}`); await page.getByText(/One note is too long for its day/).waitFor(); await page.goto(`${page.url().split("?")[0]}?from=2027-01`); await page.getByLabel("Days with a note").fill(Array.from({ length: 30 }, (_, i) => `2027-03-${String(i + 1).padStart(2, "0")} note number ${i + 1}`).join("\n")); await page.waitForTimeout(1500); help.assert.match((await help.words((await result(page, help)).bytes))[0].replace(/\s+/g, " "), /note number 30/); } },
    { do: async (page) => { await page.getByLabel("Days with a note").fill("2027-02-30 Never"); await page.getByText(/can't read the day/).waitFor() } },
  ],
  "organize-pdf": [
    // Delete by key leaves the focus on the page that takes the place
    { do: async (page, help) => { await put(page, help.file("three.pdf")); await sheet(page, 2).focus(); await page.keyboard.press("Delete"); await page.waitForTimeout(300); help.assert.match(await page.evaluate(() => document.activeElement.getAttribute("aria-label") ?? ""), /^Place 2: page 3/); } },
    { do: async (page, help) => {
      await put(page, help.file("three.pdf")); await sheet(page, 3).click(); await button(page, "Earlier").click(); await button(page, "Earlier").click(); await button(page, "Turn right").click(); await button(page, "Empty page").click();
      const r = await organized(page, help, 4), d = await help.pdf(r.bytes);
      help.assert.deepEqual(await help.words(r.bytes), ["Page 3", "", "Page 1", "Page 2"]); help.assert.equal(d.getPage(0).getRotation().angle, 90); help.assert.deepEqual((await sizes(help, r))[1].map(Math.round), [595, 842]);
    } },
    // dragged with the mouse behind the last page; one step back brings the old order
    { do: async (page, help) => {
      await put(page, help.file("three.pdf")); const [a, b] = [await sheet(page, 1).boundingBox(), await sheet(page, 3).boundingBox()];
      await page.mouse.move(a.x + 30, a.y + 40); await page.mouse.down(); await page.mouse.move(b.x + 20, b.y + 40, { steps: 5 }); await page.mouse.move(b.x + b.width * 0.8, b.y + 44, { steps: 5 }); await page.mouse.up();
      help.assert.deepEqual(await help.words((await organized(page, help, 3, /^Place 3: page 1/)).bytes), ["Page 2", "Page 3", "Page 1"]); help.assert.equal(await page.locator('.pf-sheet[aria-pressed="true"]').count(), 0);
      await button(page, "Undo").click(); help.assert.deepEqual(await help.words((await organized(page, help, 3, /^Place 1: page 1/)).bytes), ["Page 1", "Page 2", "Page 3"]);
    } },
    // with a finger: held for a moment it lifts the page, a quick stroke only scrolls. The result that comes below moves nothing under the finger
    { phone: true, do: async (page, help) => {
      await put(page, help.file("three.pdf")); await sheet(page, 3).scrollIntoViewIfNeeded(); const at = () => page.evaluate(() => scrollY), was = await at();
      await page.waitForFunction(() => document.querySelectorAll(".pf-sheet canvas[data-ready]").length === 3); await page.locator(".tl-results", { hasText: "3 pages" }).waitFor(); await page.waitForTimeout(400); help.assert.equal(await at(), was, "the table stays where it is"); const c = await page.context().newCDPSession(page), [a, b] = [await sheet(page, 1).boundingBox(), await sheet(page, 2).boundingBox()];
      const touch = (type, x, y) => c.send("Input.dispatchTouchEvent", { type, touchPoints: type === "touchEnd" ? [] : [{ x, y }] }), from = [a.x + a.width / 2, a.y + a.height / 2], to = [b.x + b.width * 0.85, b.y + b.height / 2];
      const moved = (i) => touch("touchMove", from[0] + ((to[0] - from[0]) * i) / 8, from[1] + ((to[1] - from[1]) * i) / 8), steps = [1, 2, 3, 4, 5, 6, 7, 8];
      const stroke = async (hold) => { await touch("touchStart", ...from); await page.waitForTimeout(hold); for (const i of steps) { await moved(i); await page.waitForTimeout(16); } await touch("touchEnd"); };
      await Promise.all([touch("touchStart", ...from), ...steps.map(moved), touch("touchEnd")]); // sent at once: on a busy computer a finger that waits for each answer rests long enough to lift the page
      await page.waitForTimeout(300); help.assert.match(await sheet(page, 1).getAttribute("aria-label"), /page 1$/);
      await stroke(450); help.assert.deepEqual(await help.words((await organized(page, help, 3, /^Place 2: page 1/)).bytes), ["Page 2", "Page 1", "Page 3"]);
    } },
    // pages of two files mixed, the form of the first one still works, and its bookmark-free neighbour comes along
    { do: async (page, help) => {
      await put(page, FORM, help.file("one.pdf")); await sheet(page, 4).click(); await button(page, "Earlier").click(); await sheet(page, 3).click(); await sheet(page, 1).click({ modifiers: [] }); await button(page, "Double").click();
      const r = await organized(page, help, 5), d = await help.pdf(r.bytes), w = await help.words(r.bytes);
      help.assert.equal(d.getForm().getTextField("second").getText(), "kept"); help.assert.equal(w.findIndex((t) => /^Page 1/.test(t)), 3); help.assert.equal(w.filter((t) => /^Application/.test(t)).length, 2);
    } },
    { do: async (page, help) => { await put(page, BOOK); await sheet(page, 1).focus(); await page.keyboard.press("Alt+ArrowRight"); await sheet(page, 5).focus(); await page.keyboard.press("Delete"); const r = await organized(page, help, 5); help.assert.deepEqual(first(await help.words(r.bytes)), ["More of chapter 1.", "Beginnings", "The middle part", "More of chapter 2.", "More of chapter 3."]); help.assert.doesNotMatch(await everything(await help.pdf(r.bytes)), /of chapter 3, written/); } },
    { do: async (page, help) => { await put(page, help.file("three.pdf")); await button(page, "Choose all").click(); await button(page, "Delete").click(); await page.locator(".tl-panel .tl-note[data-kind=error]", { hasText: "Every page is deleted" }).waitFor(); void help; } },
  ],
  "sign-pdf": [
    // drawn with the mouse: the ink in the file is where it lies on the board
    { do: async (page, help) => {
      await put(page, help.file("three.pdf")); await button(page, "Signature").click(); await scribble(page); await button(page, "Put it on the page").click();
      const box = await share(page, page.locator(".pf-thing")), r = await result(page, help), doc = await help.pdf(r.bytes);
      help.assert.deepEqual(await help.words(r.bytes), ["Page 1", "Page 2", "Page 3"]); help.assert.equal(doc.getPageCount(), 3);
      const ink = await inkOf(page, 0, [0.02, 0.6, 0.98, 0.98]); for (const i of [0, 1, 2, 3]) near(ink[i], box[i], 0.02);
    } },
    // on a phone: typed, moved with a finger to the lower left, with a date and on every page
    { phone: true, do: async (page, help) => {
      await put(page, help.file("three.pdf")); await button(page, "Signature").tap(); await page.getByRole("radio", { name: "Type it", exact: true }).tap(); await page.getByLabel("Your name").fill("Ada L"); await button(page, "Handwriting 2").tap(); await button(page, "Put it on the page").tap();
      const thing = page.locator(".pf-thing"); await thing.waitFor(); await page.waitForTimeout(700); await thing.evaluate((e) => e.scrollIntoView({ block: "center" })); await page.waitForTimeout(100); const a = await share(page, thing), b = await thing.boundingBox(), l = await page.locator(".pf-layer").boundingBox(), c = await page.context().newCDPSession(page), p = [b.x + b.width * 0.4, b.y + b.height / 2];
      const touch = (type, x, y) => c.send("Input.dispatchTouchEvent", { type, touchPoints: type === "touchEnd" ? [] : [{ x, y }] });
      await touch("touchStart", ...p); for (let i = 1; i <= 6; i++) { await touch("touchMove", p[0] - (l.width * 0.2 * i) / 6, p[1] - (l.height * 0.3 * i) / 6); await page.waitForTimeout(40); } await touch("touchEnd");
      const z = await share(page, thing); near(z[0], a[0] - 0.2, 0.015); near(z[1], a[1] - 0.3, 0.015);
      await button(page, "On every page").tap(); await page.locator(".tl-results", { hasText: "3 things on 3 pages" }).waitFor(); const r = await result(page, help);
      const pics = (await help.pdf(r.bytes)).context.enumerateIndirectObjects().filter(([, o]) => o instanceof PDFRawStream && o.dict.get(PDFName.of("Subtype")) === PDFName.of("Image") && o.dict.has(PDFName.of("SMask"))); help.assert.equal(pics.length, 1);
    } },
    // a photo of ink on grey paper: the paper is gone, the ink has the chosen colour
    { do: async (page, help) => {
      const b64 = await page.evaluate(() => { const c = Object.assign(document.createElement("canvas"), { width: 900, height: 500 }), x = c.getContext("2d"), g = x.createLinearGradient(0, 0, 900, 500); g.addColorStop(0, "#b9b2a4"); g.addColorStop(1, "#e8e2d4"); x.fillStyle = g; x.fillRect(0, 0, 900, 500); x.strokeStyle = "#223"; x.lineWidth = 9; x.beginPath(); x.moveTo(200, 300); x.bezierCurveTo(300, 50, 420, 480, 700, 200); x.stroke(); return c.toDataURL("image/png").split(",")[1]; });
      await put(page, help.file("one.pdf")); await button(page, "Signature").click(); await page.getByRole("radio", { name: "From a photo", exact: true }).click(); await button(page, "Blue").click(); await page.getByLabel("A photo of your signature").setInputFiles({ name: "ink.png", mimeType: "image/png", buffer: Buffer.from(b64, "base64") });
      const pic = page.getByAltText("Your signature"); await pic.waitFor(); const got = await pic.evaluate((e) => { const c = Object.assign(document.createElement("canvas"), { width: e.naturalWidth, height: e.naturalHeight }), x = c.getContext("2d"); x.drawImage(e, 0, 0); const d = x.getImageData(0, 0, c.width, c.height).data; let clear = 0, blue = 0, other = 0; for (let i = 0; i < d.length; i += 4) if (d[i + 3] < 20) clear++; else if (d[i + 3] > 200) { if (Math.abs(d[i] - 29) + Math.abs(d[i + 1] - 63) + Math.abs(d[i + 2] - 174) < 12) blue++; else other++; } return { w: c.width, h: c.height, clear: clear / (d.length / 4), blue, other }; });
      near(got.w, 521, 24); help.assert.ok(got.clear > 0.85, `only ${got.clear} is clear`); help.assert.ok(got.blue > 2000 && !got.other, JSON.stringify(got));
    } },
    { do: async (page, help) => { await put(page, help.file("one.pdf")); await button(page, "Signature").click(); await page.getByRole("radio", { name: "From a photo", exact: true }).click(); await page.getByLabel("A photo of your signature").setInputFiles(help.file("photo.jpg")); await page.locator(".tl-note[data-kind=error]", { hasText: "white paper" }).waitFor(); } },
    { do: async (page, help) => { await put(page, help.file("three.pdf")); await button(page, "Date").click(); await page.getByLabel("Text", { exact: true }).fill("Delhi, 5 March 2027"); const box = await share(page, page.locator(".pf-thing")); await page.waitForTimeout(400); const [t] = await at(await result(page, help), "Delhi, 5 March 2027"); near(t.x, box[0] * 595.28, 2); near(t.y, 841.89 * (1 - box[1]) - 12 * 0.9465, 2); near(t.size, 12); } },
  ],
  "fill-pdf-form": [
    { do: async (page, help) => {
      await put(page, FORM); const on = (l) => page.locator(".pf-layer").getByLabel(l, { exact: true }); await on("Name").fill("Ada \u0141\u00f3d\u017a"); await on("Notes").fill("one\ntwo"); await on("Agree").check(); await on("City").selectOption("Oslo"); await button(page, "Next page").click(); await on("Size, large").check(); help.assert.equal(await on("Second").inputValue(), "kept"); await page.waitForTimeout(500);
      const r = await result(page, help), f = (await help.pdf(r.bytes)).getForm();
      help.assert.equal(f.getTextField("person.name").getText(), "Ada \u0141\u00f3d\u017a"); help.assert.equal(f.getTextField("notes").getText(), "one\ntwo"); help.assert.equal(f.getCheckBox("agree").isChecked(), true); help.assert.equal(f.getRadioGroup("size").getSelected(), "large"); help.assert.deepEqual(f.getDropdown("city").getSelected(), ["Oslo"]); help.assert.equal(f.getTextField("second").getText(), "kept");
      const look = await fieldLook(r.bytes), name = look.find((t) => /^Ada/.test(t.str)), two = look.find((t) => t.str === "two"); help.assert.match(name.str, /^Ada \u0141\u00f3d\u017a/); near(name.size, 20); near(name.y, 687, 3); near(two.size, 11); const one = look.find((t) => t.str === "one"); help.assert.ok(one.y > 630 && one.y < 645, `line one at ${one.y}`); help.assert.ok(one.y - two.y > 11 && one.y - two.y < 18, `line two at ${two.y}`); // the file asks for 20 in the one-line field, and the notes begin at the top of their box (650)
    } },
    // as a list on a phone, and fixed: no fields are left, the words are on the page
    { phone: true, do: async (page, help) => {
      await put(page, FORM); const list = page.locator(".pf-fields"); await list.getByLabel("Name", { exact: true }).fill("Grace"); await list.getByLabel("small", { exact: true }).check(); await list.getByLabel("City", { exact: true }).selectOption("Mumbai"); await page.getByRole("switch", { name: /^Make it fixed/ }).tap(); await page.waitForTimeout(600);
      const r = await result(page, help), d = await help.pdf(r.bytes), [w] = await help.words(r.bytes); help.assert.equal(d.getForm().getFields().length, 0); help.assert.match(w, /Grace/); help.assert.match(w, /Mumbai/); const [t] = await at(r, "Grace"); near(t.x, 62, 4); near(t.y, 688, 8);
    } },
    { do: async (page, help) => { await put(page, FORM); await page.locator(".pf-layer").getByLabel("Name", { exact: true }).fill("\u6771\u4eac"); await page.locator(".tl-panel .tl-note[data-kind=error]", { hasText: "\u6771" }).waitFor(); void help; } },
    { do: async (page, help) => { await put(page, help.file("one.pdf")); await page.locator(".tl-note", { hasText: "no fields to fill in" }).waitFor(); } },
  ],
  "write-on-pdf": [
    // with nothing but the keyboard: a tick in the middle, moved, and an arrow taken away again
    { do: async (page, help) => {
      await put(page, help.file("one.pdf")); await page.locator(".pf-layer").waitFor(); await button(page, "Tick").focus(); await page.keyboard.press("Enter"); await page.locator(".pf-thing[data-kind=tick]").waitFor(); const x = () => page.locator(".pf-thing[data-kind=tick]").evaluate((e) => parseFloat(e.style.left)), old = await x();
      for (let i = 0; i < 4; i++) await page.keyboard.press("Shift+ArrowRight"); await page.waitForTimeout(100); help.assert.ok(await x() > old + 5, "the arrow keys move it");
      await button(page, "Arrow").focus(); await page.keyboard.press("Enter"); await page.locator(".pf-thing[data-kind=arrow]").waitFor(); await page.waitForTimeout(100); await page.keyboard.press("Delete"); await page.waitForTimeout(200);
      help.assert.equal(await page.locator(".pf-thing").count(), 1); help.assert.ok(await page.evaluate(() => document.activeElement.matches(".pf-thing")), "the focus went on to the tick");
    } },
    { do: async (page, help) => {
      await put(page, help.file("three.pdf")); await button(page, "Next page").click(); await button(page, "Text").click(); await tapAt(page, 0.25, 0.5); await page.getByLabel("Text", { exact: true }).fill("Hello \u041c\u0438\u0440"); await button(page, "Box").click(); await dragAt(page, [0.5, 0.25], [0.75, 0.5]); await page.getByText("Filled").click(); await page.waitForTimeout(500);
      const r = await result(page, help), t = (await places(r.bytes)).filter((x) => x.page === 2 && /Hello|\u041c/.test(x.str)); help.assert.equal(t.map((x) => x.str.trim()).join(" "), "Hello \u041c\u0438\u0440"); near(t[0].x, 153, 2); near(t[0].y, 792 / 2 - 5, 4);
      await button(page, "Show page 2 large").click(); await page.waitForTimeout(500); alike(await seen(page, 0, 0.62, 0.37), [20, 33, 61]); alike(await seen(page, 0, 0.45, 0.37), [255, 255, 255]);
    } },
    // on a page that is turned and cut in the file: the words stand upright where they were put
    { do: async (page, help) => { await put(page, TURNED); await button(page, "Text").click(); await tapAt(page, 0.5, 0.75); await page.getByLabel("Text", { exact: true }).fill("Upright"); await page.waitForTimeout(400); const r = await result(page, help), [t] = await at(r, "Upright"); near(t.x, 150, 2); near(t.y, 100 - 5, 4); near(t.w, 40, 6); } },
    // a line, a pen stroke and a picture; one step back takes the last one away
    { do: async (page, help) => {
      await put(page, help.file("one.pdf")); await button(page, "Arrow").click(); await dragAt(page, [0.2, 0.3], [0.6, 0.3]); await button(page, "Pen").click(); await dragAt(page, [0.2, 0.5], [0.6, 0.6]); await page.getByLabel("A picture for the page").setInputFiles(help.file("logo.png")); await page.locator(".pf-thing img").waitFor(); await page.waitForTimeout(400); await result(page, help); help.assert.match(await page.locator(".tl-results").innerText(), /3 things/);
      await button(page, "Undo").click(); await page.waitForTimeout(500); await result(page, help); help.assert.match(await page.locator(".tl-results").innerText(), /2 things/); const ink = await inkOf(page, 0, [0.1, 0.2, 0.9, 0.45]); near(ink[0], 0.2, 0.01); near(ink[2], 0.6, 0.01); near((ink[1] + ink[3]) / 2, 0.3, 0.01);
    } },
    // ticks beside each other with a finger
    { phone: true, do: async (page, help) => { await put(page, help.file("one.pdf")); await button(page, "Tick").tap(); for (const x of [0.3, 0.4, 0.5]) await tapAt(page, x, 0.4, true); await page.waitForTimeout(500); await result(page, help); help.assert.match(await page.locator(".tl-results").innerText(), /3 things/); await page.waitForTimeout(700); const ink = await inkOf(page, 0, [0.2, 0.3, 0.7, 0.5]); near(ink[0], 0.3 - 7 / 595, 0.01); near(ink[2], 0.5 + 7 / 595, 0.01); } },
    { files: ["locked.pdf"], error: /locked/ },
  ],
  "highlight-pdf": [
    // dragging over the title marks the whole words, as a note that can be removed
    { do: async (page, help) => {
      await put(page, BOOK); await dragAt(page, [0.13, 0.095], [0.2, 0.11]); await page.waitForTimeout(500); const r = await result(page, help), [n] = await notes(r.bytes, "Highlight");
      near(n.rect[0], 58, 3); near(n.rect[2], 60 + 141.6, 4); help.assert.ok(n.rect[1] < 740 && n.rect[3] > 757 && n.rect[3] < 772, JSON.stringify(n.rect)); help.assert.deepEqual([...n.color], [255, 225, 77]); help.assert.match((await help.words(r.bytes))[0], /^Beginnings/); alike(await seen(page, 0, 0.121, 0.1252), [255, 225, 77]);
    } },
    { do: async (page, help) => { await put(page, BOOK); await page.getByRole("radio", { name: "Strike out", exact: true }).click(); await page.getByLabel("Words to mark").fill("CHAPTER 2"); await button(page, "Mark all").click(); await page.locator(".tl-note", { hasText: "Found 7 times on 2 pages" }).waitFor(); await page.waitForTimeout(500); help.assert.equal((await notes((await result(page, help)).bytes, "StrikeOut")).length, 7); } },
    { phone: true, do: async (page, help) => { await put(page, TURNED); await page.getByRole("radio", { name: "Underline", exact: true }).tap(); await page.locator(".pf-layer").waitFor(); const [t] = await places(TURNED.buffer); await tapAt(page, (t.x + 5) / 300, 1 - (t.y - 40) / 400, true); await page.waitForTimeout(600); const [n] = await notes((await result(page, help)).bytes, "Underline"); near(n.rect[0], 79, 3); near(n.rect[2], 80 + 128.4 + 1, 3); help.assert.ok(n.rect[1] < 200 && n.rect[3] > 220); } },
    { do: async (page, help) => { await put(page, BOOK); await page.getByLabel("Words to mark").fill("zebra"); await button(page, "Mark all").click(); await page.locator(".tl-note", { hasText: "\"zebra\" is not in the text" }).waitFor(); void help; } },
  ],
  "redact-pdf": [
    // what was searched for is nowhere in the file: not as text, not in a stream, not in the bookmarks or the details
    { do: async (page, help) => {
      await put(page, BOOK); await page.getByLabel("Words to black out").fill("chapter 2"); await button(page, "Black out all").click(); await page.locator(".tl-note", { hasText: "Found 7 times on 2 pages" }).waitFor(); await button(page, "Black it out").click();
      const r = await result(page, help), d = await help.pdf(r.bytes), all = await everything(d), w = await help.words(r.bytes); help.assert.equal(w.length, 6); help.assert.equal(w[2], ""); help.assert.equal(w[3], ""); help.assert.match(w[0], /Line 6 of chapter 1/); help.assert.match(all, /of chapter 1/);
      help.assert.doesNotMatch(all, /chapter 2|middle|A small book|Nobody|example\.com|Endings.{0,4}Dest/); help.assert.equal(d.getTitle(), undefined); help.assert.ok(!d.catalog.has(PDFName.of("Outlines")));
      await button(page, "Show page 3 large").click(); await page.waitForTimeout(700); const [t] = (await places(BOOK.buffer)).filter((x) => x.page === 3 && /chapter 2/.test(x.str)); alike(await seen(page, 0, (t.x + 56) / t.W, 1 - (t.y + 3) / t.H), [0, 0, 0]); alike(await seen(page, 0, (t.x + 300) / t.W, 1 - (t.y + 30) / t.H), [255, 255, 255]);
    } },
    // a box drawn over a field and its text; the page beside it keeps its words, but no fields are left
    { do: async (page, help) => {
      await put(page, FORM); await button(page, "Next page").click(); await dragAt(page, [0.08, 0.24], [0.5, 0.3]); await button(page, "Black it out").click(); const r = await result(page, help), d = await help.pdf(r.bytes), all = await everything(d);
      help.assert.doesNotMatch(all, /kept|Second sheet|Widget|AcroForm|person/); const w = await help.words(r.bytes); help.assert.match(w[0], /Application/); help.assert.equal(w[1], ""); help.assert.equal(w[2], "Third sheet"); await button(page, "Show page 2 large").click(); await page.waitForTimeout(700); alike(await seen(page, 0, 0.3, 0.27), [0, 0, 0]); alike(await seen(page, 0, 0.7, 0.27), [255, 255, 255]);
    } },
    // both pages share one list of pictures; the picture of the blacked out page may not stay in it. Notes, spoken texts and a hidden layer hide words as well
    { do: async (page, help) => {
      await put(page, SHARED); await button(page, "Next page").click(); await dragAt(page, [0.05, 0.05], [0.95, 0.95]); await button(page, "Black it out").click(); const r = await result(page, help), d = await help.pdf(r.bytes), all = await everything(d);
      help.assert.match(all, /Open words/); help.assert.doesNotMatch(all, /SECRET/); const pics = d.context.enumerateIndirectObjects().filter(([, o]) => o instanceof PDFRawStream && o.dict.get(PDFName.of("Subtype")) === PDFName.of("Image")); help.assert.equal(pics.length, 3); // page 2, page 3 with the hidden layer, and the picture page 1 shows
      help.assert.ok(!pics.some(([, o]) => o.dict.get(PDFName.of("Width"))?.asNumber() === 31)); help.assert.match(await page.locator(".tl-results").innerText(), /Page 3 became a picture too/);
    } },
    // a finger on a word
    { phone: true, do: async (page, help) => { await put(page, BOOK); await page.locator(".pf-layer").waitFor(); await tapAt(page, 70 / 595, 1 - 748 / 842, true); await page.locator(".pf-thing").waitFor(); const b = await share(page, page.locator(".pf-thing")); near(b[0] * 595.28, 60, 2); near(b[2] * 595.28, 60 + 141.6, 3); await button(page, "Black it out").tap(); const r = await result(page, help); help.assert.equal((await help.words(r.bytes))[0], ""); help.assert.doesNotMatch(await everything(await help.pdf(r.bytes)), /Beginnings/); } },
    // the word is in the title, a remark, a photo, notes, a script, an attached file, an old version, and in the order of the letters in a font: afterwards it is nowhere
    { do: async (page, help) => {
      await put(page, EVIL); await page.getByLabel("Words to black out").fill("quimby"); await button(page, "Black out all").click(); await page.locator(".tl-note", { hasText: "Found 2 times on 1 page" }).waitFor(); await button(page, "Black it out").click();
      const r = await result(page, help), d = await help.pdf(r.bytes), all = `${await everything(d)}${Buffer.from(r.bytes).toString("latin1")}`; help.assert.doesNotMatch(all, /quimby/i); help.assert.equal(r.name, "blacked-out.pdf");
      const w = await help.words(r.bytes); help.assert.equal(w[0], ""); help.assert.match(w[1], /Second page, open/);
      const plain = d.context.enumerateIndirectObjects().filter(([, o]) => o instanceof PDFRawStream).map(([, o]) => { try { return Buffer.from(decodePDFRawStream(o).decode()).toString("latin1"); } catch { return ""; } }).join("\n"), tables = [...plain.matchAll(/beginbfchar([\s\S]*?)endbfchar/g)].map((m) => [...m[1].matchAll(/<[0-9a-f]+>\s*<([0-9a-f]{4})>/gi)].map((x) => String.fromCharCode(parseInt(x[1], 16))).join("")); help.assert.ok(tables.some((t) => /S/.test(t))); help.assert.doesNotMatch(tables.join(""), /[QUIMBY]/);
      // the font has no shapes for them either: only 13 different letters, a space and the empty one are left
      const font = d.context.enumerateIndirectObjects().map(([, o]) => o).find((o) => o instanceof PDFRawStream && o.dict.has(PDFName.of("Length1"))), b = Buffer.from(decodePDFRawStream(font).decode()), at = {}; for (let i = 0; i < b.readUInt16BE(4); i++) at[b.toString("latin1", 12 + i * 16, 16 + i * 16)] = b.readUInt32BE(20 + i * 16);
      const shapes = Array.from({ length: b.readUInt16BE(at.maxp + 4) }, (_, g) => b.readUInt32BE(at.loca + g * 4 + 4) - b.readUInt32BE(at.loca + g * 4)); help.assert.ok(shapes.slice(1, 7).every((n) => n === 0), `the first six letters are still there: ${shapes}`); help.assert.ok(shapes.slice(7).filter((n) => n > 0).length >= 10);
    } },
    // nothing of a slanted f, a tail or a ring over a capital sticks out; a word parted at the end of a line is found; and it says where the word can still be read
    { do: async (page, help) => {
      await put(page, REDS); for (const [w, n] of [["fj\u017b\u00c5gf", 1], ["\u017b\u00c5gfj", 1]]) { await page.getByLabel("Words to black out").fill(w); await button(page, "Black out all").click(); await page.locator(".tl-note", { hasText: `Found ${n} time` }).waitFor(); await page.waitForTimeout(300); }
      await tapAt(page, 0.7, 0.55); await page.locator(".tl-note", { hasText: "no text here" }).waitFor(); // beside the words
      await page.getByLabel("Words to black out").fill("Quimby"); await button(page, "Black out all").click(); await page.locator(".tl-note", { hasText: "Found 3 times on 2 pages" }).waitFor();
      await button(page, "Next page").click(); await page.waitForTimeout(500); await page.locator(".pf-thing").first().focus(); await page.keyboard.press("Delete"); await button(page, "Black it out").click(); const r = await result(page, help);
      help.assert.match(await page.locator(".tl-answer").innerText(), /"Quimby" on page 2/); await button(page, "Page before").first().click(); await seen(page, 0, 0.5, 0.5); await page.waitForTimeout(500);
      const red = await page.locator(".tl-results .tl-pdf-page canvas").first().evaluate((c) => { const d = c.getContext("2d").getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 0; i < d.length; i += 4) if (d[i] - d[i + 1] > 60) n += 1; return n; }); help.assert.equal(red, 0); help.assert.equal((await help.words(r.bytes))[0], "");
    } },
    { files: ["three.pdf"], error: /Mark something first/ },
  ],
  "crop-pdf": [
    // what is wrong with the file is said once
    { do: async (page, help) => { await put(page, { name: "torn.pdf", mimeType: "application/pdf", buffer: Buffer.from("%PDF-1.7\n1 0 obj << /Type /Catalog >>\nendobj nothing more") }); await page.waitForTimeout(1200); help.assert.equal(await page.locator(".tl-note[data-kind=error]:visible").count(), 1); } },
    { files: ["three.pdf"], with: { left: "10", top: "20" }, check: async ([r], { pdf, assert }) => { const d = await pdf(r.bytes), b = d.getPage(0).getCropBox(); near(b.x, 28.35); near(b.y, 0); near(b.width, 595.28 - 28.35); near(b.height, 841.89 - 56.69); assert.equal(d.getPage(1).getCropBox().height < 792 - 56, true); } },
    // turned and cut in the file already: left is left as it is seen
    { files: [TURNED], with: { left: "10" }, check: async ([r]) => { const [t] = await at(r, "Sideways"), [o] = await places(TURNED.buffer); near(t.W, 300 - 28.35); near(t.x, o.x - 28.35); near(t.H, 400); } },
    // one.pdf has a box from 60, 60 to 180, 120 and "Page 1" at 60, 752
    { files: ["one.pdf"], with: { how: "white", gap: 5 }, check: async ([r], { pdf }) => { const b = (await pdf(r.bytes)).getPage(0).getCropBox(); near(b.x, 60 - 14.17, 2); near(b.y, 60 - 14.17, 2); near(b.x + b.width, 180 + 14.17, 2); near(b.y + b.height, 752 + 23.5 + 14.17, 3); } },
    { do: async (page, help) => { await put(page, help.file("one.pdf")); await page.locator(".pf-grip").first().waitFor(); await dragAt(page, [0.975, 0.98], [0.775, 0.88]); help.assert.equal(Number(await page.getByLabel("Right", { exact: true }).inputValue()) > 38, true); await page.waitForTimeout(400); const b = (await help.pdf((await result(page, help)).bytes)).getPage(0).getCropBox(); near(b.width, 595.28 * 0.8, 6); near(b.y, 841.89 * 0.1, 6); near(b.x, 0); } },
    { files: ["one.pdf"], with: { left: "300" }, error: /nothing of it would be left/ },
  ],
  "compare-pdfs": [
    { files: [BOOK, { ...BOOK, name: "same.pdf" }], check: (out, { assert }) => { assert.match(out.text, /none/); assert.match(out.text, /same in both/); } },
    { do: async (page, help) => { await put(page, REPORT, REPORT2); const a = page.locator(".tl-answer"); await a.waitFor(); help.assert.match(await a.innerText(), /1 of 4/); help.assert.match(await a.innerText(), /Page 2/); await page.getByText("Page 2 of 4").waitFor(); /* opens at the page that differs */ const s = page.locator(".tl-stage"); await s.getByText("Words added").waitFor(); help.assert.match(await s.innerText(), /taken out on this page\s+page\s+2,\s+Words added\s+sheet\s+7,/i); } },
    { files: ["three.pdf", "one.pdf"], check: (out, { assert }) => { assert.match(out.text, /2 of 3/); assert.match(out.text, /only in the first/); } },
    { files: ["one.pdf", "three.pdf", BOOK], error: /Two files/ },
  ],
  "pdf-bookmarks": [
    { do: async (page, help) => {
      await put(page, BOOK); const lines = page.getByLabel("Bookmarks", { exact: true }); await page.waitForFunction(() => /Endings/.test(document.querySelector("textarea").value)); help.assert.equal(await lines.inputValue(), "Beginnings | 1\n  A part of it | 2\nThe middle part | 3\nEndings | 5");
      await page.getByRole("button", { name: /^Page 6/ }).click(); await page.waitForFunction(() => / 6$/.test(document.querySelector("textarea").value)); await lines.fill(`${await lines.inputValue()}\n  Der Schlu\u00df | 6`); await page.waitForTimeout(400);
      help.assert.deepEqual(await outline((await result(page, help)).bytes), [["Beginnings", 1, [["A part of it", 2, []]]], ["The middle part", 3, []], ["Endings", 5, []], ["More of chapter 3.", 6, [["Der Schlu\u00df", 6, []]]]]);
    } },
    { do: async (page, help) => { await put(page, REPORT); await button(page, "Take the headings").click(); await page.locator(".tl-note", { hasText: "Found 2 headings" }).waitFor(); await page.waitForTimeout(400); help.assert.deepEqual(await outline((await result(page, help)).bytes), [["The old harbour", 1, [["How it began", 1, []]]]]); } },
    { do: async (page, help) => { await put(page, BOOK); await page.waitForFunction(() => /Endings/.test(document.querySelector("textarea").value)); const lines = page.getByLabel("Bookmarks", { exact: true }); await lines.fill("One | 1\nTwo"); await page.locator(".tl-note[data-kind=error]", { hasText: "Line 2 needs a title and a page" }).waitFor(); await lines.fill("One | 9"); await page.locator(".tl-note[data-kind=error]", { hasText: "there are 6 pages" }).waitFor(); void help; } },
  ],
};

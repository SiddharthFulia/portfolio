// Where the fonts, character tables and picture decoders of pdf.js are in our
// build: file name -> address. Loaded only when a PDF needs one of them (pdf.js).
const files = import.meta.glob(["../../../node_modules/pdfjs-dist/cmaps/*.bcmap", "../../../node_modules/pdfjs-dist/standard_fonts/*.{pfb,ttf}", "../../../node_modules/pdfjs-dist/wasm/{jbig2,openjpeg}.wasm"], { eager: true, query: "?url", import: "default" });

export default Object.fromEntries(Object.entries(files).map(([path, url]) => [path.split("/").pop(), url]));

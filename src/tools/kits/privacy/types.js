// What a file really is, by its first bytes and not by its name.
const at = (from, ...b) => (d) => b.every((x, i) => x === null || d[from + i] === x);
const word = (from, s) => at(from, ...[...s].map((c) => c.charCodeAt(0)));
const brand = (...names) => (d) => word(4, "ftyp")(d) && names.some((n) => word(8, n)(d));
// [test, what it is, endings that fit, what it is for]
const KINDS = [
  [at(0, 0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a), "PNG picture", "png apng"], [at(0, 0xff, 0xd8, 0xff), "JPEG picture", "jpg jpeg jfif jpe"], [word(0, "GIF8"), "GIF picture", "gif"],
  [(d) => word(0, "RIFF")(d) && word(8, "WEBP")(d), "WebP picture", "webp"], [brand("avif", "avis"), "AVIF picture", "avif"], [brand("heic", "heix", "hevc", "hevx", "mif1", "msf1"), "HEIC picture, as phones take them", "heic heif"],
  [(d) => word(0, "BM")(d) && d[6] === 0 && d[8] === 0, "BMP picture", "bmp dib"], [at(0, 0x49, 0x49, 0x2a, 0), "TIFF picture or camera raw file", "tif tiff dng nef cr2 arw orf"], [at(0, 0x4d, 0x4d, 0, 0x2a), "TIFF picture or camera raw file", "tif tiff dng nef"],
  [at(0, 0, 0, 1, 0), "Icon", "ico"], [at(0, 0, 0, 2, 0), "Mouse pointer", "cur"], [word(0, "8BPS"), "Photoshop picture", "psd psb"], [word(0, "gimp xcf"), "GIMP picture", "xcf"], [at(0, 0xff, 0x0a), "JPEG XL picture", "jxl"], [at(0, 0, 0, 0, 0x0c, 0x4a, 0x58, 0x4c, 0x20), "JPEG XL picture", "jxl"], [at(0, 0, 0, 0, 0x0c, 0x6a, 0x50, 0x20, 0x20), "JPEG 2000 picture", "jp2 j2k jpx"],
  [word(0, "%PDF"), "PDF document", "pdf ai"], [word(0, "%!PS"), "PostScript", "ps eps ai"], [word(0, "{\\rtf"), "RTF text", "rtf"], [at(0, 0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1), "Old Office document (Word, Excel, PowerPoint) or Outlook message", "doc xls ppt msg msi dot xlt pps mpp vsd"],
  [word(0, "SQLite format 3\0"), "SQLite database", "sqlite sqlite3 db db3 gpkg"],
  [brand("qt  "), "QuickTime film", "mov qt"], [brand("M4A ", "M4B "), "Sound in MP4 (AAC)", "m4a m4b"], [brand("3gp", "3g2"), "3GP film", "3gp 3g2"], [word(4, "ftyp"), "MP4 film", "mp4 m4v m4a mov"],
  [(d, text) => at(0, 0x1a, 0x45, 0xdf, 0xa3)(d) && text.slice(0, 200).includes("webm"), "WebM film", "webm"], [at(0, 0x1a, 0x45, 0xdf, 0xa3), "Matroska film", "mkv mka mk3d"], [(d) => word(0, "RIFF")(d) && word(8, "AVI ")(d), "AVI film", "avi"], [word(0, "FLV"), "Flash film", "flv"], [at(0, 0, 0, 1, 0xba), "MPEG film", "mpg mpeg vob"], [at(0, 0x30, 0x26, 0xb2, 0x75, 0x8e, 0x66, 0xcf, 0x11), "Windows Media", "wmv wma asf"],
  [(d) => word(0, "RIFF")(d) && word(8, "WAVE")(d), "WAV sound", "wav"], [word(0, "ID3"), "MP3 sound", "mp3"], [word(0, "fLaC"), "FLAC sound", "flac"], [(d, text) => word(0, "OggS")(d) && text.slice(0, 80).includes("OpusHead"), "Opus sound", "opus ogg oga"], [word(0, "OggS"), "Ogg sound or film", "ogg oga ogv spx"], [word(0, "MThd"), "MIDI notes", "mid midi"], [(d) => word(0, "FORM")(d) && word(8, "AIF")(d), "AIFF sound", "aif aiff aifc"], [word(0, "#!AMR"), "AMR voice message", "amr"], [(d) => d[0] === 0xff && (d[1] & 0xf6) === 0xf0, "AAC sound", "aac"], [(d) => d[0] === 0xff && (d[1] & 0xe6) === 0xe2 && (d[2] & 0xf0) !== 0xf0, "MP3 sound", "mp3"],
  [at(0, 0x1f, 0x8b), "gzip archive", "gz tgz svgz emz"], [word(0, "Rar!"), "RAR archive", "rar cbr"], [at(0, 0x37, 0x7a, 0xbc, 0xaf, 0x27, 0x1c), "7z archive", "7z"], [word(0, "BZh"), "bzip2 archive", "bz2 tbz2"], [at(0, 0xfd, 0x37, 0x7a, 0x58, 0x5a, 0), "XZ archive", "xz txz"], [at(0, 0x28, 0xb5, 0x2f, 0xfd), "Zstandard archive", "zst"], [word(257, "ustar"), "TAR archive", "tar"], [word(0, "MSCF"), "Windows cabinet", "cab"], [word(0, "LOCKED\x01"), "File locked with a password on this page", "locked"],
  [word(0x8001, "CD001"), "Disc image", "iso"], [word(0, "wOF2"), "Web font (WOFF2)", "woff2"], [word(0, "wOFF"), "Web font (WOFF)", "woff"], [word(0, "OTTO"), "Font (OpenType)", "otf"], [at(0, 0, 1, 0, 0, 0), "Font (TrueType)", "ttf"], [word(0, "ttcf"), "Several fonts in one", "ttc"],
  [word(0, "MZ"), "Program for Windows", "exe dll sys scr com ocx cpl", true], [at(0, 0x7f, 0x45, 0x4c, 0x46), "Program for Linux", "so bin elf o", true], [(d) => [[0xcf, 0xfa, 0xed, 0xfe], [0xce, 0xfa, 0xed, 0xfe]].some((m) => at(0, ...m)(d)), "Program for the Mac", "dylib bundle", true], [(d) => at(0, 0xca, 0xfe, 0xba, 0xbe)(d) && d[6] === 0 && d[7] > 40, "Java class", "class", true], [at(0, 0x4c, 0, 0, 0, 1, 0x14, 2, 0), "Windows shortcut", "lnk", true], [at(0, 0, 0x61, 0x73, 0x6d), "WebAssembly", "wasm", true],
  [word(0, "glTF"), "3D model (GLB)", "glb"], [word(0, "-----BEGIN PGP"), "PGP message or key", "asc pgp gpg"], [word(0, "-----BEGIN "), "Key or certificate", "pem crt cer key csr pub"], [word(0, "BEGIN:VCALENDAR"), "Calendar dates", "ics ical"], [word(0, "BEGIN:VCARD"), "Address card", "vcf"], [word(0, "!BDN"), "Outlook mailbox", "pst ost"], [word(0, "PAR1"), "Parquet table", "parquet"], [word(0, "regf"), "Windows registry", "dat hve"],
];
const ZIPS = [[/^word\//, "Word document", "docx docm dotx"], [/^xl\//, "Excel workbook", "xlsx xlsm xltx xlsb"], [/^ppt\//, "PowerPoint slides", "pptx pptm ppsx potx"], [/^AndroidManifest\.xml$/, "Android app", "apk"], [/^Payload\/[^/]+\.app\//, "iPhone app", "ipa"], [/^META-INF\/MANIFEST\.MF$/, "Java program", "jar war"], [/^visio\//, "Visio drawing", "vsdx"], [/^3D\/.*\.model$/i, "3D model (3MF)", "3mf"], [/^doc\.kml$|\.kml$/, "Map (KMZ)", "kmz"]];
const MIMES = { "application/epub+zip": ["E-book (EPUB)", "epub"], "application/vnd.oasis.opendocument.text": ["OpenDocument text", "odt"], "application/vnd.oasis.opendocument.spreadsheet": ["OpenDocument table", "ods"], "application/vnd.oasis.opendocument.presentation": ["OpenDocument slides", "odp"], "application/vnd.oasis.opendocument.graphics": ["OpenDocument drawing", "odg"] };
const TEXTS = [[/^\s*<svg[\s>]|^\s*<\?xml[^>]*>\s*(<!--[^]*?-->\s*)?(<!DOCTYPE svg[^>]*>\s*)?<svg[\s>]/i, "SVG drawing", "svg"], [/^\s*(<!--[^]*?-->\s*)*<(!doctype html|html|head|body)\b/i, "Web page", "html htm xhtml mhtml"], [/^\s*<\?xml/i, "XML", "xml svg gpx kml rss xsd xsl plist opf ncx xaml"], [/^#!/, "Script", "sh py rb pl js bash zsh"], [/^(Received|Return-Path|Delivered-To|From|MIME-Version|Message-ID): /i, "Email", "eml mht"], [/^diff --git |^--- .*\n\+\+\+ /, "Patch", "patch diff"], [/^WEBVTT/, "Subtitles", "vtt"], [/^\d+\r?\n\d\d:\d\d:\d\d,\d{3} --> /, "Subtitles", "srt"]];

/** { what, endings: [...], program } from the first bytes, the names inside a ZIP and the size. */
export function lookAtFile(d, { size = d.length, inside, mime } = {}) {
  if (!size) return { what: "Empty file", endings: [] };
  const text = Array.from(d.subarray(0, 300), (b) => String.fromCharCode(b)).join("");
  if (word(0, "PK\x03\x04")(d) || word(0, "PK\x05\x06")(d)) {
    if (MIMES[mime]) return { what: MIMES[mime][0], endings: MIMES[mime][1].split(" ") };
    const z = ZIPS.find(([r]) => inside?.some((n) => r.test(n)));
    return z ? { what: z[1], endings: z[2].split(" "), program: /app|program/.test(z[1]) } : { what: "ZIP archive", endings: ["zip", "cbz"] };
  }
  const hit = KINDS.find(([test]) => test(d, text));
  if (hit) return { what: hit[1], endings: hit[2].split(" "), program: !!hit[3] };
  // text: no zero bytes, and it can be read
  const utf16 = (d[0] === 0xff && d[1] === 0xfe) || (d[0] === 0xfe && d[1] === 0xff);
  if (utf16) return { what: "Text (UTF-16)", endings: null };
  const some = d.subarray(0, 4096);
  if (some.every((b) => b >= 32 || (b >= 7 && b <= 13) || b === 27)) {
    let utf8 = true; try { new TextDecoder("utf-8", { fatal: true }).decode(some, { stream: true }); } catch { utf8 = false; }
    const s = utf8 ? new TextDecoder().decode(some) : text, t = TEXTS.find(([r]) => r.test(s));
    if (t) return { what: t[1], endings: t[2].split(" "), program: t[1] === "Script" };
    const short = s.trimStart();
    if (/^[[{]/.test(short) && /["\]}\d]/.test(short[1] ?? "") | /^[[{]\s*["[{\d\]}-]/.test(short)) return { what: "JSON", endings: "json geojson ipynb map webmanifest har txt topojson jsonl ndjson log".split(" ") };
    return { what: utf8 ? (some.some((b) => b > 127) ? "Text (UTF-8)" : "Text") : "Text in an old encoding", endings: null };
  }
  return { what: "", endings: null };
}

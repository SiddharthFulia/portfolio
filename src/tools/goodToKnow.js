// What is true for one tool and can't be read from its code: limits, and what is
// different for a format when several tools share one kit. Whole sentences, checked
// against the kit. Leave a tool out when there is nothing to say.
//
// The build puts them under "Good to know" below the tool, together with what the
// kit says itself (scripts/tool-notes.mjs). The app loads them with the tool and
// never imports this file.
const CLEAR = "JPG has no see-through parts. They are filled with the colour you choose, white at first.";
const FIRST = "Of an animation only the first picture is saved.";

export default {
  "convert-image": [FIRST, "HEIC photos from an iPhone open in Safari only. In another browser, save them as JPG on the phone first."],
  "jpg-to-png": ["A PNG keeps every pixel, so a photo gets several times larger than it was as a JPG. What the JPG has lost already does not come back.", "It is worth it for pictures you want to edit and save again and again: a PNG doesn't get worse."],
  "png-to-jpg": [CLEAR, "Photos get much smaller. Screenshots and drawings get soft edges around letters and lines, so those are better off as PNG."],
  "webp-to-jpg": [CLEAR, FIRST, "Both formats leave something out. At 90% you won't see it, but keep the WebP if you want to go on editing."],
  "webp-to-png": ["The PNG is larger than the WebP was, because nothing is left out of it.", FIRST],
  "avif-to-jpg": [CLEAR, "The browser opens the AVIF, so it has to be an up to date one. The JPG is often larger than the AVIF was."],
  "image-to-webp": ["Every current browser shows WebP. Safari can't write it, so there you need Chrome, Edge or Firefox for this tool.", FIRST],
  "png-to-ico": ["The four sizes in the file are 16, 32, 48 and 256 pixels. A picture that is not square gets see-through edges.", "Begin with 256 pixels or more. At 16 pixels only a simple shape is still readable."],
  "pdf-to-jpg": ["JPG is right for pages with photos. For pages of small text, PNG keeps the edges of the letters sharp."],
  "pdf-to-png": ["PNG leaves nothing out, so there is no quality to choose and pages with photos get large.", "With a see-through background only the letters and pictures of the page are left. That works as long as the PDF has no white area of its own."],
  "jpg-to-pdf": ["An upright JPG of up to 2,500 pixels goes into the PDF as it is, without any loss. Larger ones are made smaller first, unless you switch that off."],
  "scan-to-pdf": ["Every photo is cleaned first: shadows go and the paper becomes white. Switch it off for pages with photos on them.", "The edges of the paper are not cut off. Crop the photo first when a lot of table is around it."],
  "webm-to-mp4": ["A WebM can have a see-through background, an MP4 can't."],
  "m4a-to-mp3": ["An M4A has left something out already, and an MP3 leaves out a little more. Take 192 or higher for music, 96 is enough for a voice."],
  "wav-to-mp3": ["A minute of music in CD quality is about 10 MB as WAV and 1.4 MB as MP3 at 192.", "An MP3 can't be turned back into the exact recording, so keep the WAV if you want to edit it later."],
  "convert-audio": ["WAV and FLAC keep all of the sound. MP3, M4A and OGG leave out what is hard to hear and are many times smaller.", "From a small format to WAV or FLAC the file grows, but it doesn't sound better."],
  "decrypt-text": ["It opens what Encrypt a text on this site has locked, with AES-256. Without the right password nobody can open it, and a lost password can't be found again."],
  "emi-calculator": ["Numbers are written in lakh and crore. The setting for large numbers changes that."],
};

export default [
  // Smaller, larger, another format
  { slug: "compress-image", name: "Compress an image", short: "Shrink a photo", about: "Make photos lighter, by quality or down to a file size, and see the difference.", kit: "image/convert", words: "smaller reduce size kb mb optimise photo shrink", takes: ["image"], star: true },

  // Shape
  { slug: "crop-image", name: "Crop an image", short: "Crop", about: "Drag the corners, pick a shape or type exact pixels. Works well with a finger too.", kit: "image/shape", words: "cut trim aspect ratio square selection clip photo picture 16:9", takes: ["image"], star: true },
  { slug: "rotate-image", name: "Rotate and straighten a picture", about: "Quarter turns, or a crooked horizon made level to a tenth of a degree.", kit: "image/shape", words: "turn tilt horizon degrees angle level sideways", takes: ["image"] },
  { slug: "flip-image", name: "Flip a picture", about: "Left and right or top and bottom change places. Undoes mirrored selfies.", kit: "image/shape", words: "mirror reverse reflect horizontal vertical selfie", takes: ["image"] },
  { slug: "straighten-page", name: "Straighten a photo of a page", about: "Put four points on its corners: a sheet, a whiteboard or a sign becomes flat and clean.", kit: "image/shape", words: "scan document perspective correction keystone whiteboard receipt skew deskew camscanner", takes: ["image"], star: true, short: "Scan a page" },
  { slug: "clean-scan", name: "Clean up a photo of a document", about: "White paper and dark words: shadows, yellow light and grey corners go away.", kit: "image/shape", words: "scan whiten background shadow remove document paper notes receipt homework", takes: ["image"] },
  { slug: "circle-crop", name: "Crop a picture to a circle", about: "Round profile pictures with see-through corners and a ring in your colour.", kit: "image/shape", words: "round avatar profile picture pfp circular ring border", takes: ["image"] },
  { slug: "shape-crop", name: "Cut a picture into a shape", about: "A heart, a star, a hexagon and more, with everything around it see-through.", kit: "image/shape", words: "heart star hexagon diamond flower blob squircle mask cutout", takes: ["image"] },
  { slug: "round-corners", name: "Round the corners of a picture", about: "Any roundness, all corners or only some, on nothing or on a colour.", kit: "image/shape", words: "rounded corner radius border transparent", takes: ["image"] },
  { slug: "frame-image", name: "Put a frame around a picture", about: "A line, a white mount, wood, film or an instant photo with your words under it.", kit: "image/frame", words: "border polaroid passe partout mat photo frame edge wooden", takes: ["image"] },
  { slug: "pad-image", name: "Fit a picture without cropping", about: "Square, story or banner shape with the whole picture in it, on a blur of itself or a colour.", kit: "image/frame", words: "square fit instagram no crop padding background blur extend canvas aspect ratio story", takes: ["image"] },
  { slug: "trim-image", name: "Trim empty edges", about: "Finds the white, black or see-through edge around a logo or scan and cuts it off.", kit: "image/frame", words: "autocrop auto crop whitespace margin remove white border transparent logo", takes: ["image"] },
  { slug: "split-image", name: "Split an image into tiles", about: "Rows and columns of equal pieces, for a grid of nine posts, a poster or a puzzle.", kit: "image/frame", words: "grid 3x3 instagram nine cut slice parts pieces", takes: ["image"] },
  { slug: "carousel-split", name: "Cut a wide photo into swipe slides", about: "A panorama becomes slides that join without a seam when somebody swipes.", kit: "image/frame", words: "carousel instagram panorama seamless slice swipe post", takes: ["image"], also: ["social"] },

  // Light and colour
  { slug: "adjust-photo", name: "Brighten and adjust a photo", about: "Light, contrast, colour, warmth and sharpness on sliders, with before and after.", kit: "image/look", words: "brightness contrast saturation exposure shadows highlights edit enhance correct dark", takes: ["image"] },
  { slug: "photo-filters", name: "Photo filters", short: "Filters", about: "Fourteen moods from old film to polar light, shown on your own picture.", kit: "image/look", words: "effects vintage retro looks presets aesthetic mood", takes: ["image"], star: true },
  { slug: "black-and-white", name: "Black and white photo", about: "Choose how light each colour becomes, as with filters on a camera. With sepia and grain.", kit: "image/look", words: "grayscale greyscale monochrome gray grey sepia desaturate", takes: ["image"] },
  { slug: "duotone-image", name: "Duotone in two colours", about: "Dark parts in one colour, bright parts in another. Eight pairs or your own.", kit: "image/look", words: "two tone gradient map spotify poster colour", takes: ["image"] },
  { slug: "invert-colors", name: "Invert the colours of a picture", about: "A negative of everything, of the light only, or a film negative turned into a photo.", kit: "image/look", words: "negative reverse opposite dark mode film scan flip colors", takes: ["image"] },
  { slug: "two-colors", name: "Pure black and white picture", about: "Only two colours, no greys: for stamps, stencils, signatures and prints.", kit: "image/look", words: "threshold binary bitmap stencil bw monochrome posterize", takes: ["image"] },
  { slug: "film-look", name: "Grain, vignette and light leaks", about: "What old cameras did to a photo: grain, dark corners, faded blacks and stray light.", kit: "image/look", words: "film analog vintage noise dust retro analogue faded", takes: ["image"] },
  { slug: "blur-image", name: "Blur a picture or its background", about: "Soften everything, or all but one place you drag to. Also makes streets look like models.", kit: "image/look", words: "gaussian blur bokeh tilt shift miniature portrait depth focus backdrop", takes: ["image"] },
  { slug: "sharpen-image", name: "Sharpen a photo", about: "Clearer edges without making the noise in skies and skin worse.", kit: "image/look", words: "unsharp mask crisp clear blurry fix focus", takes: ["image"] },

  // Words on pictures
  { slug: "text-on-image", name: "Add text to a photo", about: "Drag words to their place, with outline, shadow, glow or a label. As many as you like.", kit: "image/words", words: "write caption title quote overlay lettering font", takes: ["image"] },
  { slug: "meme-maker", name: "Meme maker", about: "Big white letters with a black edge, or a white bar above the picture. Drag them anywhere.", kit: "image/words", words: "funny caption impact top bottom text joke template", takes: ["image"], star: true },
  { slug: "watermark-image", name: "Watermark a photo", about: "Your name or logo in a corner or all over, on one picture or hundreds at once.", kit: "image/words", words: "copyright protect logo stamp signature batch overlay", takes: ["image"] },
  { slug: "date-stamp", name: "Put the date on a photo", about: "The day it was taken, in orange numbers like old cameras or written out. Reads it from the photo.", kit: "image/words", words: "timestamp taken exif retro camera day time stamp", takes: ["image"] },
  { slug: "blur-areas", name: "Blur out parts of a picture", short: "Hide faces and names", about: "Draw a box over faces, names or numbers: blurred, in pixels or solid.", kit: "image/hide", words: "censor redact hide face number plate pixelate cover black bar anonymise privacy", takes: ["image"], star: true },

  // Colours of a picture
  { slug: "replace-color", name: "Change one colour in a picture", about: "Press the red car and make it blue. Folds, light and shadow stay.", kit: "image/colour", words: "replace swap recolor recolour change hue paint", takes: ["image"] },
  { slug: "transparent-background", name: "Make a background transparent", about: "Press the plain colour behind a logo or drawing and it is gone, with clean edges.", kit: "image/colour", words: "remove white background png cutout alpha magic wand logo see-through", takes: ["image"] },
  { slug: "color-picker-image", name: "Pick a colour from a picture", about: "A loupe shows single pixels. Codes for the web, design and print, and a list of what you kept.", kit: "image/colour", words: "eyedropper hex rgb hsl cmyk find colour code dropper", takes: ["image"], also: ["design"] },
  { slug: "image-palette", name: "Colour palette from a picture", about: "The two to twelve colours that make a photo, with their share, codes and a card to save.", kit: "image/colour", words: "extract dominant colors scheme hex swatches main", takes: ["image"], also: ["design"] },
  { slug: "image-histogram", name: "Histogram of a photo", about: "Shows whether shadows or bright parts have lost their detail, and says it in words.", kit: "image/colour", words: "exposure levels brightness distribution rgb clipping", takes: ["image"] },

  // Made into art
  { slug: "pixelate-image", name: "Pixel art from a photo", about: "Big square pixels, also in the few colours of old games. Saves small sprites as well.", kit: "image/art", words: "pixelate retro game sprite 8 bit mosaic dither", takes: ["image"] },
  { slug: "halftone-image", name: "Halftone dots", about: "A photo as printed dots, squares or lines, in one ink or in four.", kit: "image/art", words: "newspaper comic pop art print cmyk screen raster engraving", takes: ["image"] },
  { slug: "low-poly", name: "Low poly picture", about: "A photo built from triangles that follow its outlines. Saves as SVG too.", kit: "image/art", words: "polygon triangles geometric vector delaunay wallpaper", takes: ["image"] },
  { slug: "pencil-sketch", name: "Photo to pencil sketch", about: "Pencil, charcoal, hatching or coloured pencils from any photo.", kit: "image/art", words: "drawing draw line art cartoon crayon", takes: ["image"] },
  { slug: "coloring-page", name: "Colouring page from a photo", about: "Clean black outlines on white, ready to print and colour in.", kit: "image/art", words: "coloring book kids outline line art print trace", takes: ["image"] },
  { slug: "painting-effect", name: "Photo to painting", about: "Oil, gouache or fresco: brush strokes that follow the shapes.", kit: "image/art", words: "oil paint watercolor canvas art kuwahara", takes: ["image"] },
  { slug: "glitch-image", name: "Glitch a picture", about: "Torn lines, colours that slip apart and an old screen over it.", kit: "image/art", words: "vhs rgb shift distort broken cyberpunk vaporwave", takes: ["image"] },
  { slug: "kaleidoscope", name: "Kaleidoscope from a photo", about: "Three to twenty four mirrors turn any picture into a star. Drag where they meet.", kit: "image/art", words: "mandala mirror pattern symmetry wallpaper", takes: ["image"] },
  { slug: "ascii-art", name: "Picture to ASCII art", about: "A photo made of letters, as text to paste, as a picture or as a web page in colour.", kit: "image/art", words: "text art letters characters braille terminal", takes: ["image"], also: ["text"] },
  { slug: "stitch-pattern", name: "Cross stitch pattern from a photo", about: "A chart with signs, the colours to buy and how many stitches of each.", kit: "image/art", words: "embroidery beads perler knitting mosaic chart grid craft", takes: ["image"] },

  // Another format
  { slug: "convert-image", name: "Convert an image", short: "Convert pictures", about: "JPG, PNG, WebP, GIF, BMP, TIFF and ICO from anything the browser can open, many at once.", kit: "image/convert", words: "format change avif heic jpg jpeg png webp gif bmp tiff ico transform batch", takes: ["image"], star: true },
  { slug: "jpg-to-png", name: "JPG to PNG", about: "Turns photos into PNG without any further loss, one or a hundred.", kit: "image/convert#convertImage", words: "jpeg convert change format lossless", takes: ["image"], preset: { to: "png" } },
  { slug: "png-to-jpg", name: "PNG to JPG", about: "Smaller files for mail and forms. You choose the colour behind see-through parts.", kit: "image/convert#convertImage", words: "jpeg convert change format smaller", takes: ["image"], preset: { to: "jpeg" } },
  { slug: "webp-to-jpg", name: "WebP to JPG", about: "For programs that can't open pictures saved from websites.", kit: "image/convert#convertImage", words: "convert change format jpeg web open", takes: ["image"], preset: { to: "jpeg" } },
  { slug: "webp-to-png", name: "WebP to PNG", about: "Keeps see-through parts and every pixel as it is.", kit: "image/convert#convertImage", words: "convert change format transparent", takes: ["image"], preset: { to: "png" } },
  { slug: "avif-to-jpg", name: "AVIF to JPG", about: "Opens the newest picture format and saves it so that every program can read it.", kit: "image/convert#convertImage", words: "convert change format jpeg open", takes: ["image"], preset: { to: "jpeg" } },
  { slug: "image-to-webp", name: "Image to WebP", about: "About a third smaller than JPG at the same quality, for faster websites.", kit: "image/convert#convertImage", words: "convert jpg png change format web speed optimise", takes: ["image"], preset: { to: "webp", quality: 80 } },
  { slug: "png-to-ico", name: "PNG to ICO", about: "One icon file with four sizes in it, for Windows and websites.", kit: "image/convert#convertImage", words: "favicon icon convert windows exe shortcut", takes: ["image"], preset: { to: "ico" } },
  { slug: "svg-to-png", name: "SVG to PNG", about: "Drawn anew at the width you want, so it is sharp at any size.", kit: "image/convert", words: "vector convert export jpg webp raster rasterize", takes: ["svg"] },
  { slug: "image-to-base64", name: "Image to Base64", about: "As a data address, a line of CSS or an HTML tag, and how much longer it gets.", kit: "image/convert", words: "encode data uri url inline embed text", takes: ["image"], also: ["code"] },
  { slug: "base64-to-image", name: "Base64 to image", about: "Paste the text, see the picture and save it. Finds it inside HTML and CSS too.", kit: "image/convert", words: "decode data uri url show view text picture", also: ["code"] },

  // Another size
  { slug: "resize-image", name: "Resize an image", short: "Resize", about: "In pixels, percent or by the longest side, with cutting, edges or stretching. Many at once.", kit: "image/convert", words: "scale dimensions width height smaller larger enlarge pixels batch change size", takes: ["image"], star: true },
  { slug: "responsive-images", name: "Pictures in several sizes for a website", about: "All widths at once and the HTML with srcset that lets each screen load the right one.", kit: "image/convert", words: "srcset responsive sizes img html thumbnails breakpoints", takes: ["image"], also: ["code"] },
  { slug: "set-dpi", name: "Change the DPI of a picture", about: "Writes 300 dpi or any number into the file. Not one pixel changes.", kit: "image/convert#setDpiTool", words: "resolution print dots per inch 300dpi ppi convert", takes: ["image"] },
  { slug: "print-size", name: "Print size and pixels", about: "How large a photo can be printed and how many pixels a poster needs, paper by paper.", kit: "image/paper", words: "dpi calculator cm inch resolution megapixel poster a4 photo" },

  // What is in the file
  { slug: "read-metadata", name: "Read photo metadata", short: "See photo data", about: "Camera, settings, date and the place on a map: all a photo tells about itself and about you.", kit: "image/info", words: "exif gps location viewer camera iptc xmp info data where taken", takes: ["image"], also: ["privacy"], star: true },
  { slug: "remove-metadata", name: "Remove metadata from photos", about: "Takes out place, date, camera and hidden films without touching a single pixel.", kit: "image/info", words: "exif strip clean gps location privacy delete anonymous", takes: ["image"], also: ["privacy"] },
  { slug: "edit-metadata", name: "Write copyright and date into a photo", about: "Your name, a description or the right date, written into the file. The camera's notes stay.", kit: "image/info", words: "exif edit change author artist timestamp caption metadata", takes: ["image"] },
  { slug: "compare-images", name: "Compare two pictures", about: "A slider, a fade, or every changed pixel in red with how much of the picture it is.", kit: "image/info", words: "diff difference before after overlay spot screenshot visual", takes: ["image"] },
  { slug: "similar-images", name: "Find duplicate pictures", about: "Finds copies in other sizes and formats among hundreds, and says which one to keep.", kit: "image/info", words: "similar double copies same dedupe clean up photos", takes: ["image"], also: ["privacy"] },

  // Several in one
  { slug: "combine-images", name: "Join pictures side by side", short: "Join pictures", about: "Next to each other or below each other, brought to the same height, with words on them.", kit: "image/join", words: "merge combine stitch before after two photos together append vertical horizontal", star: true },
  { slug: "collage-maker", name: "Collage maker", about: "Two to thirty photos in one picture. Drag each into place, choose from layouts that fit the number.", kit: "image/join", words: "photo grid mosaic layout instagram montage", star: true },
  { slug: "sprite-sheet", name: "Sprite sheet maker", about: "Packs small pictures into one and writes the CSS or the JSON for games.", kit: "image/join", words: "sprites texture atlas css pack icons game", also: ["code"] },

  // Moving pictures
  { slug: "gif-maker", name: "GIF maker", about: "Turns photos into an animation, with fades, a pace of your choice and a live preview.", kit: "image/film", words: "animated gif create animation slideshow images photos to gif", star: true },
  { slug: "gif-to-frames", name: "GIF to pictures", about: "Every single picture of an animation as PNG, or all of them on one sheet.", kit: "image/film", words: "split extract frames animated webp png apart", takes: ["image"] },
  { slug: "edit-gif", name: "Change a GIF", about: "Faster, slower, backwards, shorter or smaller. A new speed alone leaves every pixel untouched.", kit: "image/film", words: "speed up slow down reverse loop resize trim cut compress animated", takes: ["image"] },

  // Icons
  { slug: "favicon-maker", name: "Favicon maker", about: "From letters or a picture: the ICO, all PNG sizes, the manifest and the lines for your page.", kit: "image/icons", words: "favicon generator ico website icon apple touch pwa manifest", also: ["code", "design"], star: true },
  { slug: "app-icon-set", name: "App icons in every size", about: "One picture becomes the full sets for iPhone, iPad and Android, sorted into the right folders.", kit: "image/icons", words: "ios android xcode launcher mipmap appiconset play store adaptive", takes: ["image"], also: ["code"] },

  // For a purpose
  { slug: "screenshot-frame", name: "Screenshot in a frame", short: "Frame a screenshot", about: "A browser window or a phone around it, on a soft background, ready to post.", kit: "image/mock", words: "mockup beautify device browser window gradient tweet share product shadow", takes: ["image"], also: ["design", "social"], star: true },
  { slug: "passport-photo", name: "Passport photo sheet", short: "Passport photos", about: "Lines show where head and chin belong. Fills a 10 × 15 cm print with as many as fit.", kit: "image/mock", words: "passport visa id photo size 35x45 2x2 print biometric pan aadhaar crop", takes: ["image"], star: true },
  { slug: "placeholder-image", name: "Placeholder picture", about: "Any size with the numbers on it, as a file or as one line of HTML that needs no file.", kit: "image/mock", words: "dummy image generator lorem mock size svg", also: ["code"] },

  // By hand
  { slug: "signature-pad", name: "Draw your signature", short: "Signature", about: "Sign with a finger, a pen or the mouse and get it see-through, ready for any document.", kit: "image/pad", words: "sign signature transparent png svg handwritten autograph", secret: true, also: ["business", "pdf"], star: true },
  { slug: "drawing-pad", name: "Drawing pad", about: "Pens like ink, an eraser, steps back and a mirror for faces and patterns.", kit: "image/pad", words: "paint draw sketch doodle canvas whiteboard mandala", also: ["design"] },

  // Drawings made of lines
  { slug: "optimize-svg", name: "Make an SVG smaller", short: "Shrink an SVG", about: "Shorter paths and nothing superfluous, and a count of the pixels that came out different.", kit: "image/vector", words: "svg optimizer minify compress clean svgo reduce", takes: ["svg"], also: ["code"] },
  { slug: "svg-viewer", name: "SVG viewer", about: "See the drawing next to its text, change its colours and save it as SVG, PNG or JPG.", kit: "image/vector", words: "open show edit recolor preview code svg editor", takes: ["svg"], also: ["code", "design"] },

  // Elsewhere on this site
  { slug: "ai-image", name: "Enlarge, repair and cut out with AI", short: "AI photo tools", about: "Sharper and larger photos, old ones restored, backgrounds removed. In the AI studio of this site.", words: "upscale enhance restore colorize remove background unblur face photo", to: "/ai/image" },
  { slug: "image-to-text", name: "Text and things in a picture", short: "Read a picture", about: "Reads out the text, finds faces and says what is on a photo. In the vision lab of this site.", words: "ocr extract text recognition object detection face scan", to: "/ai/vision", also: ["text"] },
];

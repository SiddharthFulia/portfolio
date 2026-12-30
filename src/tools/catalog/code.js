// code: what is on this shelf of /tools. Fields are explained in ../registry.js.
export default [
  // Encode and decode
  { slug: "base64", name: "Base64 encode and decode", short: "Base64", about: "Text to Base64 and back, also safe for addresses and with the line breaks of mail.", kit: "code/encode", words: "encoder decoder data url atob btoa rfc 4648", takes: ["text"], star: true },
  { slug: "url-encode", name: "URL encode and decode", about: "Percent signs in and out, for one value, a form field or a whole address.", kit: "code/encode", words: "percent encoding uri component query string escape" },
  { slug: "html-entities", name: "HTML entities", about: "Escape text for HTML, or turn &amp; and &eacute; back into letters.", kit: "code/encode", words: "escape unescape ampersand special characters encode decode" },
  { slug: "hex-encode", name: "Text to hex and binary", about: "The bytes of a text in hex, binary, decimal or octal, and the way back.", kit: "code/encode", words: "bytes ascii hexadecimal decode encode utf-8" },
  { slug: "unicode-escape", name: "Unicode escapes", about: "Write é as \\u00e9, the way JavaScript, Python, CSS or HTML want it, and read it again.", kit: "code/encode", words: "unescape backslash u codepoint" },
  { slug: "base32", name: "Base32 encode and decode", about: "Standard, hex and Crockford alphabets, both ways.", kit: "code/encode", words: "rfc 4648 crockford totp secret" },
  { slug: "base58", name: "Base58 encode and decode", about: "The alphabet of Bitcoin addresses, for text or for hex.", kit: "code/encode", words: "bitcoin wallet address ipfs" },
  { slug: "quoted-printable", name: "Quoted-printable", about: "Read the =C3=BC of a mail source and its encoded subject lines, or write them.", kit: "code/encode", words: "email mime decode encode subject rfc 2047 utf-8 q" },
  { slug: "punycode", name: "Punycode domain names", about: "xn-- names and the letters behind them, with a warning when alphabets are mixed.", kit: "code/encode", words: "idn internationalized domain converter xn homograph phishing umlaut" },
  { slug: "string-escape", name: "Text to a string in code", about: "Quotes, backslashes and line ends escaped for 17 languages, from JSON to PowerShell.", kit: "code/strings", words: "escape string literal quote json java python csharp sql shell regex" },
  { slug: "string-unescape", name: "Unescape a string", about: "Turn \\n, \\u00e9 and doubled quotes from source code or a log into plain text.", kit: "code/strings", words: "json stringify remove backslashes literal to text" },
  { slug: "character-inspector", name: "Unicode inspector", about: "Every character of a text with its name, code point and bytes, also the invisible ones.", kit: "code/chars", words: "code point utf-8 bytes hidden zero width what character is this" },
  { slug: "special-characters", name: "Special characters to copy", about: "900 arrows, signs, fractions and box lines by name, with their code for HTML and CSS.", kit: "code/tables", words: "symbols unicode table copy paste arrows checkmark euro greek html code" },
  { slug: "ascii-table", name: "ASCII table", about: "All 128 characters with their number in decimal, hex, octal and binary.", kit: "code/tables", words: "chart codes control characters decimal hex" },
  // Tokens and signatures
  { slug: "jwt-reader", name: "JWT decoder", short: "Read a JWT", about: "What a JSON web token says, when it ends, and whether its signature is right.", kit: "code/tokens", words: "json web token verify jwt.io debugger bearer hs256 rs256 claims", secret: true, star: true },
  { slug: "jwt-maker", name: "Make a JWT", about: "A signed token for testing, with your own content and an end date.", kit: "code/tokens", words: "json web token generator encode sign hs256", secret: true },
  { slug: "webhook-signature", name: "Check a webhook signature", about: "Does it really come from GitHub, Stripe, Slack or Shopify? Compare the HMAC.", kit: "code/tokens", words: "hmac sha256 verify x-hub-signature secret payload", secret: true },
  { slug: "basic-auth", name: "Basic auth header", about: "Name and password as an Authorization header, ready for curl and fetch.", kit: "code/tokens", words: "authorization http authentication generator base64", secret: true },
  // Small things made of code
  { slug: "snippet-maker", name: "Code snippet for an editor", about: "Your code as a snippet for VS Code, Sublime Text or JetBrains, with places to fill in.", kit: "code/strings", words: "vscode generator live template user snippets" },
  { slug: "bookmarklet-maker", name: "Bookmarklet maker", about: "Pack a piece of JavaScript into a bookmark that runs on any page.", kit: "code/strings", words: "javascript bookmark generator" },
  // Format, shrink, convert
  { slug: "format-html", name: "HTML formatter", about: "Clean lines and indents, only where a browser ignores the space, so the page looks the same.", kit: "code/format", words: "beautify pretty print indent tidy prettier" },
  { slug: "minify-html", name: "HTML minifier", about: "Takes out comments and the spaces nobody sees. Nothing else is touched.", kit: "code/format", words: "compress shrink smaller" },
  { slug: "format-css", name: "CSS formatter", about: "One declaration a line, one selector a line, without changing a single value.", kit: "code/format", words: "beautify pretty print indent tidy stylesheet scss" },
  { slug: "minify-css", name: "CSS minifier", about: "The same rules in fewer bytes: spaces, comments and last semicolons go.", kit: "code/format", words: "compress shrink smaller stylesheet" },
  { slug: "format-xml", name: "XML formatter and checker", about: "Indents XML, RSS, SVG or SOAP, or shrinks it, and names the line of the first mistake.", kit: "code/format", words: "beautify pretty print validate well formed minify rss soap plist" },
  { slug: "format-sql", name: "SQL formatter for queries", about: "Joins, conditions and columns on lines of their own, keywords in the case you like.", kit: "code/format", words: "beautify pretty print query indent postgres mysql" },
  { slug: "html-to-jsx", name: "HTML to JSX", about: "className, style objects and closed tags for React, and a word on what React can't take.", kit: "code/jsx", words: "react convert component tsx" },
  { slug: "svg-to-jsx", name: "SVG to a React component", about: "An icon that takes the size and the colour of the text around it, ready to import.", kit: "code/jsx", words: "jsx react icon convert svgr tsx", takes: ["svg"] },
];

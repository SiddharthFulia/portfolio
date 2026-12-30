// Files and privacy. All of it is secret: nothing of this shelf is ever written down.
const tool = (slug, name, about, kit, more) => ({ slug, name, about, kit: `privacy/${kit}`, secret: true, ...more });

export default [
  // Passwords
  { slug: "password-generator", name: "Password generator", short: "New password", about: "A long random password, made on your device and shown only to you.", kit: "privacy/passwords", words: "random secure strong", secret: true, star: true },
  tool("passphrase-generator", "Passphrase generator", "A few random words that you can remember and nobody can guess.", "passwords", { words: "password words diceware dice memorable wordlist correct horse battery" }),
  tool("pin-generator", "PIN generator", "A random PIN without birthdays, 1234 and the others that are tried first.", "passwords", { words: "code number four six digits phone card random" }),
  tool("password-strength", "Password strength", "How long a password lasts against guessing, and which part of it is weak.", "strength", { words: "check test password secure strong entropy crack time meter" }),
  tool("password-reuse-check", "Find reused passwords", "Finds passwords you use twice, almost twice or that are weak, from an exported list.", "texts", { words: "duplicate password audit manager export csv chrome bitwarden same" }),
  tool("authenticator-code", "Authenticator codes", "The six digits of two-step sign in, from the key behind the QR code.", "codes", { words: "totp 2fa two factor otp one time code google authenticator mfa otpauth secret" }),
  tool("random-bytes", "Random bytes", "Random bytes for keys and tokens, as hexadecimal, Base64, numbers or bits.", "passwords", { words: "token secret key hex base64 salt nonce generator api" }),
  tool("key-pair-generator", "Key pair generator", "A new private and public key for SSH, signing or a program: Ed25519, ECDSA or RSA.", "forms", { words: "ssh keygen rsa ecdsa ed25519 public private pem jwk certificate" }),

  // Locking and hiding
  tool("encrypt-file", "Encrypt a file", "Locks any file with a password, so that only somebody who knows it can open it.", "files", { takes: ["any"], words: "lock protect password aes secret safe encryption" }),
  tool("decrypt-file", "Decrypt a file", "Opens a file that was locked here, with its password.", "files", { words: "unlock open password locked aes decryption" }),
  tool("encrypt-text", "Encrypt a text", "Turns a message into a locked block of letters that opens with a password.", "texts", { words: "lock secret message password aes encryption cipher chat", short: "Lock a text", star: true }),
  tool("decrypt-text", "Decrypt a text", "Opens a locked text with its password.", "texts", { words: "unlock secret message password aes decryption" }),
  tool("private-note", "Private note as a page", "A small web page with your note locked inside, which opens itself with the password.", "note-page", { words: "secret message self decrypting html file encrypted send" }),
  tool("secret-sharing", "Share a secret in parts", "Cuts a secret into parts, of which a few are enough to put it together again.", "forms", { words: "shamir split key backup inheritance shares recover threshold" }),
  tool("hide-text-in-picture", "Hide a text in a picture", "Writes a message into the colours of a picture, where nobody sees it.", "hide", { takes: ["image"], words: "steganography secret message lsb photo png" }),
  tool("read-hidden-text", "Read a hidden text", "Takes a message out of a picture again that was hidden here.", "hide", { takes: ["image"], words: "steganography secret message lsb decode photo png reveal" }),

  // What others can see
  tool("redact-text", "Black out private parts", "Replaces names, addresses, phone numbers and accounts in a text before you send it.", "texts", { takes: ["text"], words: "redact anonymize anonymise censor remove personal data gdpr mask hide pii" }),
  tool("link-cleaner", "Clean a link", "Takes the parts out of links that follow who clicked them.", "texts", { words: "tracking utm fbclid gclid remove parameters url shorten privacy" }),
  tool("clipboard-cleaner", "Clean the clipboard", "Shows what is in the clipboard and puts back only the words, without formatting.", "clip", { words: "paste plain text formatting remove copy html hidden pdf line breaks" }),
  tool("email-headers", "Read email headers", "Shows the way of an email, how long it took, and whether the sender is real.", "texts", { words: "spf dkim dmarc received phishing trace fake sender analyzer eml spoof" }),
  tool("browser-info", "What your browser tells", "Everything a web page can read about you and your device without asking.", "browser-view", { words: "fingerprint user agent screen resolution system version tracking what is my browser" }),

  // Checksums
  tool("hash-text", "Checksum of a text", "MD5, SHA-1, SHA-256, SHA-3 and more of a text, and whether it fits a known one.", "texts", { words: "hash md5 sha1 sha256 sha512 sha3 crc32 digest generator" }),
  tool("file-checksum", "Checksum of a file", "Checks whether a download is complete and unchanged, with MD5, SHA-256 and others.", "files", { takes: ["any"], words: "hash md5 sha256 sha1 verify compare iso download sha256sums integrity" }),
  tool("hmac-generator", "HMAC of a message", "Signs a message with a key both sides know, and compares it with a signature you got.", "texts", { words: "hmac sha256 signature sign verify api key hash" }),
  tool("find-equal-files", "Find equal files", "Finds files that are the same inside, even when their names are different.", "files", { takes: ["any"], words: "duplicate files copies double photos remove same" }),

  // Files
  tool("zip-files", "Make a ZIP", "Packs any number of files into one ZIP.", "files", { takes: ["any"], words: "compress pack archive bundle zip folder" }),
  tool("open-zip", "Open a ZIP", "Look into a ZIP, TAR or gzip file, see its pictures and texts, and take single files out.", "zip-view", { takes: ["zip"], words: "unzip extract unpack archive tar gz tgz viewer inside docx epub", short: "Look into a ZIP", star: true }),
  tool("gzip-files", "Pack and unpack gzip", "Makes .gz files and unpacks them again.", "files", { takes: ["any"], words: "gz gunzip compress decompress gzip" }),
  tool("split-file", "Split a file", "Cuts a large file into parts that fit into an email or on a stick.", "files", { takes: ["any"], words: "cut divide parts chunks large big size limit 001" }),
  tool("join-files", "Join a split file", "Puts the parts of a file together again, in the right order.", "files", { words: "merge combine parts 001 002 concat cat" }),
  tool("rename-files", "Rename many files", "New names for a whole folder from one pattern, with every name shown before.", "names", { words: "bulk batch rename pattern number date replace photos", short: "Rename files", star: true }),
  tool("file-type", "What kind of file is it", "Looks at the first bytes of a file and says what it really is.", "files", { takes: ["any"], words: "file type identify unknown extension ending magic bytes format detect wrong" }),
  tool("hex-viewer", "Hex viewer", "Every byte of a file of any size, with search and what the bytes mean as numbers.", "hex-view", { takes: ["any"], words: "binary bytes hexadecimal editor dump inspect offset" }),
  tool("file-to-data-url", "File to data URL", "Turns a small file into a text for CSS or HTML.", "files", { takes: ["font", "audio", "svg"], words: "base64 embed inline css html font data uri" }),
  tool("download-time", "Download time", "How long a file takes over your line, and over others to compare.", "forms", { words: "upload transfer speed calculator file size mbit gb bandwidth" }),

  // Numbers with a check digit
  tool("card-number-check", "Check a card number", "Whether the number of a bank card is written correctly, and which kind it is.", "checks", { words: "credit card luhn validate visa mastercard amex valid checksum" }),
  tool("iban-check", "Check an IBAN", "Whether a bank account number is written correctly, for 89 countries.", "checks", { words: "bank account validate iban number valid country transfer" }),
  tool("isbn-check", "Check an ISBN", "Whether the number of a book is right, with the last digit and the other form of it.", "checks", { words: "book number validate isbn10 isbn13 convert check digit" }),
  tool("ean-check", "Check a barcode number", "Whether the number under a barcode is right, and its last digit if it is missing.", "checks", { words: "ean upc gtin validate check digit product barcode 13 8" }),
  tool("vin-check", "Check a vehicle number", "Whether a VIN can be right, and what it says about country, year and factory.", "checks", { words: "vin car chassis number validate decode vehicle identification year" }),
  tool("test-card-numbers", "Test numbers for cards and IBANs", "The published numbers for trying out a shop or a form. None of them ever pays.", "checks", { words: "fake test credit card number visa mastercard iban sample developer sandbox" }),
  { slug: "qr-code", name: "QR code", about: "Make a QR code for a link, a Wi-Fi or a contact, on a page of its own.", to: "/qr", words: "qr generator maker wifi link barcode scan" },
];

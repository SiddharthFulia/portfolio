// The small picture of each tool on this shelf: slug -> lucide icon.
import {
  Ampersand, BadgeCheck, Binary, Bitcoin, Bookmark, FileDigit, Globe, KeyRound, LetterText, Link2, MailOpen, Omega, PackageOpen, Quote, ScanText, SquareAsterisk, SquareDashedBottomCode, Stamp, Table, Webhook,
} from "lucide-react";

export default {
  "base64": FileDigit,
  "url-encode": Link2,
  "html-entities": Ampersand,
  "hex-encode": Binary,
  "unicode-escape": SquareAsterisk,
  "base32": PackageOpen,
  "base58": Bitcoin,
  "quoted-printable": MailOpen,
  "punycode": Globe,
  "string-escape": Quote,
  "string-unescape": LetterText,
  "character-inspector": ScanText,
  "special-characters": Omega,
  "ascii-table": Table,
  "jwt-reader": BadgeCheck,
  "jwt-maker": Stamp,
  "webhook-signature": Webhook,
  "basic-auth": KeyRound,
  "snippet-maker": SquareDashedBottomCode,
  "bookmarklet-maker": Bookmark,
};

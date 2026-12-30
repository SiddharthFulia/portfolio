// The keys of a US keyboard: where they lie, what they write and their old numbers.
// [event.code, what is on it, width, keyCode, what it writes with Shift]
const letters = (s) => [...s].map((c) => [`Key${c}`, c, 1, c.charCodeAt(0)]);
const sign = (code, a, b, n, w = 1) => [code, a, w, n, b];
export const ROWS = [
  [["Escape", "Esc", 1.5, 27], ...Array.from({ length: 12 }, (_, i) => [`F${i + 1}`, `F${i + 1}`, 1, 112 + i]), ["Delete", "Del", 1.5, 46]],
  [sign("Backquote", "`", "~", 192), ...[..."1234567890"].map((c, i) => sign(`Digit${c}`, c, "!@#$%^&*()"[i], c.charCodeAt(0))), sign("Minus", "-", "_", 189), sign("Equal", "=", "+", 187), ["Backspace", "Back", 2, 8]],
  [["Tab", "Tab", 1.5, 9], ...letters("QWERTYUIOP"), sign("BracketLeft", "[", "{", 219), sign("BracketRight", "]", "}", 221), sign("Backslash", "\\", "|", 220, 1.5)],
  [["CapsLock", "Caps", 1.75, 20], ...letters("ASDFGHJKL"), sign("Semicolon", ";", ":", 186), sign("Quote", "'", '"', 222), ["Enter", "Enter", 2.25, 13]],
  [["ShiftLeft", "Shift", 2.25, 16], ...letters("ZXCVBNM"), sign("Comma", ",", "<", 188), sign("Period", ".", ">", 190), sign("Slash", "/", "?", 191), ["ShiftRight", "Shift", 1.75, 16], ["ArrowUp", "↑", 1, 38]],
  [["ControlLeft", "Ctrl", 1.25, 17], ["MetaLeft", "Meta", 1.25, 91], ["AltLeft", "Alt", 1.25, 18], ["Space", "Space", 5.5, 32], ["AltRight", "Alt", 1.25, 18], ["ControlRight", "Ctrl", 1.5, 17], ["ArrowLeft", "←", 1, 37], ["ArrowDown", "↓", 1, 40], ["ArrowRight", "→", 1, 39]],
];
export const ALL = ROWS.flat();
const MODIFIER = { Shift: "shiftKey", Control: "ctrlKey", Alt: "altKey", Meta: "metaKey" };
/** Which of the four a key switches on, such as shiftKey for ShiftLeft. */
export const modifierOf = (code) => MODIFIER[code.replace(/(Left|Right)$/, "")] ?? null;
/** What a browser would say when this key of a US keyboard goes down. `raw` are the modifiers held with it. */
export function keyOf(code, raw = []) {
  const [, face, , which, shifted] = ALL.find((k) => k[0] === code), shift = raw.includes("shiftKey"), own = modifierOf(code);
  const key = code.startsWith("Key") ? (shift ? face : face.toLowerCase()) : shifted ? (shift ? shifted : face) : code === "Space" ? " " : own ? code.replace(/(Left|Right)$/, "") : code;
  return { key, code, which, place: own ? (code.endsWith("Left") ? 1 : 2) : 0 };
}

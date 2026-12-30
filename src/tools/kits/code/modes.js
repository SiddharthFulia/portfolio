// Rights of files on Linux and macOS: 755, rwxr-xr-x and u+x are one number.
import { problem } from "../../problem.js";
import { quoted } from "./common.js";

export const WHO = [["u", "Owner"], ["g", "Group"], ["o", "Everybody else"]], WHAT = [["r", "Read", 4], ["w", "Write", 2], ["x", "Run", 1]];
export const EXTRA = [[0o4000, "setuid", "Runs with the rights of its owner"], [0o2000, "setgid", "New files belong to the group of the folder"], [0o1000, "Sticky", "Only the owner may delete, as in /tmp"]];
export const octal = (n) => n.toString(8).padStart(3, "0");
export function letters(n) {
  const out = [6, 3, 0].map((s) => { const b = (n >> s) & 7; return [b & 4 ? "r" : "-", b & 2 ? "w" : "-", b & 1 ? "x" : "-"]; });
  [[0o4000, 0, "s"], [0o2000, 1, "s"], [0o1000, 2, "t"]].forEach(([bit, i, c]) => { if (n & bit) out[i][2] = out[i][2] === "x" ? c : c.toUpperCase(); });
  return out.flat().join("");
}
/** u=rwx,go=rx: the shortest way in letters. */
export function symbolic(n) {
  const by = new Map(); WHO.forEach(([w], i) => { const b = (n >> (6 - 3 * i)) & 7, s = `${b & 4 ? "r" : ""}${b & 2 ? "w" : ""}${b & 1 ? "x" : ""}${(i === 0 && n & 0o4000) || (i === 1 && n & 0o2000) ? "s" : ""}${i === 2 && n & 0o1000 ? "t" : ""}`; by.set(s, (by.get(s) ?? "") + w); });
  return [...by].map(([s, w]) => `${w === "ugo" ? "a" : w}=${s}`).join(",");
}
/** Reads 755, 0755, rwxr-xr-x, -rwxr-xr-x or changes such as u+x,go-w on top of `now`. */
export function readMode(text, now = 0o644) {
  const s = text.trim().replace(/^chmod\s+/, "").replace(/^0o/, "");
  if (/^[0-7]{1,4}$/.test(s)) return parseInt(s, 8);
  if (/^\d+$/.test(s)) problem(/[89]/.test(s) ? "Each digit goes from 0 to 7: 4 to read, 2 to write and 1 to run, added up." : "That has too many digits. Three are usual, such as 755.");
  const l = /^[-dlbcps]?([r-][w-][xsS-][r-][w-][xsS-][r-][w-][xtT-])[.+@]?$/.exec(s);
  if (l) return [...l[1]].reduce((n, c, i) => { const bit = 1 << (8 - i); if (c === "-") return n; if (i % 3 === 2 && /[sStT]/.test(c)) return n | EXTRA[(i - 2) / 3][0] | (c === c.toLowerCase() ? bit : 0); return n | bit; }, 0);
  if (/^[ugoa]*(?:[-+=][rwxXst]*)+(?:,[ugoa]*(?:[-+=][rwxXst]*)+)*$/.test(s)) {
    let n = now;
    for (const part of s.split(",")) for (const [, who, ops] of part.matchAll(/^([ugoa]*)((?:[-+=][rwxXst]*)+)$/g)) for (const [, op, what] of ops.matchAll(/([-+=])([rwxXst]*)/g)) {
      const on = who === "" || who.includes("a") ? "ugo" : who; let bits = 0, area = 0; // without a letter in front chmod leaves out what the umask forbids, mostly 022
      WHO.forEach(([w], i) => { if (!on.includes(w)) return; const sh = 6 - 3 * i; area |= (7 << sh) | (i < 2 ? EXTRA[i][0] : 0); for (const [c, , v] of WHAT) if (what.includes(c) || (c === "x" && what.includes("X") && n & 0o111)) bits |= v << sh; if (what.includes("s") && i < 2) bits |= EXTRA[i][0]; });
      if (on.includes("o") || who.includes("a")) area |= 0o1000; if (what.includes("t") && (who === "" || /[ao]/.test(who))) bits |= 0o1000; if (who === "") bits &= ~0o022;
      n = op === "+" ? n | bits : op === "-" ? n & ~bits : (n & ~area) | bits;
    }
    return n;
  }
  return problem(s ? `${quoted(s)} can't be read. Write 755, rwxr-xr-x or a change such as u+x,go-w.` : "Write 755, rwxr-xr-x or a change such as u+x.");
}
const DO = { 0: "nothing at all", 1: "run it only", 2: "write only", 3: "write and run it", 4: "read it", 5: "read and run it", 6: "read and change it", 7: "read, change and run it" }, DIR = { 0: "nothing at all", 1: "go in, but not see what is there", 2: "nothing useful", 3: "go in and change what is there, but not see it", 4: "see the names only", 5: "go in and look", 6: "see the names only", 7: "go in, look and change what is there" };
export const sayMode = (n, dir) => WHO.map(([, name], i) => [name, (dir ? DIR : DO)[(n >> (6 - 3 * i)) & 7]]);
export const WELL = [["644", "Files", "The usual one"], ["755", "Folders, programs", "Others may look and run"], ["600", "Keys, .env", "Only you. SSH insists on it"], ["700", "~/.ssh, private folders", "Only you"], ["664", "Shared files", "The group may write as well"], ["775", "Shared folders", "The group may write as well"], ["400", "Certificates' keys", "Only you, and only reading"], ["1777", "/tmp", "Everybody writes, only the owner deletes"]];
export function warnMode(n, dir) {
  if (n & 0o4000 && !dir) return "With setuid the program has the rights of its owner, whoever starts it. For a file of root that is a way in.";
  if (n & 2 && !(n & 0o1000)) return "Everybody on this machine can change it. 777 hardly ever solves a problem: mostly the owner is wrong, and chown is the answer.";
  if (dir && (n >> 6 & 5) === 4) return "A folder that may be read but not run shows its names, and nothing in it can be opened. Folders need x.";
  if (!(n & 0o400)) return "Even the owner can't read it now.";
  return undefined;
}
/** The umask that gives this to new files or folders, or null when it can't be. */
export const umaskFor = (n, dir) => { const full = dir ? 0o777 : 0o666; return n & ~full ? null : octal(full & ~n); };

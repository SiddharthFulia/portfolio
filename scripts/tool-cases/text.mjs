export default {
  "sort-lines": [
    { in: "pear\napple\n\nBanana", want: "apple\nBanana\npear" },
    { in: "file10\nfile9\nfile1", want: "file1\nfile9\nfile10" },
    { in: "10 a\n9 b\n-3 c\nno number", with: { by: "num" }, want: "-3 c\n9 b\n10 a\nno number" },
    { in: "ccc\na\nbb", with: { by: "len", down: true }, want: "ccc\nbb\na" },
    { in: "a\nB", with: { caps: true }, want: "B\na" },
    { in: "a\r\nb\r\nc", with: { by: "mix" }, want: (r) => r.text.split("\n").sort().join("") === "abc" },
  ],
  "remove-duplicate-lines": [
    { in: "a\nb\nA\na", want: "a\nb" },
    { in: "a\nb\nA\na", with: { caps: true }, want: "a\nb\nA" },
    { in: "a\nb\na", with: { keep: "once" }, want: "b" },
    { in: "a\nb\na", with: { keep: "twice" }, want: "a" },
  ],
};

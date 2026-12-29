// Names and sizes of files.
export const sizeOf = (n) => (n < 1000 ? `${n} B` : n < 1e6 ? `${(n / 1e3).toFixed(n < 1e4 ? 1 : 0)} KB` : n < 1e9 ? `${(n / 1e6).toFixed(n < 1e7 ? 2 : 1)} MB` : `${(n / 1e9).toFixed(2)} GB`);
export const baseName = (name) => name.replace(/\.[^.]+$/, "") || "file";
export const extOf = (name) => /\.([^.]+)$/.exec(name)?.[1].toLowerCase() ?? "";

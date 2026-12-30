// Fetches Pyodide, about 6 MB on the wire, once per visit and only when Python is
// run for the first time. The page keeps the files, so that a worker that had to
// be ended is back in a second.
const FROM = 'https://cdn.jsdelivr.net/pyodide/v0.24.1/full/'
// Sizes after unpacking, to show how far it is
const FILES = { 'pyodide.js': 17417, 'pyodide.asm.js': 1157891, 'pyodide.asm.wasm': 8995509, 'python_stdlib.zip': 8882369, 'pyodide-lock.json': 84412 }

let kept = null
export async function pyodideFiles(onLoad) {
  kept ??= fetchAll(onLoad).catch((e) => { kept = null; throw e })
  return Object.fromEntries(Object.entries(await kept).map(([name, bytes]) => [name, bytes.slice(0)]))
}

async function fetchAll(onLoad) {
  const whole = Object.values(FILES).reduce((a, b) => a + b)
  let here = 0
  return Object.fromEntries(await Promise.all(Object.keys(FILES).map(async (name) => {
    const res = await fetch(FROM + name)
    if (!res.ok) throw new Error(`${name} did not come`)
    const parts = []
    for (const reader = res.body.getReader(); ;) {
      const { done, value } = await reader.read()
      if (done) break
      parts.push(value)
      here += value.length
      onLoad?.(Math.min(0.97, here / whole))
    }
    return [name, await new Blob(parts).arrayBuffer()]
  })))
}

// Save a file that lives on another origin (Cloudinary, the API). Browsers
// ignore <a download> across origins and open the file instead, so fetch it
// and save the blob. If the host refuses the fetch, open it in a new tab.
export async function saveFile(url, filename) {
  try {
    const res = await fetch(url)
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    saveBlob(await res.blob(), filename)
    return true
  } catch {
    window.open(url, '_blank', 'noopener')
    return false
  }
}

/** Something made in the browser, saved under a name. */
export function saveBlob(blob, filename) {
  const href = URL.createObjectURL(blob)
  const a = Object.assign(document.createElement('a'), { href, download: filename })
  document.body.appendChild(a); a.click(); a.remove()
  setTimeout(() => URL.revokeObjectURL(href), 30000)
}

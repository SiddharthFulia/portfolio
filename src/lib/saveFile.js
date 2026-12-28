// Save a file that lives on another origin (Cloudinary, the API). Browsers
// ignore <a download> across origins and open the file instead, so fetch it
// and save the blob. If the host refuses the fetch, open it in a new tab.
export async function saveFile(url, filename) {
  let href = url
  try {
    const res = await fetch(url)
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    href = URL.createObjectURL(await res.blob())
  } catch {
    window.open(url, '_blank', 'noopener')
    return false
  }
  const a = document.createElement('a')
  a.href = href; a.download = filename
  document.body.appendChild(a); a.click(); a.remove()
  setTimeout(() => URL.revokeObjectURL(href), 10000)
  return true
}

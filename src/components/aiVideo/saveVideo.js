// Save a finished video to disk. Browsers ignore the `download` attribute for
// another origin (Cloudinary, the API) and open the file instead, so the bytes
// are fetched first. Rejects when that fails, so callers can say so.
import { notice } from '../../lib/notice'

const BE_URL = import.meta.env.VITE_BE_URL || 'http://localhost:4001'

export default async function saveVideo(url, filename) {
  const token = url.startsWith(BE_URL) && localStorage.getItem('sid-vault-token')
  const slow = setTimeout(() => notice.info('Downloading…'), 800)
  try {
    const res = await fetch(url, token ? { headers: { Authorization: `Bearer ${token}` } } : undefined)
    if (!res.ok) throw new Error(`Download failed (${res.status})`)
    const a = document.createElement('a')
    a.href = URL.createObjectURL(await res.blob())
    a.download = filename
    document.body.appendChild(a)
    a.click()
    a.remove()
    setTimeout(() => URL.revokeObjectURL(a.href), 10000)
  } catch (err) {
    throw err instanceof TypeError ? new Error("Download failed: can't reach the file") : err
  } finally {
    clearTimeout(slow)
  }
}

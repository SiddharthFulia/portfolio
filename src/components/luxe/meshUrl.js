// Handles both legacy Cloudinary URLs (full http/https) and the BE-served BLOB
// endpoint (`/api/mesh/file/:jobId`). Loaders won't follow a relative URL, so
// VITE_BE_URL goes in front when the path looks like a BE route. Anything else
// (data: URIs, blob: URLs of a visitor's own file) passes through unchanged.
export function resolveGlbUrl(url) {
  if (!url) return url
  if (/^(https?:|data:|blob:)/i.test(url)) return url
  if (url.startsWith('/')) {
    const beBase = import.meta.env.VITE_BE_URL || ''
    return `${beBase}${url}`
  }
  return url
}

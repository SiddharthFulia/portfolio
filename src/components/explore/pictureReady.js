/** Is this picture in the browser? false after an error or when it takes too long. */
export const pictureReady = (src, wait = 5000) => new Promise((resolve) => {
  const pic = new Image()
  const late = setTimeout(() => resolve(false), wait)
  pic.onload = () => { clearTimeout(late); resolve(true) }
  pic.onerror = () => { clearTimeout(late); resolve(false) }
  pic.src = src
})

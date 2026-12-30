import sew from './wardrobe'

self.onmessage = ({ data }) => {
  const piece = sew(data)
  self.postMessage({ n: data.n, piece }, Object.values(piece).filter((v) => ArrayBuffer.isView(v)).map((v) => v.buffer))
}

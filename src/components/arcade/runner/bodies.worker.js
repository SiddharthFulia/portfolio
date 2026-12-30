import model from './people'

self.onmessage = ({ data: id }) => {
  const body = model(id)
  self.postMessage({ id, body }, Object.values(body).filter((v) => ArrayBuffer.isView(v)).map((v) => v.buffer))
}

import { openModel } from './model.js'

let model

self.onmessage = async ({ data }) => {
  if (data.open) {
    try {
      model = await openModel({ ...data.open, asModule: true, onPart: (part) => self.postMessage({ part }) })
      self.postMessage({ ready: model.on })
    } catch (e) { self.postMessage({ failed: String(e?.message || e) }) }
    return
  }
  try { self.postMessage(model.look(data.picture, data.t)) } catch (e) { self.postMessage({ failed: String(e?.message || e) }) } finally { data.picture.close() }
}

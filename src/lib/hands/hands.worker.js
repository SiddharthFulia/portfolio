import { lightOf, openModel } from './model'

let model, light = 0.5, n = 0

self.onmessage = async ({ data }) => {
  if (data.open) {
    try {
      model = await openModel({ ...data.open, asModule: true, onPart: (part) => self.postMessage({ part }) })
      self.postMessage({ ready: model.on })
    } catch (e) { self.postMessage({ failed: String(e?.message || e) }) }
    return
  }
  const { picture, t } = data
  try {
    if (n++ % 10 === 0) light = lightOf(picture)
    self.postMessage({ found: model.look(picture, t), light, t })
  } catch (e) { self.postMessage({ found: [], light, t, failed: String(e?.message || e) }) } finally { picture.close() }
}

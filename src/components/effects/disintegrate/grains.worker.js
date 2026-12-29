import buildGrains, { buffersOf } from './buildGrains'

self.onmessage = ({ data }) => {
  const grains = buildGrains(data)
  self.postMessage(grains, buffersOf(grains))
}

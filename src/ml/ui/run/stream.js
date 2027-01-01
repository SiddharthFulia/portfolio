// The reader of large files (src/ml/data), fetched when a file is there.
const files = import.meta.glob(['../../data/pieces-client.js', '../../data/send.js', '../../data/samples.js'])
const load = (name) => files[`../../data/${name}.js`]?.() ?? Promise.reject(Object.assign(new Error('Large files can’t be read yet.'), { code: 'NOT_AVAILABLE' }))
export const reader = () => load('pieces-client')
export const sender = () => load('send')
export const sampleFiles = () => load('samples')

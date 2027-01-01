// The reader of large files (src/ml/data), fetched when a file is there.
const files = import.meta.glob(['../../data/pieces-client.js', '../../data/send.js', '../../data/samples.js', '../../data/samples-large.js'])
const load = (name) => files[`../../data/${name}.js`]?.() ?? Promise.reject(Object.assign(new Error('Large files can’t be read yet.'), { code: 'NOT_AVAILABLE' }))
export const reader = () => load('pieces-client')
export const sender = () => load('send')
/** Files to try the reading with: [{ id, file, title, about, rows, bytes?, make({ onPart }) → Promise<File> }], small ones with the troubles of real files, and large ones. */
export const sampleFiles = async () => {
  const [{ samples }, { large }] = await Promise.all([load('samples'), load('samples-large')])
  return [...samples.map((s) => ({ ...s, make: s.load })),
    ...large.map((s) => ({ ...s, make: async (how) => new File([await (await reader()).makeFile(s.id, how).result], s.file, { type: 'text/csv' }) }))]
}

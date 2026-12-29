// The server takes at most 100 ids a call, and a list that fills itself can have
// more than that selected. `done` holds the ids that went through, also when a
// later part fails.
export async function bulk(call, action, ids) {
  const done = []
  let affected = 0
  for (let i = 0; i < ids.length; i += 100) {
    const part = ids.slice(i, i + 100)
    const { data, error } = await call(action, part)
    if (error) return { data: { affected }, error, done }
    affected += data?.affected ?? part.length
    done.push(...part)
  }
  return { data: { affected }, error: null, done }
}

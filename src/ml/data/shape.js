// The one shape of every data set, made, real or imported:
//   { id, title, columns, X, y, n, d, names, target, classes, … }
//   columns  the d columns of X in order: { name, kind: 'number' | 'class', classes? }. In a class column X holds the place in `classes`.
//   names    the names of these columns alone
//   target   { name, kind: 'number' | 'class', classes? } of y, or null when there is none
//   classes  the names of the classes of y, or null when y is a number
export function shape({ columns, X, y, target = null, n, ...rest }) {
  const cols = columns.map((c) => (typeof c === 'string' ? { name: c, kind: 'number' } : c))
  return { ...rest, columns: cols, X, y, n, d: cols.length, names: cols.map((c) => c.name), target, classes: target?.classes || null }
}

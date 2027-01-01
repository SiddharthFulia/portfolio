// The kinds of a set whose pictures lie on another computer: each by name, with three examples out of the source.
//   <Kinds of="fashion-mnist" />        namesOf('fashion-mnist') → the ten names in the order of the source
// The examples are one sheet, a column for each kind, grey kept as opacity: so they take the colour of the text in both themes.
// Fashion-MNIST: MIT, Copyright © 2017 Zalando SE. Who shows the kinds shows <Credit of={set} /> with them.
import fashion from './fashion-mnist.png'
import './kinds.css'

const ALL = {
  'fashion-mnist': { sheet: fashion, down: 3, names: ['T-shirt or top', 'Trousers', 'Pullover', 'Dress', 'Coat', 'Sandal', 'Shirt', 'Sneaker', 'Bag', 'Ankle boot'] },
}
export const namesOf = (id) => ALL[id]?.names ?? null

export default function Kinds({ of }) {
  const all = ALL[of]
  if (!all) return null
  const { sheet, down, names } = all
  return (
    <ul className="mlst-kinds" style={{ '--sheet': `url(${sheet})`, '--across': names.length, '--down': down }}>
      {names.map((name, k) => (
        <li key={name}>
          <span aria-hidden>{Array.from({ length: down }, (_, r) => <i key={r} style={{ '--x': `${(100 * k) / (names.length - 1)}%`, '--y': `${(100 * r) / (down - 1)}%` }} />)}</span>
          <b>{name}</b>
        </li>
      ))}
    </ul>
  )
}

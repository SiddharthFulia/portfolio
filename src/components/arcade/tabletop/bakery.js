// Works out the still pictures of a table beside the page (tabletop/paint.js)
// and hands them over one by one as canvases.
//
//   bake.worker.js   import { answer } from '…/thinker'; import paint from './paint'
//                    answer(bakeWith(paint))
//   the scene        const bakery = makeBakery(() => new Worker(…), paint)
//                    bakery.bake([['stone', 96, 0], ['pond', …]], (name, canvas, key) => …)
//                    bakery.close()
//
// `paint` is an object of functions that give { w, h, data }. What has been
// painted once is kept as long as the page is open.
import makeThinker from '../thinker'

export const bakeWith = (paint) => (orders, seen) => { for (const [name, ...how] of orders) seen({ key: JSON.stringify([name, ...how]), name, ...paint[name](...how) }) }

const shelf = new Map(), ROOM = 60

/** The device has taken the memory of all canvases: what lies on the shelf is empty now. */
export const clearShelf = () => shelf.clear()

export default function makeBakery(start, paint, title) {
  const oven = makeThinker(start, bakeWith(paint))
  return {
    bake(orders, ready) {
      const open = []
      for (const order of orders) {
        const key = JSON.stringify(order), done = shelf.get(title + key)
        if (done) ready(order[0], done, key); else open.push(order)
      }
      if (!open.length) { oven.drop(); return }
      oven.ask([open], ({ key, name, w, h, data }) => {
        const c = document.createElement('canvas')
        c.width = w
        c.height = h
        c.getContext('2d').putImageData(new ImageData(data, w, h), 0, 0)
        shelf.set(title + key, c)
        if (shelf.size > ROOM) shelf.delete(shelf.keys().next().value)
        ready(name, c, key)
      })
    },
    close: () => oven.close(),
  }
}

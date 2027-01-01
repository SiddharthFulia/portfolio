// The queues of the server, for the owner (Settings, Queues): how each of them stands, the messages in
// them, two things one can do with a message, and one with a whole line. The way of asking, and how a refusal looks, is that of
// api/care.js. The contract is section 7 of "Contract" in services/queues/README.md of sid-be.
import { listen, wanted, once } from './care'

const asked = (what) => { const q = new URLSearchParams(Object.entries(what).filter(([, v]) => v != null && v !== '')); return q.size ? `?${q}` : '' }

/** All lines once, for a place that only says how things stand. → { lines, messages, pc } */
export const getLines = (since) => once('GET', `/admin/queues/lines${asked({ since })}`)
/** One message with its content. */
export const getMessage = (id) => once('GET', `/admin/queues/messages/${encodeURIComponent(id)}`).then((d) => d.message ?? d)
/** One page of messages, the newest first. `before`: the `next` of the page above. → { items, next } */
export const getMessages = ({ queue, state, q, before }) => once('GET', `/admin/queues/messages${asked({ queue, state, q, before })}`)
/** All lines and the first page, then only what changes. `since`: where the owner's day begins, in ms. */
export const readQueues = ({ since, queue, state }, how) => listen(`/admin/queues/live${asked({ since, queue, state })}`, how)
/** What the broker itself says of its queues, on every server. → { configured, queues: [{ name, messageCount, consumerCount }], error } */
export const getBroker = () => once('GET', '/admin/queues?pageSize=100', undefined, 20_000)
/** Everything out of one queue of the broker, for good. */
export const emptyQueue = (queue) => wanted('POST', '/admin/queues/purge', { queue })
/** Into the line once more: what failed, or was taken out. */
export const tryAgain = (id) => wanted('POST', `/admin/queues/messages/${encodeURIComponent(id)}/again`).then((d) => d.message)
/** Out of one line with everything that waits in it. What is at work goes on. `since`: where the owner's day begins. → { out, left, line } */
export const emptyLine = (queue, since) => wanted('POST', `/admin/queues/lines/${encodeURIComponent(queue)}/empty${asked({ since })}`)
/** Out of the line, or away from whoever works on it. */
export const takeOut = (id) => wanted('POST', `/admin/queues/messages/${encodeURIComponent(id)}/out`).then((d) => d.message)

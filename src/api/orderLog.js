// The log of one order: GET /api/orders/:queue/:job/log. Only whoever ordered it may read it, by the key of
// this browser, and the owner with the vault. { lines, state, end }, as frames of a stream or as one answer
// (components/order/log.js). The contract is point 7 of "Changes" in services/queues/README.md of sid-be.
import { browserKey } from '../lib/browserKey'
import { listen, once } from './care'

const path = (queue, job, since) => `/orders/${encodeURIComponent(queue)}/${encodeURIComponent(job)}/log${since ? `?since=${since}` : ''}`
const who = () => ({ 'X-Client-Key': browserKey() })

/** One connection, with every line from number `since` on. Ends when the log, the line or the server ends it. */
export const readLog = (queue, job, since, how) => listen(path(queue, job, since), { ...how, who: who() })
/** The same once, for when the server has too many streams open. */
export const askLog = (queue, job, since) => once('GET', path(queue, job, since), undefined, undefined, who())

// The log of one order: GET /api/orders/:queue/:job/log. Only whoever ordered it may read it, by the key of
// this browser, and the owner with the vault. As a stream: frames { lines, state, end } (components/order/log.js).
import { browserKey } from '../lib/browserKey'
import { listen } from './care'

/** One connection, with everything after line `since`. → ends when the line or the server ends it */
export const readLog = (queue, job, since, how) => listen(`/orders/${encodeURIComponent(queue)}/${encodeURIComponent(job)}/log${since ? `?since=${since}` : ''}`, { ...how, who: { 'X-Client-Key': browserKey() } })

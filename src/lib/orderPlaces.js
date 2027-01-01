// Every address where a visitor starts something that leaves a job behind. What goes there is an
// order: it goes out under a key (lib/order.js), and the server carries one key out once. post() of
// api/request.js looks here by itself; who sends in another way calls placeOrder() of api/order.js.
// The server has the same list (QUEUES.md of sid-be, "Contract", 5). Never add an address the server
// doesn't keep keys for: the page sends an order again when a restart was in the way, and there it would be made twice.
// scripts/test-queues.mjs finds every place where something is sent that stands neither here nor below.
export const ORDERS = {
  '/api/ai-video/generate': 'a film',
  '/api/cinema': 'the plan of a film',
  '/api/cinema/:projectId/render': 'a film of many shots',
  '/api/cinema/render/:renderId/resume': 'the rest of such a film',
  '/api/lipsync': 'a talking picture',
  '/api/deepfake/generate': 'another face or voice',
  '/api/combine': 'films joined into one',
  '/api/edit/upload': 'a film for the library',
  '/api/realism/save-from-url': 'a film kept in the library',
  '/api/image-enhance': 'a picture',
  '/api/audio': 'music, a voice or a sound',
  '/api/mesh/generate': 'a 3D model',
  '/api/room/analyze': 'a room that is read from a film',
  '/api/room/render': 'a film of a furnished room',
  '/api/swarm/messages': 'a message of the chat',
  '/api/yt-dl': 'a download',
  '/api/editor/projects/:projectId/renders': 'an export of the editor',
  '/api/editor/media/:mediaId/clean': 'a sound without its noise',
  '/api/toolbox/jobs': 'a job of a tool',
  '/api/sentinel/sessions': 'a camera or a film to be watched',
  '/api/sentinel/sessions/:id/start': 'the beginning of that',
}

const WAYS = Object.keys(ORDERS).map((way) => new RegExp(`^${way.replace(/:\w+/g, '[^/?]+')}(?:\\?|$)`))
/** Is this address (without the server) one of them? */
export const isOrder = (path) => WAYS.some((way) => way.test(path))

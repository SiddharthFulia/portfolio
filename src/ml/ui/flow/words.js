// Everything that can go wrong with a run, in words: what happened, and the ways out.
// One entry for each code of the server (sid-be/services/ml/README.md), of the browser's own
// runs (src/ml/core, src/ml/data) and of the connection. scripts/ml/test-flow.mjs checks that none is missing.
//
//   title   a few words
//   say     a sentence or two, or a function of what came with it: { data, message, where }
//   own     the sentence that came with it knows more than we do, so it is said instead
//   ways    the ways out, the best one first: see WAYS. Shown are those that the page can offer.
import { about, IN, rows, size } from './fmt.js'

/** What a button says. `fewer` knows how many rows would fit. */
export const WAYS = {
  retry: () => 'Try again',
  here: () => 'Train in this browser',
  server: () => 'Train on the server',
  fewer: ({ data }) => (data?.rows ? `Take ${rows(data.rows)} rows` : 'Take fewer rows'),
  settings: () => 'Change the settings',
  pick: () => 'Pick the file again',
  signIn: () => 'Sign in',
  saved: () => 'Look through your saved work',
  anew: () => 'Start again',
  reload: () => 'Load the page again',
}

export const WORDS = {
  /* ── The connection ── */
  OFFLINE: { title: 'This device is offline', say: 'The server and the graphics card need a connection. Training in this browser works without one.', ways: ['here', 'retry'] },
  AWAY: { title: 'The server does not answer', say: 'It may be back in a minute. Training in this browser works as always.', ways: ['here', 'retry'] },
  ASLEEP: { title: 'The server is starting', say: 'It was restarted and needs about a minute. Training in this browser works as always.', ways: ['retry', 'here'] },
  SERVER: { title: 'The server had a problem', say: 'This was not your fault, and nothing of yours is lost. Try it once more, or train in this browser.', ways: ['retry', 'here'] },
  UNKNOWN: { title: 'That did not work', own: true, say: 'The reason is not known. Try it once more, or train in this browser.', ways: ['retry', 'here'] },

  /* ── Refused: what was sent ── */
  CLIENT_KEY: { title: 'The server does not know who you are', say: 'You may have been signed out. Sign in again, or load the page again to go on as a guest.', ways: ['signIn', 'reload', 'here'] },
  FORBIDDEN: { title: 'The server did not take this request', say: 'It only works from this page. Loading the page again usually helps.', ways: ['reload', 'here'] },
  VALIDATION: { title: 'Something in this order does not fit', own: true, say: 'One of the settings or a part of the data is not as it should be.', ways: ['settings', 'here'] },
  UNFIT: { title: 'This model and these data do not go together', own: true, say: 'Choose another column as the answer, or another model.', ways: ['settings'] },
  NO_MODEL: { title: 'This model can’t be trained there', say: 'It is made for another place. In this browser it works.', ways: ['here', 'server'] },
  NOT_FOUND: { title: 'This is not here any more', say: 'It may have been deleted, or it belongs to somebody else. If you were signed in when you made it, sign in again.', ways: ['signIn', 'anew'] },
  NO_RESULT: { title: 'There is no trained model for this run', say: 'The run ended too early, or its model was deleted or not kept. The same settings give the same model again.', ways: ['anew'] },

  /* ── Refused: too much ── */
  TOO_LARGE: { title: 'Too much to send at once', say: ({ data }) => `All of these rows together are larger than one sending may be.${data?.rows ? ` ${rows(data.rows)} rows would fit.` : ''} In this browser nothing has to be sent.`, ways: ['fewer', 'here'] },
  TOO_BIG: { title: 'Too much for this place', say: ({ data }) => `This run would need more memory or time than one person may take there.${data?.rows ? ` With ${rows(data.rows)} rows it fits.` : ''}`, ways: ['fewer', 'here', 'settings'] },
  RATE_MINUTE: { title: 'That was a bit fast', say: 'Only a few runs can be started in one minute.', ways: ['retry', 'here'] },
  RATE_DAY: { title: 'No more runs there today', say: 'You have started as many runs as one person may in a day. In this browser there is no such limit.', ways: ['here', 'signIn'] },
  TIME_USED: { title: 'Your time there is used up for today', say: 'The server and the card are shared, so everybody has the same time in a day. In this browser there is no limit.', ways: ['here', 'signIn'] },
  PIECES_USED: { title: 'More than one day allows', say: ({ data }) => (data?.bytes ? `This training would send ${size(data.bytes)}, and ${size(data.left ?? 0)} are left for you today. Take a sample of the file, or train in this browser, where nothing has to be sent.` : 'The run rests and keeps what it has learned. Go on tomorrow, or train in this browser, where nothing has to be sent.'), ways: ['here', 'signIn'] },
  TOO_MANY: { title: 'You have enough runs there already', say: 'Each person can have a few that wait, work or rest. Stop one of them, or train in this browser.', ways: ['saved', 'here'] },
  QUEUE_FULL: { title: 'The line is full', say: 'So many people are waiting that a place in the line would take too long. Try again in a few minutes.', ways: ['here', 'retry'] },
  BUSY: { title: 'Very busy right now', own: true, say: 'The server had no hand free for this run. Try it again in a moment.', ways: ['retry', 'here'] },
  GPU_OFF: { title: 'The graphics card is off right now', say: ({ data }) => `It is in a PC that is not always on. ${data?.server === false ? 'In this browser the model can be trained at any time.' : 'The server can take this run.'}`, ways: ['server', 'here'] },
  PLACE_OFF: { title: 'This place is switched off right now', say: 'It takes no new runs for a while. Training in this browser works as always.', ways: ['here', 'retry'] },
  NOT_AVAILABLE: { title: 'Training there rests for a moment', say: 'The server and the card take no runs right now. Training in this browser works as always.', ways: ['here', 'retry'] },
  FULL: { title: 'You have kept as much as fits', say: 'Delete a data set or a run that you no longer need. With an account there is more room.', ways: ['saved', 'signIn', 'here'] },
  DISK_FULL: { title: 'There is no room there right now', say: 'The server is full for the moment. Nothing of yours is lost. Training in this browser works as always.', ways: ['here', 'retry'] },

  /* ── A file that is read in pieces ── */
  OTHER_FILE: { title: 'This is another file', say: 'The run began with a different one: its size or its beginning is not the same. Pick the file it began with, or start again with this one.', ways: ['pick', 'anew'] },
  FILE_CHANGED: { title: 'The file was changed meanwhile', say: 'It is not the same as when the training began, so what was learned no longer fits it. Start again with the file as it is now.', ways: ['anew', 'pick'] },
  FILE_UNREADABLE: { title: 'The file can’t be read', say: 'It may have been moved, renamed or opened by another program, or its drive was taken out. Pick it again when it is back.', ways: ['pick', 'retry'] },
  BAD_FILE: { title: 'This file can’t be used as it is', own: true, say: 'A part of it is damaged, or written in a way that can’t be read here.', ways: [['pick', 'Choose another file']] }, // it began well: what is wrong stands further down
  NO_ROOM: { title: 'Not enough free space on this device', own: true, say: 'Make some room and try it again, or take a smaller part of the file.', ways: ['retry', ['pick', 'Choose another file']] },
  NO_FILE: { title: 'The file is needed again', say: 'After a page was closed, a browser no longer opens the file by itself. Pick the same file, and the training goes on where it stopped.', ways: ['pick'] },
  NOT_HERE: { title: 'This run is not here any more', say: 'It has ended, or the page was closed before the first look at the file was done. A run in the browser goes on only in the browser where it began.', ways: ['anew'] },
  NOT_KEPT: { title: 'This run was begun in another browser', say: 'Only there it can go on, because the file is read by that browser. Here you can start it again.', ways: ['anew'] },
  NOT_WANTED: { title: 'The run asked for another part of the file', say: 'It lost its turn for a moment. It goes on by itself with the part it needs.', ways: ['retry', 'here'] },
  SUM: { title: 'A part of the file was damaged on its way', say: 'The connection seems to be poor. Nothing wrong was learned. Try again, or train in this browser, where nothing has to be sent.', ways: ['retry', 'here'] },
  TOO_SLOW: { title: 'The connection is too slow for this file', say: ({ data }) => `${data?.bytes ? `A piece of ${size(data.bytes)} had not arrived after ${Math.round(data.ms / 1000)} seconds.` : 'A part of it did not arrive in time.'} Train in this browser instead: the file stays here and nothing has to be sent.`, ways: ['here', 'retry'] },
  OVER: { title: 'This run has ended', say: 'It takes no more rows. Look at what it has learned, or start a new one.', ways: ['anew'] },
  NOT_NOW: { title: 'That does not work at this moment', say: 'The run has changed meanwhile: it may have begun, ended or paused. Look at it again.', ways: ['retry'] },

  /* ── A run that did not get to its end ── */
  MEMORY: { title: 'Not enough memory for this run', say: 'It needed more than one run may take. Fewer rows or a smaller model will fit.', ways: ['fewer', 'settings', 'here'] },
  TIMEOUT: { title: 'This run took too long', say: 'It was ended because others want to train too. Fewer rows or fewer rounds will finish in time.', ways: ['fewer', 'settings', 'here'] },
  BAD_NUMBERS: { title: 'The training ran away', say: 'Its numbers grew without end. A smaller learning rate helps, and so does scaling the columns.', ways: ['settings'] },
  HOT: { title: 'The graphics card got too warm', say: 'The run was ended to protect the card. It cools down within a few minutes.', ways: ['server', 'here', 'retry'] },
  GPU_LOST: { title: 'The graphics card went away', say: 'The PC it is in was switched off or lost its connection in the middle of the run.', ways: ['server', 'here', 'retry'] },
  WAITED: { title: 'The line took too long', say: 'The run waited for its turn until its time was over. Try again later, or train in this browser at once.', ways: ['here', 'retry'] },
  LEFT: { title: 'This run rested for three days', say: 'After that a run ends by itself, and what it had learned is gone. Start it again when you have the time.', ways: ['anew'] },
  INTERRUPTED: { title: 'The server was restarted in the middle', say: 'That happened more than once to this run. Please start it again.', ways: ['retry', 'here'] },
  FAILED: { title: 'The training did not work out', own: true, say: 'Other settings or other data may help.', ways: ['settings', 'retry', 'here'] },

  /* ── A run in this browser (src/ml/core) ── */
  input: { title: 'These data do not fit this model', own: true, say: 'Choose other columns, or another model.', ways: ['settings'] },
  model: { title: 'The training did not work out', own: true, say: 'Other settings or other data may help.', ways: ['settings', 'retry'] },
  memory: { title: 'Not enough memory in this browser', own: true, say: 'Take fewer rows or smaller settings, or train on the server.', ways: ['fewer', 'settings', 'server'] },
  time: { title: 'This run did not end in its time', own: true, say: 'Take fewer rows or smaller settings.', ways: ['fewer', 'settings'] },
  worker: { title: 'The calculation could not start', say: 'The browser did not load a part of this page. Loading the page again usually helps.', ways: ['reload'] },
  stopped: { title: 'Stopped', say: 'Nothing was read to its end. Start it again when you like.', ways: ['anew'] },
  user: { title: 'Stopped before there was a result', say: 'The run had not learned anything yet.', ways: ['anew'] },
  left: { title: 'The run was left before its end', say: 'Start it again when you want to see it.', ways: ['anew'] },
}

// The reader of files says `input` and adds its reason (src/ml/data/pieces.js).
const REASON = { OTHER: 'OTHER_FILE', FILE: 'FILE_UNREADABLE', SPACE: 'NO_ROOM', ...Object.fromEntries(['DAMAGED', 'JSON', 'QUOTE', 'FORMAT', 'BINARY', 'LOCKED', 'PACKED', 'EXCEL', 'BOMB', 'EMPTY', 'NOT_A_TABLE', 'UNEVEN'].map((why) => [why, 'BAD_FILE'])) }

/** { code, title, say, ways: [{ id, label }], retryAfterMs } for an error, a code, or what t.trouble holds. */
export function wordsFor(error) {
  const e = typeof error === 'string' ? { code: error } : error ?? {}, w = WORDS[REASON[e.reason] ?? e.code] ?? { ...WORDS.UNKNOWN, title: e.title ?? WORDS.UNKNOWN.title }
  const given = { data: e.data ?? null, message: e.message ?? '' }
  const say = w.own && given.message ? given.message : typeof w.say === 'function' ? w.say(given) : w.say
  return { code: e.code ?? 'UNKNOWN', title: e.title ?? w.title, say, ways: w.ways.map((way) => { const [id, label = WAYS[id](given)] = [way].flat(); return { id, label } }), retryAfterMs: e.retryAfterMs ?? null }
}

/* ── Where a run from a file is ── */
export const PHASE = { unpack: 'Unpacking the file', survey: 'Looking through the file', measure: 'Measuring every column', train: 'Training', score: 'Checking on rows it has not seen' }

/* ── Why a run rests, and why it stands in the line again ── */
export const PAUSED = {
  visitor: { title: 'The run rests', say: 'You paused it. Nothing that it learned is lost.' },
  late: { title: 'The run rests, it got no more rows', say: 'The parts of your file came too slowly for it to go on. Nothing that it learned is lost.' },
  time: { title: 'The run rests, your time for today is used up', say: 'The server and the card are shared, so everybody has the same time in a day. What the run has learned is not lost. Go on with it tomorrow.' },
  card: { title: 'The run rests, the graphics card is away', say: 'Its PC was switched off or does something else. What the run has learned is not lost. Go on when the card is back.' },
  away: { title: 'Ready to go on', say: 'The run stopped when its page was closed. What it has learned is still there.' },
}
export const QUEUED = {
  new: null,
  slice: 'You had your turn, and others are waiting. Your run keeps what it has learned and goes on at its next turn.',
  late: 'The next part of your file did not arrive in time, so somebody else was let in front. Your run goes on at its next turn.',
  restart: 'The server was restarted. Your run keeps its place.',
  busy: 'It was your turn, but the server was too busy to begin. Your run keeps its place and is tried once more.',
  room: 'The PC needed its memory for something else. Your run keeps its turn, and begins again from the start.',
  resumed: null,
  moved: null,
}
/** The card takes nobody new, because its PC needs the memory (`status.gpu.waits`). One that had begun there and learns from a file keeps what it has learned. */
export const MEMORY = 'Your training waits: the PC needs its memory for something else right now.'
export const ROOM_FILE = 'The PC needed its memory for something else. Your run keeps its turn, and goes on from what it has kept.'
/** It went to the other line by itself, because nobody had picked a place by hand. */
export const MOVED = 'Its turn comes sooner here, so your run went over by itself.'
/** Why this run waits, in a sentence, or null. run: `t.remote`   place: what /status says of the place where it waits   file: it learns from a file */
export const whyWaits = ({ why, auto }, place, file) => (why === 'room' ? (file ? ROOM_FILE : QUEUED.room) : place?.waits === 'memory' ? MEMORY : why === 'moved' && auto ? MOVED : QUEUED[why] ?? null)

/** How many runs are at work at once where this one waits, as the server says it now: it has fewer places while it is short of room. Null while nobody knows. */
export const atOnce = (status, where) => {
  const { slots = 0, running = 0 } = status?.[where] ?? {}, n = slots > 0 ? Math.max(slots, running) : 0 // a place that is gone ends nobody: who is at work there stays to the end
  return n > 1 ? `Up to ${n} runs work at the same time ${IN[where]}.` : n ? `Right now one run at a time works ${IN[where]}.` : null
}

/** The page could not note what it needs to go on with this run on another day (`t.remote.unkept`). */
export const SLOW = 'Your file arrives more slowly than the model learns, so others learn in between. Your run goes on by itself whenever its next parts are here.'
/** The model is there, and the file isn't: a slow connection, or a computer that has much else to do. */
export const WAITS = 'Your file is going out slowly right now, so the model waits for its next parts. The training goes on by itself.'
/** While a run can't be followed. Nothing is said of the run itself: without the stream nobody here knows. */
export const LINK = {
  lost: 'The connection to this run is gone for the moment. This page tries again by itself.',
  full: 'Too many people are watching right now. This page tries again by itself.',
}
/** When it is one's turn. `left` in ms, null while nobody knows. Without a line to the run nothing is promised: the last word of the server may be old, and a turn can pass by. */
export const turnIn = (left, link) => LINK[link] ?? (left === null ? 'How long it takes is not known yet.' : left < 4000 ? 'Your turn comes any moment.' : `Your turn comes in ${about(left)}.`)

export const UNKEPT = 'This run goes on as long as this page stays open. It can’t be taken up again later, because this browser has no room for it or doesn’t allow it.'

/** A run got to its end, but its trained model found no place (`t.remote.notKept`). */
export const NOT_KEPT = {
  FULL: 'The result is complete, but your list of trained models is full, so this one was not kept. Delete one you no longer need and train again to ask it questions.',
  TOO_LARGE: 'The result is complete, but the trained model is too large to be kept. With smaller settings, such as fewer trees or smaller layers, it can answer questions.',
  DISK_FULL: 'The result is complete, but there was no room for the trained model at that moment. Train it again later, or in this browser, to ask it questions.',
}

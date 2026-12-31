// What the rooms process and the page agree on. This folder (services/rooms/shared)
// is the source; the website has a copy in src/components/play/shared, made by
// scripts/share-rooms.mjs. shared.json holds a hash of every file, and a test on
// either side fails when a file and its hash differ.

export const PROTOCOL = 1;

export const TPS = 128;                 // steps a second, counted on the server's clock
export const STEP_MS = 1000 / TPS;
export const DT = 1 / TPS;              // seconds of one step
export const ticks = (seconds) => Math.round(seconds * TPS);

export const COUNTDOWN = ticks(3);
// Steps a hit may look back at most: 27. They are 150 ms of the line and the 60 ms by
// which a page shows the others later, so that they move smoothly.
export const REWIND = Math.floor(210 / STEP_MS);
/**
 * How far back this player can really see the others, whatever their page claims: the
 * way there and back as the SERVER measured it, two pictures, and a little for an
 * uneven line. `every`: steps from one picture to the next.
 */
export const mostSeen = (tripMs, every) => Math.min(REWIND, Math.ceil(tripMs / STEP_MS) + 2 * every + 5);
export const EARLY = 40;               // steps an input may be ahead of the server
export const BACK_WITHIN = ticks(30);   // a seat is kept this long for somebody whose line is gone

export const LIMITS = {
  message: 1024,          // bytes
  inputs: 60,             // a second and player
  controls: 8,            // JSON messages a second and connection
  name: [2, 14],
  characters: 8,          // for one browser
  watchers: 20,           // in one room
};

// The first byte of a binary message.
export const BIN = {
  INPUT: 0x01,            // page:   u8, u16 tick, u8 seen, then what the game's input.write wrote
  PING: 0x02,             // page:   u8, u32 the page's own milliseconds, comes back unchanged
  FULL: 0x81,             // server: u8, u16 tick, then everything the game's write() wrote
  DELTA: 0x82,            // server: u8, u16 tick, then diff() against the picture before
  PONG: 0x83,             // server: u8, u32 as sent, u32 tick, u8 parts of 256 of a step, i8 margin
};

/** The whole tick for the low 16 bits of one, near a tick that is known. */
export const wholeTick = (low, near) => near + (((low - near) & 0xffff) ^ 0x8000) - 0x8000;

export const STATUS = { GATHER: 'gather', COUNTDOWN: 'countdown', PLAYING: 'playing', RESULT: 'result' };

// The only things players can tell each other. The page has a drawing or a
// sentence for each; the server knows the names alone.
export const REACTIONS = ['wave', 'laugh', 'wow', 'heart', 'clap', 'cry', 'fire', 'think'];
export const SENTENCES = ['Good luck!', 'Well played!', 'That was close!', 'One more?', 'Nice shot!', 'Oops!', 'Thanks!', 'I have to go.'];
export const SAYINGS = [...REACTIONS, ...SENTENCES];

// Five simple landscapes, one for each colour of Magic, in a frame of 100 by 70.
// Our own drawings: for cards without a picture and for the card of the module
// (scripts/card-drawings.mjs).
export const CARD_ART = {
  W: { bg: '#f5e9c8', ink: '#8a7a4c', art: '<rect width="100" height="70" fill="#fde9b0"/><circle cx="50" cy="34" r="15" fill="#fff7d6"/><g stroke="#f4c95d" stroke-width="2.4"><path d="M50 6v9M50 53v9M22 34h9M69 34h9M30 14l6 6M64 48l6 6M70 14l-6 6M36 48l-6 6"/></g><path d="M0 70V56q25-12 50 0t50-2v16z" fill="#c9a95a"/>' },
  U: { bg: '#8fc7ee', ink: '#1d5f94', art: '<rect width="100" height="70" fill="#0e3a63"/><circle cx="74" cy="18" r="8" fill="#d9f1ff"/><g fill="none" stroke="#7fd0ff" stroke-width="4"><path d="M0 40q12-12 25 0t25 0 25 0 25 0"/><path d="M-12 53q12-12 25 0t25 0 25 0 25 0 25 0" stroke="#3b9fe0"/><path d="M0 66q12-12 25 0t25 0 25 0 25 0" stroke="#1f7dc0"/></g>' },
  B: { bg: '#8d8791', ink: '#2a2530', art: '<rect width="100" height="70" fill="#1a1523"/><circle cx="62" cy="26" r="16" fill="#cfc4e0"/><circle cx="54" cy="22" r="15" fill="#1a1523"/><path d="M0 70l16-26 10 14 14-30 14 26 12-12 14 16 20-18v30z" fill="#0b0811"/>' },
  R: { bg: '#ec9a7c', ink: '#97301c', art: '<rect width="100" height="70" fill="#3a0f0a"/><path d="M10 70l28-44 8 8 8-8 32 44z" fill="#6b1d10"/><path d="M38 26l8 8 8-8q-3-16-8-22-5 8-8 22z" fill="#ffb347"/><path d="M44 34q-2 12 4 18t-2 18" stroke="#ff7a2f" stroke-width="5" fill="none"/>' },
  G: { bg: '#a3cf9b', ink: '#24633a', art: '<rect width="100" height="70" fill="#c5e8b0"/><g fill="#2f7d46"><path d="M24 10l16 30H8z"/><path d="M24 24l20 34H4z"/><path d="M68 4l18 34H50z"/><path d="M68 20l22 40H46z"/></g><path d="M0 70V58q50-10 100 0v12z" fill="#1d5a31"/>' },
}

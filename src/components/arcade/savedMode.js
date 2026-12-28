// Saved difficulty + custom tunables for Codex games.
//
// Games read these in their useState initialisers so the very first board is
// already built with the saved mode. (GameShell writes the same keys.)
// Loading them later, from an effect, left the picker saying "Hard" over a
// game that had been set up as "Medium".
//
// Pre-2026-09 `arcade.<slug>.*` entries are copied forward on first read.

export const DIFFICULTY_KEY = (slug) => `codex.${slug}.difficulty`
export const CUSTOM_KEY     = (slug) => `codex.${slug}.custom`

function readJSONWithMigration(newKey, legacyKey) {
  try {
    const raw = localStorage.getItem(newKey)
    if (raw) return JSON.parse(raw)
    const legacy = localStorage.getItem(legacyKey)
    if (!legacy) return null
    try { localStorage.setItem(newKey, legacy) } catch { /* private mode */ }
    return JSON.parse(legacy)
  } catch { return null }
}

export function writeJSON(key, val) {
  try { localStorage.setItem(key, JSON.stringify(val)) } catch { /* private mode */ }
}

export function savedDifficulty(slug, fallback = 'Medium', modes = ['Easy', 'Medium', 'Hard', 'Custom']) {
  const stored = readJSONWithMigration(DIFFICULTY_KEY(slug), `arcade.${slug}.difficulty`)
  return modes.includes(stored) ? stored : fallback
}

// Schema is the source of truth: unknown keys are dropped, missing or
// out-of-range ones fall back to the schema default.
export function savedCustom(slug, schema) {
  const stored = readJSONWithMigration(CUSTOM_KEY(slug), `arcade.${slug}.custom`) || {}
  return Object.fromEntries(Object.entries(schema).map(([k, spec]) => {
    const v = stored[k]
    return [k, typeof v === 'number' && v >= spec.min && v <= spec.max ? v : spec.default]
  }))
}

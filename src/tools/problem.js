// A mistake the visitor can mend. Its message is shown as it is; anything else
// that is thrown becomes a general sentence (parts/Note.jsx).
export class Problem extends Error { name = "Problem"; }
export const problem = (message) => { throw new Problem(message); };

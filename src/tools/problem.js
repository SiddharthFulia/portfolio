// A mistake the visitor can mend. Its message is shown as it is; anything else
// that is thrown becomes a general sentence (parts/Note.jsx).
export class Problem extends Error { name = "Problem"; }
// `at` is where it is in the text, [from, to]: a text tool then offers to show the place.
export const problem = (message, at) => { throw Object.assign(new Problem(message), at && { at }); };

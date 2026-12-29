const WORDS = ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve']

/** 9 → "Nine", for the start of a sentence. From thirteen on, the number itself. */
export const inWords = (n) => WORDS[n] ?? String(n)

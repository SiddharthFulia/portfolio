// The set of pieces somebody has chosen on /chess.
export const chosenPieces = () => { try { return localStorage.getItem('sid-chess-pieces') || 'cburnett' } catch { return 'cburnett' } }

// The parts by name: the callouts of the exploded view, and the same list as
// plain text where nothing is drawn live.
//   side    the column it stands in, in the order of the stack
//   at      the spot on the part where its line ends: x, y, height (mm)
export const LABELS = [
  { id: 'shroud', side: 'left', name: 'Shroud', text: 'Holds the fans and guides the air.', at: [-150, 6, 41] },
  { id: 'fins', side: 'left', name: 'Fin stack', text: 'Thin plates that hand the heat to the air.', at: [-138, -40, 20] },
  { id: 'chamber', side: 'left', name: 'Vapour chamber', text: 'Spreads the heat of the chip.', at: [-58, -33, 8] },
  { id: 'memory', side: 'left', name: 'Memory', text: 'Keeps the model close to the chip.', at: [-44, -36, 3] },
  { id: 'power', side: 'left', name: 'Power stage', text: 'Turns the supply into what the chip can use.', at: [-102, -20, 8] },
  { id: 'bracket', side: 'left', name: 'Bracket', text: 'Bolts the card to the case.', at: [-160, -56, 20] },
  { id: 'fans', side: 'right', name: 'Fans', text: 'Neighbours turn against each other.', at: [138, 6, 38] },
  { id: 'pipes', side: 'right', name: 'Heat pipes', text: 'Carry the heat to the far fins.', at: [120, -38, 21] },
  { id: 'chip', side: 'right', name: 'Chip', text: 'Does the work.', at: [13, -10, 5] },
  { id: 'plug', side: 'right', name: 'Power plug', text: 'The cable from the power supply ends here.', at: [114, 50, 12] },
  { id: 'board', side: 'right', name: 'Circuit board', text: 'Every line leads to the chip.', at: [134, -30, 1] },
  { id: 'backplate', side: 'right', name: 'Backplate', text: 'Keeps the board straight.', at: [148, -22, -3] },
];

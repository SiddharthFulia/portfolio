export const RULES = [
  { heading: 'Goal', body: 'Tear down the red castle and keep your own. You start with two peasants, the enemy with three. On Hard a side is beaten only when all its houses are gone.\nThe score is 300 minus the seconds it took, and 10 for each of your people.' },
  { heading: 'Controls', body: 'Press one of your people to pick them, twice for all of that kind, or draw a box around several. If soldiers and peasants are in the box, the soldiers are picked; with Shift you add to those you have.\nRight-click, or a tap on a touch screen, sends them: to gold or wood to gather, to an enemy to attack, else to that place.\nThe pictures under the map build houses and train people; a number on one tells how many are in training. Hold 1, 2, 3 or 4 to train several.\nOn an upright phone a finger draws the map along, a tap in the small map goes there, and the buttons pick all peasants or all soldiers.\nB, V and T pick a farm, barracks or tower; the light places show where it may stand.\nQ picks the peasants who have nothing to do, then all of them, W the soldiers, E everybody.\nWith keys only: the arrows move a mark over the map, Enter sends them there or builds.\nF shows or hides the mist.' },
  { heading: 'Economy', body: 'Send peasants to gold or wood: they gather it and carry it home by themselves until it runs out. More peasants bring more. A peasant who was just trained waits at the castle for work.' },
  { heading: 'Buildings', body: 'Castle: trains peasants.\nFarm: room for 6 more people.\nBarracks: trains swords, archers and riders.\nTower: shoots at enemies within five tiles.' },
  { heading: 'Who beats whom', body: 'Swords beat riders, riders beat archers, archers beat swords. The right one does 1.6 times the damage, the wrong one 0.7 times. Mix your army.' },
  { heading: 'The enemy', body: 'They gather, build and train as you do, and when their army is big enough it marches on your castle. A horn tells you. The more aggressive they are, the faster they build, the more peasants they have and the fewer soldiers they wait for. From Medium on their first soldiers can be at your castle after a minute and a half: have a barracks and some soldiers by then.' },
  { heading: 'Difficulty', body: 'Easy starts with 300 gold and 150 wood, your people see far and the enemy is timid. Medium starts with 120 and 60, and the enemy has 200 gold. Hard starts with 60 and 30, with short sight and an aggressive enemy, and every house must fall. Custom sets the gold of both sides, the sight, the enemy and whether the castle alone decides.' },
]

export const DIFFICULTIES = {
  Easy:   { startGold: 300, fogRadius: 8, aiAggro: 0.3, enemyGold: 100, victoryHQOnly: true },
  Medium: { startGold: 120, fogRadius: 6, aiAggro: 1.0, enemyGold: 200, victoryHQOnly: true },
  Hard:   { startGold: 60,  fogRadius: 4, aiAggro: 1.8, enemyGold: 100, victoryHQOnly: false },
}

export const CUSTOM_SCHEMA = {
  startGold: { label: 'Starting gold', min: 40, max: 400, step: 10, default: 120 },
  fogRadius: { label: 'Sight radius',    min: 3,  max: 10,  step: 1,  default: 6 },
  aiAggro:   { label: 'Aggression of the enemy', min: 0.2, max: 2.5, step: 0.1, default: 1.0 },
  enemyGold: { label: 'Gold of the enemy', min: 40, max: 400, step: 10, default: 100 },
  victoryHQOnly: { label: 'The castle decides', min: 0, max: 1, step: 1, default: 1 },
}

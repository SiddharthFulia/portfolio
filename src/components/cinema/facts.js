// The facts every shot of a film shares: [field, name, example].
export const FIELDS = {
  world: [
    ['subject', 'Who', 'young woman astronaut, athletic, mid-twenties'],
    ['wardrobe', 'Clothes', 'white damaged suit, orange stripe, gold visor'],
    ['environment', 'Place', 'wet black sand, cyan crystals, twin red suns'],
    ['lighting', 'Light', 'warm sunset from the right, cool cyan from the left'],
    ['camera', 'Look', 'anamorphic 50mm, soft halation, fine grain'],
    ['palette', 'Colours', 'obsidian, cyan, amber, ember red'],
  ],
  physicalState: [
    ['screenDirection', 'Direction on screen', 'left_to_right'],
    ['subjectMotion', 'How they move', 'walking forward slowly'],
    ['windDirection', 'Wind', 'left_to_right'],
    ['snowDirection', 'Snow', 'left_to_right or not_applicable'],
    ['weatherIntensity', 'Weather', 'light, medium, heavy or none'],
    ['terrain', 'Ground', 'snow-covered rocky mountain pass'],
    ['timeOfDay', 'Time of day', 'golden hour'],
  ],
  cameraState: [
    ['lens', 'Lens', '35mm anamorphic'],
    ['height', 'Height', 'eye level'],
    ['movement', 'Move', 'slow forward tracking'],
    ['energy', 'Energy', 'calm, tense'],
    ['stabilization', 'Steadiness', 'slightly handheld'],
  ],
  emotionArc: [
    ['start', 'At the start', 'searching and alert'],
    ['middle', 'In the middle', 'the leader senses something'],
    ['end', 'At the end', 'reveal and recognition'],
  ],
}

// What the audio page can do, in the words it uses.

// Lip sync has a page of its own; ?kind=lipsync still leads there.
export const KINDS = [
  { value: 'music', group: 'make', label: 'Music', model: 'musicgen', by: 'MusicGen', button: 'Make the music',
    ask: 'Describe the music', placeholder: 'Upbeat synthwave with driving bass and warm pads', note: 'Say the style, the instruments, the speed and the mood.' },
  { value: 'sfx', group: 'make', label: 'Effects', model: 'stable-audio', by: 'Stable Audio Open', button: 'Make the sound',
    ask: 'Describe the sound', placeholder: 'Thunder rolling through a cathedral, fading slowly', note: 'One sound or one place works best.' },
  { value: 'fast-tts', group: 'voice', label: 'Instant', model: 'browser-or-cloud' },
  { value: 'tts', group: 'voice', label: 'Expressive', model: 'bark', by: 'Bark', button: 'Say it',
    ask: 'What should it say?', placeholder: 'Hey everyone, welcome back! Today we try something new.', note: 'Commas, dots and question marks change how it is said.' },
  { value: 'voice-clone', group: 'voice', label: 'Clone', model: 'xtts-v2', by: 'XTTS-v2', button: 'Speak in this voice',
    ask: 'What should the voice say?', placeholder: 'The text you want to hear in this voice' },
  { value: 'voice-sing', group: 'voice', label: 'Sing', model: 'xtts-v2+rvc', by: 'XTTS-v2 and RVC', button: 'Sing it',
    ask: 'What should it sing?', placeholder: 'The lyrics, one line below the other' },
  { value: 'stt', group: 'listen', label: 'Write it down', model: 'whisper', by: 'Whisper', button: 'Write it down' },
  { value: 'separate', group: 'listen', label: 'Split a song', model: 'htdemucs', by: 'Demucs', button: 'Split the song' },
  { value: 'lipsync', model: 'latentsync' },
]
export const kindOf = (value) => KINDS.find((k) => k.value === value) || KINDS[0]

export const GROUPS = [
  { key: 'make', label: 'Make a sound' },
  { key: 'voice', label: 'Voices' },
  { key: 'listen', label: 'Listen' },
]
export const kindsIn = (group) => KINDS.filter((k) => k.group === group).map((k) => ({ key: k.value, label: k.label }))

// Clip length limits in seconds.
export const durationRange = (kind) => [kind === 'tts' ? 1 : 3, kind === 'sfx' ? 47 : kind === 'music' ? 30 : 20]

export const STEMS = [
  { key: 'vocals', label: 'Voice', hue: 'var(--rose)' },
  { key: 'drums', label: 'Drums', hue: 'rgb(var(--accent-c))' },
  { key: 'bass', label: 'Bass', hue: 'var(--cat-sim)' },
  { key: 'other', label: 'The rest', hue: 'var(--cat-eng)' },
]

// The language of the text for a cloned voice (XTTS-v2 knows these sixteen).
export const CLONE_LANGUAGES = [
  { value: 'en', label: 'English' },
  { value: 'hi', label: 'Hindi' },
  { value: 'es', label: 'Spanish' },
  { value: 'fr', label: 'French' },
  { value: 'de', label: 'German' },
  { value: 'it', label: 'Italian' },
  { value: 'pt', label: 'Portuguese' },
  { value: 'pl', label: 'Polish' },
  { value: 'tr', label: 'Turkish' },
  { value: 'ru', label: 'Russian' },
  { value: 'nl', label: 'Dutch' },
  { value: 'cs', label: 'Czech' },
  { value: 'ar', label: 'Arabic' },
  { value: 'zh-cn', label: 'Chinese' },
  { value: 'ja', label: 'Japanese' },
  { value: 'ko', label: 'Korean' },
]

// A hint for Whisper. Empty: it finds out by itself, which works for clips of
// ten seconds and more.
export const HEARD_LANGUAGES = [
  { value: '', label: 'Find out by itself' },
  { value: 'en', label: 'English' },
  { value: 'hi', label: 'Hindi' },
  { value: 'es', label: 'Spanish' },
  { value: 'fr', label: 'French' },
  { value: 'de', label: 'German' },
  { value: 'it', label: 'Italian' },
  { value: 'ja', label: 'Japanese' },
  { value: 'ko', label: 'Korean' },
  { value: 'zh', label: 'Chinese' },
  { value: 'pt', label: 'Portuguese' },
  { value: 'ru', label: 'Russian' },
  { value: 'ar', label: 'Arabic' },
  { value: 'tr', label: 'Turkish' },
  { value: 'nl', label: 'Dutch' },
]

// The most usable of Bark's voices (it takes any "v2/<language>_speaker_<n>").
// In each language the one that keeps to its text best comes first. Male and female are measured by the
// height of the voice; where that lies between the two, the label says lighter and deeper.
const voice = (id, label) => ({ value: `v2/${id}`, label })
// Chosen until somebody picks another. Some voices, en_speaker_0 above all, like to say half a sentence of their own first.
export const USUAL_VOICE = 'v2/en_speaker_6'
export const VOICES = [
  { label: 'English', options: [
    voice('en_speaker_6', 'English, male, clear'),
    voice('en_speaker_9', 'English, female, warm'),
    voice('en_speaker_3', 'English, male, casual'),
    voice('en_speaker_5', 'English, male, calm'),
    voice('en_speaker_2', 'English, male, deep'),
    voice('en_speaker_1', 'English, male, narrator'),
    voice('en_speaker_4', 'English, male, energetic'),
    voice('en_speaker_7', 'English, male, husky'),
    voice('en_speaker_8', 'English, male, smooth'),
    voice('en_speaker_0', 'English, male, neutral'),
  ] },
  { label: 'Hindi', options: [
    voice('hi_speaker_3', 'Hindi, female, clear'),
    voice('hi_speaker_0', 'Hindi, female'),
    voice('hi_speaker_2', 'Hindi, male, deep'),
    voice('hi_speaker_8', 'Hindi, male, casual'),
    voice('hi_speaker_5', 'Hindi, male, narrator'),
  ] },
  { label: 'More languages', options: [
    voice('es_speaker_0', 'Spanish, male'),
    voice('es_speaker_8', 'Spanish, female'),
    voice('fr_speaker_5', 'French, female'),
    voice('fr_speaker_0', 'French, male'),
    voice('de_speaker_3', 'German, female, clear'),
    voice('de_speaker_6', 'German, male'),
    voice('de_speaker_8', 'German, female'),
    voice('it_speaker_0', 'Italian, lighter voice'),
    voice('it_speaker_4', 'Italian, deeper voice'),
    voice('ja_speaker_4', 'Japanese, female, clear'),
    voice('ja_speaker_0', 'Japanese, female'),
    voice('ko_speaker_0', 'Korean, female'),
    voice('ko_speaker_3', 'Korean, male, deep'),
    voice('zh_speaker_6', 'Mandarin, female'),
    voice('zh_speaker_0', 'Mandarin, male'),
    voice('pt_speaker_0', 'Portuguese, lighter voice'),
    voice('pt_speaker_4', 'Portuguese, male, deep'),
    voice('ru_speaker_5', 'Russian, female'),
    voice('ru_speaker_0', 'Russian, male'),
    voice('tr_speaker_0', 'Turkish, male'),
    voice('pl_speaker_0', 'Polish, male'),
  ] },
]

// Google's voices behind the instant tool.
export const CLOUD_VOICES = [
  { value: 'en-US-Standard-A', label: 'English (US), female A' },
  { value: 'en-US-Standard-B', label: 'English (US), male B' },
  { value: 'en-US-Standard-C', label: 'English (US), female C' },
  { value: 'en-US-Standard-D', label: 'English (US), male D' },
  { value: 'en-GB-Standard-A', label: 'English (UK), female A' },
  { value: 'en-GB-Standard-B', label: 'English (UK), male B' },
  { value: 'en-IN-Standard-A', label: 'English (India), female A' },
  { value: 'en-IN-Standard-B', label: 'English (India), male B' },
  { value: 'hi-IN-Standard-A', label: 'Hindi, female' },
  { value: 'hi-IN-Standard-B', label: 'Hindi, male' },
]

// Sounds made here before, in public/cards/audio. `peaks` is their shape, so the
// page can draw them without loading them.
export const SAMPLES = [
  { id: 'music', kind: 'music', name: 'Synthwave', seconds: 10, by: 'MusicGen',
    text: 'upbeat synthwave with driving analog bass, shimmering pads, gated reverb snares, 120 BPM, nostalgic 80s mood',
    peaks: [57,44,42,77,83,44,52,86,90,42,45,65,62,79,93,75,88,36,52,69,76,40,52,66,99,48,52,69,76,79,90,62,82,36,52,64,79,34,59,68,90,43,61,73,78,68,80,74,92,38,47,75,64,33,57,83,100,41,55,77,74,83,79,67,82,40,56,70,73,45,50,70,94,44,60,66,52,88,87,41] },
  { id: 'thunder', kind: 'sfx', name: 'Thunder', seconds: 10, by: 'Stable Audio Open',
    text: 'thunderclap echoing in a cathedral, deep low-end rumble, long reverb tail fading to silence',
    peaks: [0,3,9,23,17,54,64,57,90,100,67,63,45,40,30,33,32,30,20,23,21,25,23,18,16,16,16,17,13,12,13,10,8,9,9,9,6,7,5,7,6,5,6,4,4,5,6,4,4,4,4,3,3,3,4,3,3,3,3,2,2,2,2,2,1,3,2,2,2,1,1,1,1,0,0,0,0,0,0,0] },
  { id: 'rain', kind: 'sfx', name: 'Rain', seconds: 10, by: 'Stable Audio Open',
    text: 'gentle rain falling on a quiet city street at night, distant traffic, occasional puddle splash, melancholy mood',
    peaks: [29,53,48,40,54,37,37,24,33,48,48,66,42,53,35,33,45,53,39,38,40,31,35,39,34,33,35,51,37,36,53,37,27,42,53,31,36,49,35,51,40,24,48,37,32,34,33,36,49,39,64,40,41,46,52,56,49,54,43,36,41,36,56,100,30,100,54,65,67,35,90,51,47,42,74,79,52,57,59,35] },
  { id: 'voice', kind: 'tts', name: 'A voice', seconds: 8, by: 'Bark',
    text: 'Hey everyone, welcome back to the channel! Today we are diving into something really fun, let me show you.',
    peaks: [17,94,99,85,38,75,59,52,34,16,0,0,63,75,48,44,69,66,4,42,49,12,60,59,45,18,0,0,0,0,4,55,80,100,55,92,90,49,86,69,54,53,38,45,4,67,32,53,50,34,66,65,53,3,79,68,20,6,0,0,0,6,80,56,56,38,23,95,77,49,43,15,0,0,0,0,0,0,0,0] },
]

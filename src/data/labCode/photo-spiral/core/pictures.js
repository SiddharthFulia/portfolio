// Drawn with CSS, the top layer first, so that nothing has to load. Put your own photos in their place:
// 'url(/one.jpg) center / cover'. Ten or more look best, and not as many as stand in one turn: then the
// same picture would always stand behind itself.
export const PICTURES = [
  [ // sunset
    'linear-gradient(#0000 64%, #27407a 64.5%, #5b86c4)',
    'radial-gradient(circle at 50% 62%, #fff1c9 22%, #0000 22.5%)',
    'linear-gradient(#f2545b, #ffb56b 64%)',
  ],
  [ // hills at night
    'radial-gradient(circle at 20% 118%, #14213d 44%, #0000 44.5%)',
    'radial-gradient(circle at 90% 124%, #28477a 52%, #0000 52.5%)',
    'radial-gradient(circle at 70% 24%, #f7f3e3 9%, #0000 9.5%)',
    'linear-gradient(#232a63, #8a5fa8)',
  ],
  ['repeating-linear-gradient(135deg, #f7b801 0 12%, #f18701 0 24%, #7678ed 0 36%, #3d348b 0 48%)'],
  [ // flower
    'radial-gradient(circle at 50% 50%, #ffe66d 13%, #0000 13.5%)',
    'repeating-conic-gradient(from 0deg at 50% 50%, #ff6b6b 0 15deg, #ffa69e 0 30deg)',
  ],
  ['repeating-radial-gradient(circle at 0% 100%, #06d6a0 0 9%, #118ab2 0 18%, #073b4c 0 27%)'],
  [ // moon with a ring
    'radial-gradient(circle at 50% 46%, #ffc8dd 24%, #0000 24.5% 31%, #ffafcc 31.5% 38%, #0000 38.5%)',
    'linear-gradient(#5e2a84, #b5479b)',
  ],
  [ // pyramid
    'conic-gradient(from 150deg at 50% 22%, #e9ecef 0 30deg, #adb5bd 0 60deg, #0000 0)',
    'linear-gradient(#a2d2ff, #edf6f9 70%, #588157 70.5%)',
  ],
  [ // two discs
    'radial-gradient(circle at 34% 40%, #ff4d6dcc 27%, #0000 27.5%)',
    'radial-gradient(circle at 66% 60%, #4361eecc 27%, #f8f4e8 27.5%)',
  ],
  ['radial-gradient(circle at 50% 100%, #1b4332 30%, #2d6a4f 30.5% 46%, #52b788 46.5% 62%, #d8f3dc 62.5%)'],
  [ // glow
    'radial-gradient(circle at 72% 30%, #ffd6ff, #c77dff 22%, #0000 60%)',
    'linear-gradient(160deg, #10002b, #3c096c)',
  ],
  [ // dunes
    'radial-gradient(circle at 110% 60%, #9b2226 48%, #0000 48.5%)',
    'radial-gradient(circle at -10% 90%, #ca6702 58%, #0000 58.5%)',
    'linear-gradient(#e9d8a6, #ee9b00)',
  ],
].map((layers) => layers.join())

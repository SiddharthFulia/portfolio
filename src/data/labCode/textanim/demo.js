// Seven effects are CSS alone: one component per kit, and the style from <effect>/.
// Scramble needs a little JavaScript, so it has components of its own. The Tailwind
// version is one file per effect, in the same folders.
const mixed = ['wave', 'bounce', 'fadeIn', 'elastic', 'scramble'] // from the first colour to the second

const files = ({ effect }) => {
  const css = `${effect}/AnimatedText.module.css`
  const tailwind = `${effect}/AnimatedText.jsx`
  if (effect !== 'scramble') {
    return {
      react: ['react/AnimatedText.jsx', css],
      tailwind: [tailwind],
      next: ['next/AnimatedText.tsx', css],
      vue: ['vue/AnimatedText.vue'],
      svelte: ['svelte/AnimatedText.svelte'],
      angular: ['angular/animated-text.ts'],
      html: ['html/animated-text.html'],
    }
  }
  const [core, typed] = ['core/startScramble.js', 'core/startScramble.ts']
  return {
    react: ['scramble-react/AnimatedText.jsx', core, css],
    tailwind: [tailwind, core],
    next: ['scramble/AnimatedText.tsx', typed, css],
    vue: ['scramble/AnimatedText.vue', core],
    svelte: ['scramble/AnimatedText.svelte', core],
    angular: ['scramble/animated-text.ts', typed],
    html: ['scramble/animated-text.html'],
  }
}

export default {
  values: { effect: 'typewriter', text: 'Hello World!', pace: 80, first: '#22d3ee', second: '#a855f7' },
  choices: { effect: ['typewriter', 'wave', 'bounce', 'fadeIn', 'rainbow', 'scramble', 'elastic', 'karaoke'] },
  only: {
    first: ({ effect }) => effect !== 'rainbow',
    second: ({ effect }) => mixed.includes(effect),
  },
  files,
  use: {
    react: '<AnimatedText text="Your words" />',
    tailwind: '<AnimatedText text="Your words" />',
    next: '<AnimatedText text="Your words" />',
    vue: '<AnimatedText text="Your words" />',
    svelte: '<AnimatedText text="Your words" />',
    angular: '<app-animated-text text="Your words" />',
  },
}

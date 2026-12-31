const PLAIN = ['core/startSpiral.js', 'core/pictures.js']
const TYPED = ['core/startSpiral.ts', 'core/pictures.ts']
const CSS = 'core/PhotoSpiral.module.css'

export default {
  values: { round: 14, speed: 1, light: '#ffd9a0' },
  files: {
    react: ['react/PhotoSpiral.jsx', ...PLAIN, CSS],
    tailwind: ['tailwind/PhotoSpiral.jsx', ...PLAIN],
    next: ['next/PhotoSpiral.tsx', ...TYPED, CSS],
    vue: ['vue/PhotoSpiral.vue', ...PLAIN],
    svelte: ['svelte/PhotoSpiral.svelte', ...PLAIN],
    angular: ['angular/photo-spiral.ts', ...TYPED],
    html: ['html/photo-spiral.html'],
  },
}

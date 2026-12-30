const [CORE, TYPED, CSS] = ['core/shatter.js', 'core/shatter.ts', 'core/ShatterCard.module.css']

export default {
  values: { cracks: 10, gravity: 2600, spin: 160 },
  files: {
    react: ['react/ShatterCard.jsx', CORE, CSS],
    tailwind: ['tailwind/ShatterCard.jsx', CORE],
    next: ['next/ShatterCard.tsx', TYPED, CSS],
    vue: ['vue/ShatterCard.vue', CORE],
    svelte: ['svelte/ShatterCard.svelte', CORE],
    angular: ['angular/shatter-card.ts', TYPED],
    html: ['html/shatter-card.html'],
  },
}

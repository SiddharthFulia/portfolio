const [CORE, TYPED, CSS] = ['core/startLife.js', 'core/startLife.ts', 'core/GameOfLife.module.css']

export default {
  values: { speed: 10 },
  files: {
    react: ['react/GameOfLife.jsx', CORE, CSS],
    tailwind: ['tailwind/GameOfLife.jsx', CORE],
    next: ['next/GameOfLife.tsx', TYPED, CSS],
    vue: ['vue/GameOfLife.vue', CORE],
    svelte: ['svelte/GameOfLife.svelte', CORE],
    angular: ['angular/game-of-life.ts', TYPED],
    html: ['html/game-of-life.html'],
  },
}

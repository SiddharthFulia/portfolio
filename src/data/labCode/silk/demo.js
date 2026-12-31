const [CORE, TYPED, CSS] = ['core/startSilk.js', 'core/startSilk.ts', 'core/Silk.module.css']

export default {
  values: { color: '#2b2536', shine: ['#ffe6c4', '#c04bff'], fold: 110, wind: 1 },
  files: {
    react: ['react/Silk.jsx', CORE, CSS],
    tailwind: ['tailwind/Silk.jsx', CORE],
    next: ['next/Silk.tsx', TYPED, CSS],
    vue: ['vue/Silk.vue', CORE],
    svelte: ['svelte/Silk.svelte', CORE],
    angular: ['angular/silk.ts', TYPED],
    html: ['html/silk.html'],
  },
}

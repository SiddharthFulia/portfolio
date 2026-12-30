const CSS = 'core/Aurora.module.css'

export default {
  values: { brightness: 1, pace: 1 },
  files: {
    react: ['react/Aurora.jsx', CSS],
    tailwind: ['tailwind/Aurora.jsx'],
    next: ['next/Aurora.tsx', CSS],
    vue: ['vue/Aurora.vue'],
    svelte: ['svelte/Aurora.svelte'],
    angular: ['angular/aurora.ts'],
    html: ['html/aurora.html'],
  },
  use: {
    react: '<Aurora><h1>Your title</h1></Aurora>',
    tailwind: '<Aurora><h1>Your title</h1></Aurora>',
    next: '<Aurora><h1>Your title</h1></Aurora>',
    vue: '<Aurora><h1>Your title</h1></Aurora>',
    svelte: '<Aurora><h1>Your title</h1></Aurora>',
    angular: '<app-aurora><h1>Your title</h1></app-aurora>',
  },
}

const CSS = 'core/Marquee.module.css'

export default {
  values: { seconds: 30, gap: 16 },
  files: {
    react: ['react/Marquee.jsx', CSS],
    tailwind: ['tailwind/Marquee.jsx'],
    next: ['next/Marquee.tsx', CSS],
    vue: ['vue/Marquee.vue'],
    svelte: ['svelte/Marquee.svelte'],
    angular: ['angular/marquee.ts'],
    html: ['html/marquee.html'],
  },
  use: {
    react: '<Marquee reverse />',
    vue: '<Marquee reverse />',
    svelte: '<Marquee reverse />',
    angular: '<app-marquee [reverse]="true" />',
  },
}

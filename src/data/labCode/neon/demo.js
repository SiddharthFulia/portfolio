const CSS = 'core/Neon.module.css'

export default {
  values: { text: 'Full-Stack AI', subtext: 'Engineer', color: '#00ffff', subcolor: '#ff32a0', glow: 1, flicker: 4 },
  files: {
    react: ['react/Neon.jsx', CSS],
    tailwind: ['tailwind/Neon.jsx'],
    next: ['next/Neon.tsx', CSS],
    vue: ['vue/Neon.vue'],
    svelte: ['svelte/Neon.svelte'],
    angular: ['angular/neon.ts'],
    html: ['html/neon.html'],
  },
}

const [CORE, TYPED, CSS] = ['core/startGlitch.js', 'core/startGlitch.ts', 'core/GlitchText.module.css']

export default {
  values: { text: 'GLITCH', damage: 50, size: 120, font: 'Courier New, monospace', color: '#ffffff', split: ['#ff0040', '#00ffff'], background: '#0a0a0a' },
  files: {
    react: ['react/GlitchText.jsx', CORE, CSS],
    tailwind: ['tailwind/GlitchText.jsx', CORE],
    next: ['next/GlitchText.tsx', TYPED, CSS],
    vue: ['vue/GlitchText.vue', CORE],
    svelte: ['svelte/GlitchText.svelte', CORE],
    angular: ['angular/glitch-text.ts', TYPED],
    html: ['html/glitch-text.html'],
  },
}

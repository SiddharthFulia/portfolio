const [CORE, TYPED, CSS] = ['core/startWave.js', 'core/startWave.ts', 'core/Wave.module.css']

export default {
  values: { shape: 'sine', amplitude: 90, frequency: 2, speed: 1.5, layers: 3, color: '#22d3ee', background: '#0a0a1a', grid: true },
  another: { shape: 'square' },
  files: {
    react: ['react/Wave.jsx', CORE, CSS],
    tailwind: ['tailwind/Wave.jsx', CORE],
    next: ['next/Wave.tsx', TYPED, CSS],
    vue: ['vue/Wave.vue', CORE],
    svelte: ['svelte/Wave.svelte', CORE],
    angular: ['angular/wave.ts', TYPED],
    html: ['html/wave.html'],
    python: ['python/wave.py'],
  },
  needs: { python: 'numpy and matplotlib' },
}

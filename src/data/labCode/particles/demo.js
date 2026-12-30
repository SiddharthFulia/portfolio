const [CORE, TYPED, CSS] = ['core/startParticles.js', 'core/startParticles.ts', 'core/ParticleField.module.css']

export default {
  values: { mode: 'attract', colors: ['#00ffff', '#ff00ff', '#ffff00', '#00ff00', '#ff6600'], limit: 800, size: 3, gravity: 50, lines: false },
  another: { mode: 'repel' },
  files: {
    react: ['react/ParticleField.jsx', CORE, CSS],
    tailwind: ['tailwind/ParticleField.jsx', CORE],
    next: ['next/ParticleField.tsx', TYPED, CSS],
    vue: ['vue/ParticleField.vue', CORE],
    svelte: ['svelte/ParticleField.svelte', CORE],
    angular: ['angular/particle-field.ts', TYPED],
    html: ['html/particle-field.html'],
  },
}

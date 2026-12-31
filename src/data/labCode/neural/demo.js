const [CORE, TYPED, CSS] = ['core/startNet.js', 'core/startNet.ts', 'core/ParticleNet.module.css']

export default {
  files: {
    react: ['react/ParticleNet.jsx', CORE, CSS],
    tailwind: ['tailwind/ParticleNet.jsx', CORE],
    next: ['next/ParticleNet.tsx', TYPED, CSS],
    vue: ['vue/ParticleNet.vue', CORE],
    svelte: ['svelte/ParticleNet.svelte', CORE],
    angular: ['angular/particle-net.ts', TYPED],
    html: ['html/particle-net.html'],
  },
}

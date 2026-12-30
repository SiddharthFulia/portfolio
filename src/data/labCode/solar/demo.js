const [CORE, TYPED, CSS] = ['core/startSolarSystem.js', 'core/startSolarSystem.ts', 'core/SolarSystem.module.css']

export default {
  files: {
    react: ['react/SolarSystem.jsx', CORE, CSS],
    tailwind: ['tailwind/SolarSystem.jsx', CORE],
    next: ['next/SolarSystem.tsx', TYPED, CSS],
    vue: ['vue/SolarSystem.vue', CORE],
    svelte: ['svelte/SolarSystem.svelte', CORE],
    angular: ['angular/solar-system.ts', TYPED],
    html: ['html/solar-system.html'],
  },
  needs: {
    react: 'three 0.180 or newer (npm install three)',
    tailwind: 'Tailwind CSS 3.4 or 4 and three 0.180 or newer (npm install three)',
    next: 'three 0.180 or newer (npm install three @types/three)',
    vue: 'three 0.180 or newer (npm install three)',
    svelte: 'three 0.180 or newer (npm install three)',
    angular: 'three 0.180 or newer (npm install three @types/three)',
    html: 'a connection: three.js 0.180 comes from cdn.jsdelivr.net',
  },
}

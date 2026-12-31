const [CORE, TYPED, CSS] = ['core/startCube.js', 'core/startCube.ts', 'core/Cube.module.css']

export default {
  files: {
    react: ['react/Cube.jsx', CORE, CSS],
    tailwind: ['tailwind/Cube.jsx', CORE],
    next: ['next/Cube.tsx', TYPED, CSS],
    vue: ['vue/Cube.vue', CORE],
    svelte: ['svelte/Cube.svelte', CORE],
    angular: ['angular/cube.ts', TYPED],
    html: ['html/cube.html'],
  },
}

const [CORE, TYPED, CSS] = ['core/startTorch.js', 'core/startTorch.ts', 'core/Flashlight.module.css']

export default {
  values: { radius: 190, lag: 90, darkness: 1, color: '#ffd08a' },
  files: {
    react: ['react/Flashlight.jsx', CORE, CSS],
    tailwind: ['tailwind/Flashlight.jsx', CORE],
    next: ['next/Flashlight.tsx', TYPED, CSS],
    vue: ['vue/Flashlight.vue', CORE],
    svelte: ['svelte/Flashlight.svelte', CORE],
    angular: ['angular/flashlight.ts', TYPED],
    html: ['html/flashlight.html'],
  },
  use: {
    react: '<Flashlight><h1>Hello</h1></Flashlight>',
    tailwind: '<Flashlight><h1>Hello</h1></Flashlight>',
    next: '<Flashlight><h1>Hello</h1></Flashlight>',
    vue: '<Flashlight><h1>Hello</h1></Flashlight>',
    svelte: '<Flashlight><h1>Hello</h1></Flashlight>',
    angular: '<app-flashlight><h1>Hello</h1></app-flashlight>',
  },
}

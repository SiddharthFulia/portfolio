const [CORE, TYPED, CSS] = ['core/startGlass.js', 'core/startGlass.ts', 'core/LiquidGlass.module.css']

export default {
  values: { width: 280, height: 170, zoom: 1.4, rim: 45 },
  files: {
    react: ['react/LiquidGlass.jsx', CORE, CSS],
    tailwind: ['tailwind/LiquidGlass.jsx', CORE],
    next: ['next/LiquidGlass.tsx', TYPED, CSS],
    vue: ['vue/LiquidGlass.vue', CORE],
    svelte: ['svelte/LiquidGlass.svelte', CORE],
    angular: ['angular/liquid-glass.ts', TYPED],
    html: ['html/liquid-glass.html'],
  },
  use: {
    react: '<LiquidGlass><h1>Hello</h1></LiquidGlass>',
    tailwind: '<LiquidGlass><h1>Hello</h1></LiquidGlass>',
    next: '<LiquidGlass><h1>Hello</h1></LiquidGlass>',
    vue: '<LiquidGlass><h1>Hello</h1></LiquidGlass>',
    svelte: '<LiquidGlass><h1>Hello</h1></LiquidGlass>',
    angular: '<app-liquid-glass><h1>Hello</h1></app-liquid-glass>',
  },
}

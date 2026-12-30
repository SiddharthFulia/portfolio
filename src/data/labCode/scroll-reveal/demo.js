const [CORE, TYPED, CSS] = ['core/startReveal.js', 'core/startReveal.ts', 'core/ScrollReveal.module.css']

export default {
  values: { from: 'bottom', seconds: 1.2, gap: 90, zoom: 1.25 },
  another: { from: 'left' },
  files: {
    react: ['react/ScrollReveal.jsx', CORE, CSS],
    tailwind: ['tailwind/ScrollReveal.jsx', CORE],
    next: ['next/ScrollReveal.tsx', TYPED, CSS],
    vue: ['vue/ScrollReveal.vue', CORE],
    svelte: ['svelte/ScrollReveal.svelte', CORE],
    angular: ['angular/scroll-reveal.ts', TYPED],
    html: ['html/scroll-reveal.html'],
  },
  use: {
    react: '<ScrollReveal><h1 data-reveal="words">Hello</h1></ScrollReveal>',
    tailwind: '<ScrollReveal><h1 data-reveal="words">Hello</h1></ScrollReveal>',
    next: '<ScrollReveal><h1 data-reveal="words">Hello</h1></ScrollReveal>',
    vue: '<ScrollReveal><h1 data-reveal="words">Hello</h1></ScrollReveal>',
    svelte: '<ScrollReveal><h1 data-reveal="words">Hello</h1></ScrollReveal>',
    angular: '<app-scroll-reveal><h1 data-reveal="words">Hello</h1></app-scroll-reveal>',
  },
}

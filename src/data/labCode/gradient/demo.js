const CSS = 'core/GradientBackground.module.css'

export default {
  values: { gradient: 'linear-gradient(135deg, #6366f1, #ec4899, #f59e0b)' },
  another: { gradient: 'conic-gradient(from 40deg, #00ff87, #60efff)' },
  files: {
    react: ['react/GradientBackground.jsx', CSS],
    tailwind: ['tailwind/GradientBackground.jsx'],
    next: ['next/GradientBackground.tsx', CSS],
    vue: ['vue/GradientBackground.vue'],
    svelte: ['svelte/GradientBackground.svelte'],
    angular: ['angular/gradient-background.ts'],
    html: ['html/gradient-background.html'],
  },
  use: {
    react: '<GradientBackground><h1>Hello</h1></GradientBackground>',
    tailwind: '<GradientBackground><h1>Hello</h1></GradientBackground>',
    next: '<GradientBackground><h1>Hello</h1></GradientBackground>',
    vue: '<GradientBackground><h1>Hello</h1></GradientBackground>',
    svelte: '<GradientBackground><h1>Hello</h1></GradientBackground>',
    angular: '<app-gradient-background><h1>Hello</h1></app-gradient-background>',
  },
}

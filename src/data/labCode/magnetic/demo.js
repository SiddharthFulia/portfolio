const [CORE, TYPED, CSS] = ['core/startMagnet.js', 'core/startMagnet.ts', 'core/MagneticButton.module.css']

export default {
  files: {
    react: ['react/MagneticButton.jsx', CORE, CSS],
    tailwind: ['tailwind/MagneticButton.jsx', CORE],
    next: ['next/MagneticButton.tsx', TYPED, CSS],
    vue: ['vue/MagneticButton.vue', CORE],
    svelte: ['svelte/MagneticButton.svelte', CORE],
    angular: ['angular/magnetic-button.ts', TYPED],
    html: ['html/magnetic-button.html'],
  },
  use: {
    react: '<MagneticButton onClick={start}>Get started</MagneticButton>',
    tailwind: '<MagneticButton onClick={start}>Get started</MagneticButton>',
    next: '<MagneticButton onClick={start}>Get started</MagneticButton>',
    vue: '<MagneticButton @press="start">Get started</MagneticButton>',
    svelte: '<MagneticButton onclick={start}>Get started</MagneticButton>',
    angular: '<app-magnetic-button (press)="start()">Get started</app-magnetic-button>',
  },
}

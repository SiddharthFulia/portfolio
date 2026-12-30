const CSS = 'core/ShadowCard.module.css'

export default {
  values: { shadows: ['0px 8px 24px 0px #22d3ee60'], card: '#1f2937', behind: '#111827', corners: 16, size: 180 },
  another: { shadows: ['0px 1px 2px 0px #00000020', 'inset 0px 0px 20px -5px #a855f760'] },
  only: { behind: (_, kit) => kit === 'html' }, // a component has your page behind it
  files: {
    react: ['react/ShadowCard.jsx', CSS],
    tailwind: ['tailwind/ShadowCard.jsx'],
    next: ['next/ShadowCard.tsx', CSS],
    vue: ['vue/ShadowCard.vue'],
    svelte: ['svelte/ShadowCard.svelte'],
    angular: ['angular/shadow-card.ts'],
    html: ['html/shadow-card.html'],
  },
  use: {
    react: '<ShadowCard>Hello</ShadowCard>',
    tailwind: '<ShadowCard>Hello</ShadowCard>',
    next: '<ShadowCard>Hello</ShadowCard>',
    vue: '<ShadowCard>Hello</ShadowCard>',
    svelte: '<ShadowCard>Hello</ShadowCard>',
    angular: '<app-shadow-card>Hello</app-shadow-card>',
  },
}

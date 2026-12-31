const CSS = 'core/MorphingBlob.module.css'

export default {
  values: { colors: ['#25e2f4', '#8c2bee', '#e830ab', '#0d7ff2'], hues: 36, size: 300, seconds: 15 },
  files: {
    react: ['react/MorphingBlob.jsx', CSS],
    tailwind: ['tailwind/MorphingBlob.jsx'],
    next: ['next/MorphingBlob.tsx', CSS],
    vue: ['vue/MorphingBlob.vue'],
    svelte: ['svelte/MorphingBlob.svelte'],
    angular: ['angular/morphing-blob.ts'],
    html: ['html/morphing-blob.html'],
  },
}

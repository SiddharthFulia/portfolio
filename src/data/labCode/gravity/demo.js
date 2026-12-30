const [CORE, TYPED, CSS] = ['core/startGravity.js', 'core/startGravity.ts', 'core/Gravity.module.css']

export default {
  files: {
    react: ['react/Gravity.jsx', CORE, CSS],
    tailwind: ['tailwind/Gravity.jsx', CORE],
    next: ['next/Gravity.tsx', TYPED, CSS],
    vue: ['vue/Gravity.vue', CORE],
    svelte: ['svelte/Gravity.svelte', CORE],
    angular: ['angular/gravity.ts', TYPED],
    html: ['html/gravity.html'],
  },
}

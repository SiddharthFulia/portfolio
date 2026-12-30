const [CORE, TYPED, CSS] = ['core/startWarp.js', 'core/startWarp.ts', 'core/Warp.module.css']

export default {
  files: {
    react: ['react/Warp.jsx', CORE, CSS],
    tailwind: ['tailwind/Warp.jsx', CORE],
    next: ['next/Warp.tsx', TYPED, CSS],
    vue: ['vue/Warp.vue', CORE],
    svelte: ['svelte/Warp.svelte', CORE],
    angular: ['angular/warp.ts', TYPED],
    html: ['html/warp.html'],
  },
  use: { react: '<Warp stars={1500} />', tailwind: '<Warp stars={1500} />', next: '<Warp stars={1500} />', vue: '<Warp :stars="1500" />', svelte: '<Warp stars={1500} />', angular: '<app-warp [stars]="1500" />' },
}

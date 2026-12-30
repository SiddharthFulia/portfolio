const [CORE, TYPED, CSS] = ['core/startMandelbrot.js', 'core/startMandelbrot.ts', 'core/Mandelbrot.module.css']

export default {
  files: {
    react: ['react/Mandelbrot.jsx', CORE, CSS],
    tailwind: ['tailwind/Mandelbrot.jsx', CORE],
    next: ['next/Mandelbrot.tsx', TYPED, CSS],
    vue: ['vue/Mandelbrot.vue', CORE],
    svelte: ['svelte/Mandelbrot.svelte', CORE],
    angular: ['angular/mandelbrot.ts', TYPED],
    html: ['html/mandelbrot.html'],
  },
}

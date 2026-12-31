const [CORE, TYPED, CSS] = ['core/startMatrixRain.js', 'core/startMatrixRain.ts', 'core/MatrixRain.module.css']

export default {
  values: { color: '#00ff41', size: 14, speed: 20 },
  files: {
    react: ['react/MatrixRain.jsx', CORE, CSS],
    tailwind: ['tailwind/MatrixRain.jsx', CORE],
    next: ['next/MatrixRain.tsx', TYPED, CSS],
    vue: ['vue/MatrixRain.vue', CORE],
    svelte: ['svelte/MatrixRain.svelte', CORE],
    angular: ['angular/matrix-rain.ts', TYPED],
    html: ['html/matrix-rain.html'],
    python: ['python/matrix_rain.py'],
  },
  // in a terminal the glyphs are as big as the terminal's own
  only: { size: (values, kit) => kit !== 'python' },
  needs: { python: 'Python 3 and, on Windows only, windows-curses (pip install windows-curses)' },
}

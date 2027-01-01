// The development server for the page of the stage. Keeps its cache in the folder of CACHE, and writes nothing into node_modules.
//   PORT=4210 CACHE=<folder> node scripts/ml/stage/serve.mjs
import { tmpdir } from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import react from '@vitejs/plugin-react'
import { createServer } from 'vite'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..')
export async function serve({ port = Number(process.env.PORT || 4210), cache = process.env.CACHE || path.join(tmpdir(), 'ml-stage-vite'), fixed = true } = {}) {
  const server = await createServer({
    root, configFile: false, cacheDir: cache, plugins: [react()], logLevel: 'warn',
    optimizeDeps: { entries: ['scripts/ml/stage/index.html'], include: ['react', 'react-dom/client', 'antd', 'lucide-react', 'framer-motion', 'katex', 'three'] },
    server: { port, strictPort: fixed, fs: { strict: false }, hmr: false },
  })
  await server.listen()
  return server
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) { await serve(); console.log(`http://localhost:${process.env.PORT || 4210}/scripts/ml/stage/index.html`) }

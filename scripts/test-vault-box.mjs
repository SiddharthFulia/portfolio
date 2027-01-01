// When the box of the vault comes up by itself, and that it stays closed once somebody closed it:
//   node --test scripts/test-vault-box.mjs
// The real src/lib/vaultBox.js and src/api/request.js, with a server, a box and a clock of our own.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { build } from 'esbuild'
import { makeBox } from '../src/lib/vaultBox.js'

const made = await build({
  stdin: { contents: "export * from './src/api/request.js'; export { default as box } from './src/lib/vaultBox.js'", resolveDir: fileURLToPath(new URL('..', import.meta.url)) }, bundle: true, write: false, format: 'esm', platform: 'node',
  define: { 'import.meta.env.VITE_BE_URL': '"http://api.test"' },
  plugins: [{ name: 'own-vault', setup(b) { b.onResolve({ filter: /VaultContext$/ }, (a) => ({ path: a.path, namespace: 'own' })); b.onLoad({ filter: /.*/, namespace: 'own' }, () => ({ contents: 'export const requireVaultUnlock = () => globalThis.theBox()' })) } }],
})
let token = null
const pressOn = {}
Object.defineProperty(globalThis, 'navigator', { value: { onLine: true }, configurable: true })
Object.assign(globalThis, { window: { addEventListener: (name, fn) => { pressOn[name] = fn }, dispatchEvent() {} }, localStorage: { getItem: () => token, setItem: (_, v) => { token = v }, removeItem: () => { token = null } } })
const { get, post, box } = await import(`data:text/javascript;base64,${Buffer.from(made.outputFiles[0].text).toString('base64')}`)

const GOOD = 'good', refused = () => new Response(JSON.stringify({ code: 'VAULT_REQUIRED', message: 'Vault auth required' }), { status: 401 })
let asked = 0
globalThis.fetch = async (_, { headers }) => { asked += 1; return headers.Authorization === `Bearer ${GOOD}` ? new Response('{"data":"here"}', { status: 200 }) : refused() }
/** Somebody who sees the box: 'close' it, or type the password. Like VaultContext, one box for all who wait. */
function somebody(does) {
  let came = 0, open = null
  globalThis.theBox = () => {
    if (token) return Promise.resolve(true)
    open ??= new Promise((done) => { came += 1; setTimeout(() => { open = null; if (does === 'close') box.closed(); else token = GOOD; done(does !== 'close') }, 20) })
    return open
  }
  return () => came
}
const rest = (ms = 5) => new Promise((done) => setTimeout(done, ms)), no = (asking) => assert.rejects(asking, (e) => e.status === 401)
const press = async (then) => { pressOn.click(); const got = then(); await rest(); return got }

test('closed is closed for what asks by itself, and a press brings the box back', async () => {
  token = 'old'
  const came = somebody('close')
  await Promise.all([no(get('/a')), no(get('/b')), no(get('/c'))])
  assert.equal(came(), 1, 'three at once bring it up once')
  for (let i = 0; i < 5; i += 1) await no(get('/a'))
  await no(get('/new'))
  assert.equal(came(), 1, 'the clock doesn\'t bring it back')
  await no(press(() => get('/a')))
  assert.equal(came(), 2, 'a press does, for the same question')
  await no(get('/a'))
  assert.equal(came(), 2, 'and that counts once')
  await no(press(() => post('/change')))
  assert.equal(came(), 3, 'and for what changes something')
})

test('the vault is opened while others wait: all of them go on', async () => {
  token = 'old'
  const came = somebody('open')
  assert.deepEqual((await Promise.all([get('/a'), post('/b')])).map((x) => x.data), ['here', 'here'])
  assert.equal(came(), 1)
})

test('a refusal of the login before doesn\'t throw the new one away', async () => {
  token = 'old'
  const came = somebody('open'), real = globalThis.fetch
  globalThis.fetch = async (url, how) => { const late = `${url}`.endsWith('/late') && !how.headers.Authorization.includes(GOOD); const res = await real(url, how); if (late) await rest(80); return res }
  const late = get('/late'), first = get('/first')
  await first
  assert.equal(token, GOOD)
  assert.equal((await late).data, 'here')
  assert.equal(token, GOOD)
  assert.equal(came(), 1)
  globalThis.fetch = real
})

test('a lookup some time after a press', () => {
  let t = 1000, run = []
  const its = makeBox(() => t, (f) => run.push(f)), soon = () => { run.forEach((f) => f()); run = [] }
  const ask = (name) => its.mayAsk(name, its.begins())
  assert.ok(ask('GET /x'), 'nobody closed it yet')
  its.closed()
  assert.ok(!ask('GET /x'))
  its.pressed(); soon(); t += 300
  assert.ok(ask('GET /search?q=b'), 'a new question right after the last letter')
  assert.ok(!ask('GET /x'), 'the same one as before, by the clock')
  t += 5000
  assert.ok(!ask('GET /y'), 'long after it')
  assert.ok(ask('POST /y'), 'what changes something is always somebody\'s doing')
  its.opened()
  assert.ok(ask('GET /x'), 'after the vault was open it comes up again')
})

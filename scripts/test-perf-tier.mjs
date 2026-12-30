// Which level a device gets, and what its frames say. Run with: node scripts/test-perf-tier.mjs
import assert from 'node:assert/strict'
import { judge, tierOf } from '../src/lib/perfTier.js'

const same = (what, got, want) => { assert.equal(got, want, `${what}: ${got} instead of ${want}`); console.log(`ok  ${what}: ${got}`) }
const run = (n, gap, wobble = 0, every = 0, long = 0) => Array.from({ length: n }, (_, i) => (every && i % every === 0 ? long : gap + (i % 3 - 1) * wobble))

same('iPhone', tierOf({ apple: true, cores: 4 }), 'mid')
same('iPhone that was late before', tierOf({ apple: true, cores: 4, slow: true }), 'low')
same('iPhone with reduced motion', tierOf({ apple: true, cores: 4, calm: true }), 'low')
same('iPad with eight cores', tierOf({ apple: true, cores: 8 }), 'high')
same('Android with four cores', tierOf({ cores: 4 }), 'low')
same('Android with 4 GB', tierOf({ cores: 8, memory: 4 }), 'low')
same('laptop with six cores', tierOf({ cores: 6 }), 'mid')
same('desktop', tierOf({ cores: 16 }), 'high')
same('nothing known', tierOf({}), 'high')

same('60 a second', judge(run(150, 16.7, 0.4)), 'fine')
same('120 a second', judge(run(300, 8.3, 0.3)), 'fine')
same('60 a second with a hitch now and then', judge(run(150, 16.7, 0.4, 25, 60)), 'fine')
same('uneven, half of them late', judge(run(90, 27, 8)), 'late')
same('every third frame long', judge(run(90, 17, 1, 3, 50)), 'late')
same('low power mode', judge(run(75, 33.3, 0.6)), 'saving')
same('30 a second, but uneven', judge(run(75, 33.3, 9)), 'late')
same('hardly any frame', judge(run(20, 120)), 'late')
console.log('All right.')

// Where a file goes and how it is used: one sentence and at most two lines of code.
const IMPORTS = {
  react: (n) => `import ${n} from './components/${n}'`,
  tailwind: (n) => `import ${n} from './components/${n}'`,
  next: (n) => `import ${n} from '@/components/${n}'`,
  vue: (n) => `import ${n} from './components/${n}.vue'`,
  svelte: (n) => `import ${n} from '$lib/${n}.svelte'`,
  angular: (n, file) => `import { ${n} } from './${file.replace(/\.ts$/, '')}'  // and imports: [${n}]`,
}
const FOLDERS = { react: 'src/components', tailwind: 'src/components', next: 'components, next to your app folder', vue: 'src/components', svelte: 'src/lib', angular: 'src/app' }
const RUN = { javascript: 'node', typescript: 'npx tsx', python: 'python' }
const pascal = (s) => s.replace(/(^|-)(\w)/g, (_, __, c) => c.toUpperCase())

export function placeOf(kit, demo, files) {
  const [{ name }] = files
  const base = name.replace(/\.\w+$/, '')
  const use = demo.use?.[kit]
  if (kit === 'html') return { say: `Save it as ${name} and open it in a browser. For a page of your own, take ${files[0].text.includes('importmap') ? 'the import map and ' : ''}what is inside style, body and script.`, lines: [] }
  if (kit in FOLDERS) {
    const Name = pascal(base)
    const what = files.length === 1 ? 'the file' : files.length === 2 ? 'both files' : `all ${files.length} files`
    return { say: `Put ${what} into ${FOLDERS[kit]}, then:`, lines: [IMPORTS[kit](Name, name), use ?? (kit === 'angular' ? `<app-${base} />` : `<${Name} />`)] }
  }
  // a script that draws a picture is no example, it just runs
  if (kit === 'python' && !/^if __name__/m.test(files[0].text)) return { say: `Save it as ${name} and run it with python ${name}. The settings stand at the top.`, lines: [] }
  if (/\bdocument\./.test(files[0].text)) return { say: `Save it as ${name} and import it into your page. The example at the end shows how it is called: take it out when you have seen it work.`, lines: use ? [use] : [] }
  const how = RUN[kit] ? `run it with ${RUN[kit]} ${name}` : kit === 'java' ? `run it with java ${name}` : `build it with g++ -std=c++17 ${name}`
  return { say: `Save it as ${name}. The example at the end shows how it is called: ${how}.`, lines: use ? [use] : [] }
}

import tailwindcss from 'tailwindcss'
import autoprefixer from 'autoprefixer'

// Width breakpoints in em instead of px: nothing changes at the normal text size
// (16px), but someone who sets a larger text size in the browser gets the roomier
// tablet or phone layout instead of a desktop layout with crushed columns.
const emBreakpoints = {
  postcssPlugin: 'em-breakpoints',
  OnceExit(root) {
    root.walkAtRules('media', (rule) => {
      rule.params = rule.params.replace(/((?:min|max)-width:\s*)([\d.]+)px/g,
        (_, name, px) => `${name}${+(px / 16).toFixed(5)}em`)
    })
  },
}

export default { plugins: [tailwindcss, autoprefixer, emBreakpoints] }

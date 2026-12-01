// Builds the Mobi source into one self-contained page body for the Artifact publish.
// Usage: node build.mjs <project dir> <out file>
import { build, transformSync } from '/opt/npm-tools/node_modules/esbuild/lib/main.js'
import fs from 'node:fs'
import path from 'node:path'

const [root, out] = process.argv.slice(2)
const tools = path.dirname(new URL(import.meta.url).pathname)
const r = await build({
  entryPoints: [path.join(root, 'src/main.tsx')],
  bundle: true, minify: true, format: 'iife', target: 'es2020', write: false, jsx: 'automatic',
  loader: { '.svg': 'dataurl', '.css': 'empty' },
  nodePaths: [path.join(root, 'node_modules'), '/opt/npm-tools/node_modules'],
  alias: { 'react-router-dom': path.join(tools, 'router.tsx'), 'lucide-react': path.join(tools, 'lucide-react.ts') },
  define: { 'import.meta.env.VITE_API_BASE_URL': '""', 'import.meta.env.VITE_STORE_NAME': '""', 'process.env.NODE_ENV': '"production"' },
  logLevel: 'warning',
})
const app = r.outputFiles[0].text.replace(/<\/script/gi, '<\\/script')

const cfg = transformSync(fs.readFileSync(path.join(root, 'tailwind.config.ts'), 'utf8'), { loader: 'ts', format: 'esm' }).code
  .replace(/var stdin_default =/, 'tailwind.config =').replace(/export\s*\{[^}]*\};?/, '')
const tokens = fs.readFileSync(path.join(root, 'src/styles/tokens.css'), 'utf8')
const index = fs.readFileSync(path.join(root, 'src/styles/index.css'), 'utf8').replace(/@import[^;]*;/, '').replace(/@tailwind[^;]*;/g, '')

const page = `<title>Mobi</title>
<meta name="description" content="Mobi demo preview — mobile shop POS, inventory, customers, reports and simulated marketplace channels on sample data.">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,500;9..144,600&family=Geist:wght@400;500;600;700;800&family=Geist+Mono:wght@500&family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap" rel="stylesheet">
<script>
(function () {
  try {
    var pref = localStorage.getItem('mobi-theme') || 'system';
    var dark = pref === 'dark' || (pref === 'system' && matchMedia('(prefers-color-scheme: dark)').matches);
    document.documentElement.dataset.theme = dark ? 'dark' : 'light';
    var css = localStorage.getItem('mobi-brand-css');
    if (css) { var s = document.createElement('style'); s.id = 'brand-tokens'; s.textContent = css; document.head.appendChild(s); }
  } catch (e) { document.documentElement.dataset.theme = 'light'; }
})();
</script>
<script src="https://cdn.tailwindcss.com/3.4.17"></script>
<script>
if (window.tailwind) {
${cfg}
}
</script>
<style>
${tokens}
</style>
<style type="text/tailwindcss">
${index}
</style>
<div id="root"></div>
<script>
${app}
</script>
`
fs.writeFileSync(out, page)
console.log('page bytes', page.length)

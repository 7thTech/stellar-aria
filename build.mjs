import { build } from 'esbuild'
import { readFileSync, writeFileSync } from 'node:fs'
const read = path => readFileSync(path, 'utf8')
const embed = path => readFileSync(path).toString('base64')
const js = await build({entryPoints:['main.js'], bundle:true, minify:true, write:false, target:'es2020'})
const css = read('style.css')
  .replace('ARIA_PNG',embed('assets/aria.png'))
  .replace('MINCHO_FONT',embed('node_modules/@fontsource/shippori-mincho/files/shippori-mincho-japanese-700-normal.woff2'))
  .replace('LATIN_FONT',embed('node_modules/@fontsource/cinzel/files/cinzel-latin-600-normal.woff2'))
const licenses = ['three','@fontsource/shippori-mincho','@fontsource/cinzel'].map(pkg=>read('node_modules/'+pkg+'/LICENSE'))
writeFileSync('index.html', read('screen.html').replace('/*css*/',()=>css).replace('/*js*/',()=>js.outputFiles[0].text)+'\n<!--\n'+licenses.join('\n')+'\n-->\n')


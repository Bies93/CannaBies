import { build } from 'vite'
import { viteSingleFile } from 'vite-plugin-singlefile'
import { readFileSync, writeFileSync, readdirSync } from 'node:fs'
const licenses =
  [
    '@babylonjs/core/license.md',
    'jolt-physics/LICENSE',
    ...['barlow-condensed', 'nunito-sans', 'yellowtail', 'barlow'].map((n) => '@fontsource/' + n + '/LICENSE'),
  ]
    .map((n) => n + '\n' + readFileSync('node_modules/' + n, 'utf8'))
    .join('\n\n') +
  '\n\n' +
  readFileSync('tools/polyhaven.txt', 'utf8') +
  '\n\n' +
  readFileSync('tools/makehuman.txt', 'utf8')
writeFileSync('public/licenses.txt', licenses)
const data = (f, t) => 'data:' + t + ';base64,' + readFileSync(f).toString('base64')
const visitors = data('public/models/visitors.bin', 'application/octet-stream')
const clips = Object.fromEntries(
  readdirSync('public/audio')
    .filter((n) => n.endsWith('.wav') || n.endsWith('.flac') || ['crown.mp3', 'surge.mp3', 'snow.mp3'].includes(n))
    .map((n) => [n.slice(0,n.lastIndexOf('.')), data('public/audio/' + n, n.endsWith('.mp3') ? 'audio/mpeg' : n.endsWith('.flac') ? 'audio/flac':'audio/wav')]),
)
const maps = Object.fromEntries(
  readdirSync('public/textures')
    .filter((f) => /\.(webp|jpg|png)$/.test(f))
    .map((f) => [f, data('public/textures/' + f, 'image/' + f.split('.').pop().replace('jpg', 'jpeg'))]),
)
const bundle = await build({
  configFile: false,
  plugins: [viteSingleFile()],
  build: { write: false, copyPublicDir: false },
})
const entry = [bundle]
  .flat()
  .flatMap((b) => b.output)
  .find((file) => file.fileName === 'index.html')
if (entry?.type !== 'asset') throw new Error('Offline-Build enthält keine index.html')
const html = Buffer.from(entry.source)
  .toString('utf8')
  .replaceAll('./leaf.svg', data('public/leaf.svg', 'image/svg+xml'))
  .replace(
    '</head>',
    () =>
      '<script>window.CB_CLIPS=' +
      JSON.stringify(clips) +
      ';window.CB_MAPS=' +
      JSON.stringify(maps) +
      ';window.CB_VISITORS=' +
      JSON.stringify(visitors) +
      '</script></head>',
  )
  .replace(
    '</body>',
    () =>
      '<template id="licenses">' +
      licenses.replaceAll('&', '&amp;').replaceAll('<', '&lt;') +
      '</template></body>',
  )
writeFileSync('CannaBies.html', html)
console.log('CannaBies.html', html.length)

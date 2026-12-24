import { rng } from './geo'

// Bake the distressed paint once. All signs share the same two small tiles.
export function finishSigns(menu: HTMLElement) {
  const random = rng(9812)
  const tile = document.createElement('canvas'),
    w = (tile.width = 320),
    h = (tile.height = 144)
  const c = tile.getContext('2d')!
  const paint = (bright: boolean) => {
    const data = c.createImageData(w, h)
    for (let i = 0; i < data.data.length; i += 4) {
      const noise = random() + random() - 1
      const light = noise > 0
      data.data[i] = light ? 255 : 24
      data.data[i + 1] = light ? 239 : 12
      data.data[i + 2] = light ? 200 : 8
      data.data[i + 3] = Math.abs(noise) * (bright ? (light ? 46 : 32) : light ? 22 : 78)
    }
    c.putImageData(data, 0, 0)
    // Broken horizontal brush marks with a glint of exposed metal.
    for (let j = 0; j < 175; j++) {
      const x = w * random(),
        y = h * random(),
        length = 1 + random() ** 3 * 44
      const mark = c.createLinearGradient(x, y, x + length, y)
      mark.addColorStop(0, 'transparent')
      mark.addColorStop(0.4, random() < 0.58 ? '#ffebc334' : '#2817075c')
      mark.addColorStop(1, 'transparent')
      c.strokeStyle = mark
      c.lineWidth = 0.25 + random() * 0.8
      c.beginPath()
      c.moveTo(x, y)
      c.lineTo(x + length, y + random() * 1.7 - 0.85)
      c.stroke()
    }
    for (let j = 0; j < 95; j++) {
      const x = w * random(),
        y = h * random(),
        r = 0.36 + random() ** 3 * 1.6
      c.fillStyle = random() > 0.48 ? '#ffdc923a' : '#250d0754'
      for (let k = 0; k < 4; k++) c.fillRect(x + random() * r * 2, y + random() * r, r * random(), r)
    }
    return 'url(' + tile.toDataURL() + ')'
  }
  menu.style.setProperty('--enamel', paint(false))
  menu.style.setProperty('--lacquer', paint(true))
}

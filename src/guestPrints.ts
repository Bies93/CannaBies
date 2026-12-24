import { RawTexture } from '@babylonjs/core/Materials/Textures/rawTexture'
import { Texture } from '@babylonjs/core/Materials/Textures/texture'
import { type Scene, tau, sin, cos, rng } from './geo'

// One shared sheet. Motifs are printed in the shirt's rest space so that the
// fabric, the screen print and splashes stay together through every pose.
export function guestPrints(scene: Scene) {
  const c = document.createElement('canvas')
  c.width = 1024
  c.height = 512
  const pen = c.getContext('2d')!
  const cream = '#f3dfaf',
    ink = '#1b2832',
    red = '#cb4835',
    sun = '#ef994a',
    sea = '#58aca7'
  const circle = (x: number, y: number, r: number, color: string) => {
    pen.fillStyle = color
    pen.beginPath()
    pen.arc(x, y, r, 0, tau)
    pen.fill()
  }
  const label = (title: string, size: number, y: number, color = cream) => {
    pen.textAlign = 'center'
    pen.fillStyle = color
    pen.font = '900 ' + size + 'px Arial, sans-serif'
    pen.fillText(title, 0, y, 229)
  }
  const palm = (x: number, y: number, h: number) => {
    pen.lineCap = 'round'
    pen.strokeStyle = ink
    pen.lineWidth = 7
    pen.beginPath()
    pen.moveTo(x, y)
    pen.quadraticCurveTo(x - 3, y - h * 0.63, x + 9, y - h)
    pen.stroke()
    for (let j = 0; j < 7; j++) {
      const a = j * 0.84 - 0.41
      pen.lineWidth = 5
      pen.beginPath()
      pen.moveTo(x + 9, y - h)
      pen.quadraticCurveTo(
        x + 9 + cos(a) * 27,
        y - h + sin(a) * 21 - 14,
        x + 9 + cos(a) * 36,
        y - h + sin(a) * 22 + 7,
      )
      pen.stroke()
    }
  }
  for (let i = 0; i < 8; i++) {
    pen.save()
    pen.translate(128 + (i % 4) * 256, 128 + Math.floor(i / 4) * 256)
    if (i === 0 || i === 5) {
      circle(0, -14, 89, cream)
      circle(0, -14, 84, i ? sea : red)
      pen.save()
      pen.beginPath()
      pen.arc(0, -14, 81, 0, tau)
      pen.clip()
      circle(0, 0, 66, sun)
      circle(0, 2, 47, cream)
      for (let j = 0; j < 10; j++) {
        pen.fillStyle = j % 2 ? ink : i ? red : sea
        pen.fillRect(-94, 5 + j * 8, 188, 4 + j * 0.48)
      }
      palm(-47, 51, 80)
      palm(43, 38, 61)
      pen.restore()
      label(i ? 'HIGH TIDE' : 'BONG BEACH', 31, 108)
    } else if (i === 1 || i === 6) {
      label(i === 1 ? 'PIER RUNNERS' : 'COAST', 32, -57)
      const n = i === 1 ? '74' : '09'
      label(n, 148, 63, ink)
      label(n, 139, 60, cream)
      pen.fillStyle = cream
      for (const j of [74, 85]) pen.fillRect(-93, j, 186, 6)
    } else if (i === 2) {
      label('LIFEGUARD', 37, -61)
      pen.fillStyle = cream
      pen.fillRect(-59, -8, 118, 36)
      pen.fillRect(-18, -49, 36, 118)
      label('OFF DUTY', 32, 108)
    } else if (i === 3 || i === 7) {
      pen.rotate(-0.083)
      pen.fillStyle = i === 3 ? sea : red
      pen.fillRect(-113, -58, 226, 91)
      label(i === 3 ? 'AFTER' : 'SUNSET', 53, -12, ink)
      label(i === 3 ? 'DARK' : 'REEF', 63, 46)
      label(i === 3 ? 'BEACH CLUB' : 'DIVE SHOP', 24, 78)
    } else {
      for (let j = 0; j < 5; j++) {
        pen.strokeStyle = [cream, sun, red, sea, cream][j]
        pen.lineWidth = 13
        pen.beginPath()
        for (let x = -106; x < 107; x++) pen.lineTo(x, -61 + j * 18 + 17 * sin(0.031 * x))
        pen.stroke()
      }
      label('SALTWATER', 30, 86)
    }
    pen.restore()
  }
  const pixels = pen.getImageData(0, 0, c.width, c.height).data,
    rand = rng(9817)
  for (let i = 3; i < pixels.length; i += 4) pixels[i] *= rand() < 0.064 ? 0.19 : 0.79 + 0.21 * rand()
  const tex = RawTexture.CreateRGBATexture(
    new Uint8Array(pixels.buffer),
    c.width,
    c.height,
    scene,
    true,
    false,
    Texture.TRILINEAR_SAMPLINGMODE,
  )
  tex.name = 'Hafen · Stoffdrucke'
  tex.anisotropicFilteringLevel = 4
  return tex
}

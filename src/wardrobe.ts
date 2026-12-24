import { $, type Game } from './game'
import { read, save } from './preferences'

const looks = [
  { name: 'Original', colors: ['#40382a', '#b99a61', '#555f2e'] },
  { name: 'Lagune', colors: ['#2d7fdf', '#d3f8ff', '#19c5b4'] },
  { name: 'Clubnacht', colors: ['#481dc8', '#ff4989', '#47ecf8'] },
  { name: '24 Karat', colors: ['#dd8726', '#ffe381', '#862345'] },
]
export class Wardrobe {
  active = false
  private own = 0
  private preview = 0
  private lastX = 0
  private drag = false
  private turn = 0
  constructor(private game: Game) {
    const outfit = Number(read('outfit'))
    this.own = looks[outfit] ? outfit : 0
    this.dye(this.own)
    $('outfits').onclick = () => this.open()
    $('wear').onclick = () => this.close(true)
    $('cancelWear').onclick = () => this.close(false)
    const turntable = $('turntable')
    turntable.onpointerdown = (e) => {
      this.lastX = e.clientX
      turntable.setPointerCapture(e.pointerId)
      this.drag = true
    }
    turntable.onpointermove = (e) => {
      if (!this.drag) return
      this.game.menuAngle -= (e.clientX - this.lastX) * 0.013
      this.lastX = e.clientX
      this.turn = 1.44
    }
    turntable.onlostpointercapture = () => (this.drag = false)
    turntable.onkeydown = (e) => {
      if (e.code === 'ArrowRight' || e.code === 'ArrowLeft') {
        this.game.menuAngle += (e.code === 'ArrowRight' ? 1 : -1) * 0.19
        this.turn = 2
        e.preventDefault()
        e.stopPropagation()
      }
    }
    turntable.onclick = (e) => {
      if (e.detail === 0) {
        this.game.menuAngle += Math.PI
        this.turn = 2
      }
    }
  }
  private dye(index: number) {
    for (const hero of this.game.hero) hero.mat.setFloat('outfit', index)
    for (const h of this.game.cam.handRig.hands) h.mat.setFloat('outfit', index)
  }
  open() {
    this.active = true
    $('menu').classList.add('isFitting')
    $('fitting').hidden = false
    $('looks').innerHTML = looks
      .map(({ colors, name }, i) => {
        const right = this.own === i ? 'Angezogen' : ''
        return (
          '<button style="--a:' +
          colors[0] +
          ';--b:' +
          colors[1] +
          ';--c:' +
          colors[2] +
          '"><i></i>' +
          name +
          '<small>' +
          right +
          '</small></button>'
        )
      })
      .join('')
    Array.from($('looks').children).forEach(
      (el, i) => ((el as HTMLButtonElement).onclick = () => this.choose(i)),
    )
    this.choose(this.own)
  }
  choose(index: number) {
    this.preview = index
    this.dye(index)
    Array.from($('looks').children).forEach((el, i) => {
      el.classList.toggle('chosen', index === i)
      el.setAttribute('aria-pressed', String(index === i))
    })
  }
  close(accept: boolean) {
    if (accept) {
      this.own = this.preview
      save('outfit', String(this.own))
    }
    this.dye(this.own)
    this.active = false
    $('menu').classList.remove('isFitting')
    $('fitting').hidden = true
    this.turn = 0
  }
  key(k: string) {
    if (k === 'Escape' || k === 'KeyC') this.close(false)
    if (k === 'ArrowDown' || k === 'ArrowRight') this.choose((this.preview + 1) % looks.length)
    if (k === 'ArrowUp' || k === 'ArrowLeft') this.choose((this.preview + looks.length - 1) % looks.length)
    if (k === 'KeyQ') return false
    if (k === 'Enter' && !(document.activeElement instanceof HTMLButtonElement)) this.close(true)
    return true
  }
  update(dt: number) {
    this.turn = Math.max(0, this.turn - dt)
    if (!this.drag && !this.turn) {
      const angle = this.game.menuAngle
      this.game.menuAngle -= Math.atan2(Math.sin(angle), Math.cos(angle)) * (1 - Math.exp(-dt * 5.7))
    }
  }
}

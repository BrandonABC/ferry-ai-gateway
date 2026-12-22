// <ferry-mark> 自定义元素：Ferry AI 动态标志（深色底用的白色版本）。
// 鼠标移上去或点击时播放一次“故障切换”动画：船舵 → Ashore 帽子 → 船舵，约 1.6 秒。
// 由 ~/Desktop/Ashore/Ferry 素材/02 动效标志/ferry-mark.js 移植为 TypeScript，绘制逻辑保持不变。
import { FERRY_MARK_VECTORS } from './ferry-mark-vectors'

const CANVAS_SIZE = 1200
const HOME_LAYER = 0
const HAT_LAYER = 1
const CANVAS_LAYER = 2

let images: HTMLImageElement[] = []
let ready: Promise<unknown> = Promise.resolve()

function loadImages() {
  images = FERRY_MARK_VECTORS.map((svg) => {
    const img = new Image()
    img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`
    return img
  })
  ready = Promise.all(images.map((img) => img.decode()))
}

class FerryMarkElement extends HTMLElement {
  private ctx: CanvasRenderingContext2D | null
  private layers: Element[]
  private loaded = false
  private busy = false
  private frame = 0
  private last = ''

  constructor() {
    super()
    const root = this.attachShadow({ mode: 'open' })
    root.innerHTML = `<style>
  :host{display:inline-block;width:64px;aspect-ratio:1;vertical-align:middle}
  button,canvas,svg{display:block;width:100%;height:100%}
  svg[hidden],canvas[hidden]{display:none}svg.hat{width:85.75%;height:85.75%;margin:auto}button{display:grid;grid-template:100% / 100%;place-items:center;border:0;background:transparent;padding:0;cursor:pointer;border-radius:50%;touch-action:manipulation}
  button:focus-visible{outline:1px solid white;outline-offset:4px}
  </style><button aria-label="Ferry AI · 播放标志动画">${FERRY_MARK_VECTORS[0]}${FERRY_MARK_VECTORS[1].replace('<svg ', '<svg class=hat hidden ')}<canvas hidden width="${CANVAS_SIZE}" height="${CANVAS_SIZE}"></canvas></button>`
    this.ctx = root.querySelector('canvas')?.getContext('2d') ?? null
    const button = root.querySelector('button')
    this.layers = button
      ? [...button.querySelectorAll(':scope > svg, :scope > canvas')]
      : []
    if (button) {
      button.addEventListener('pointerenter', (event) => {
        if (event.pointerType === 'mouse') this.play()
      })
      button.addEventListener('click', () => this.play())
    }
    void ready.then(() => {
      this.loaded = true
      this.draw(-1)
    })
  }

  disconnectedCallback() {
    cancelAnimationFrame(this.frame)
    this.busy = false
    if (this.loaded) this.draw(-1)
  }

  play() {
    if (this.busy) return
    if (!this.loaded) {
      void ready.then(() => {
        if (this.isConnected) this.play()
      })
      return
    }
    this.busy = true
    const start = performance.now()
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
    const tick = (now: number) => {
      const elapsed = now - start
      if (reduced) {
        this.draw(elapsed < 1100 ? 500 : -1)
      } else {
        this.draw(elapsed)
      }
      if (elapsed < (reduced ? 1100 : 1640)) {
        this.frame = requestAnimationFrame(tick)
      } else {
        this.busy = false
      }
    }
    tick(start)
  }

  private paint(index: number, dx = 0) {
    if (!this.ctx) return
    const size = index ? 1029 : CANVAS_SIZE
    this.ctx.drawImage(
      images[index],
      (CANVAS_SIZE - size) / 2 + dx,
      (CANVAS_SIZE - size) / 2,
      size,
      size
    )
  }

  private draw(t: number) {
    const back = t >= 1300
    const u = back ? t - 1300 : t
    const a = Number(back)
    const b = 1 - a
    const phase = u < 0 || u >= 320 ? -1 : Math.floor(u / 40)
    let key: string
    if (phase >= 0) {
      key = `${phase}:${a}`
    } else {
      key = t < 0 || t >= 1620 ? 'home' : 'hat'
    }
    if (key === this.last) return
    this.last = key

    let layer = CANVAS_LAYER
    if (phase < 0) {
      layer = key === 'hat' ? HAT_LAYER : HOME_LAYER
    } else if (phase === 2 || phase === 3) {
      layer = a
    }
    this.layers.forEach((el, i) => el.toggleAttribute('hidden', i !== layer))
    if (layer !== CANVAS_LAYER || !this.ctx) return

    const c = this.ctx
    c.clearRect(0, 0, CANVAS_SIZE, CANVAS_SIZE)
    const gain =
      [0.83, 0.42, 0, 0, 1, 0.77, 0.38, 0.13][phase] * (back ? -1 : 1)
    const base = phase >= 5 ? b : a
    for (let j = 0; j < 45; j++) {
      const y = Math.round((j * CANVAS_SIZE) / 45)
      const h = Math.round(((j + 1) * CANVAS_SIZE) / 45) - y
      const n = (j * 17 + phase * 13 + a * 7) % 31
      let shift = 0
      if (n < 5) shift = 112
      else if (n < 8) shift = -94
      else if (n < 12) shift = 48
      else if (n < 15) shift = -29
      const swap = (n < 8 && phase < 7) || (phase === 4 && n < 20)
      c.save()
      c.beginPath()
      c.rect(0, y, CANVAS_SIZE, h)
      c.clip()
      this.paint(swap ? 1 - base : base, Math.round(shift * gain))
      c.restore()
    }
  }
}

export type FerryMarkHandle = HTMLElement & { play?: () => void }

export function defineFerryMark() {
  if (typeof window === 'undefined' || customElements.get('ferry-mark')) return
  loadImages()
  customElements.define('ferry-mark', FerryMarkElement)
}

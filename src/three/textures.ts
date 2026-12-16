import * as THREE from 'three'

function canvas(w: number, h: number) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  return [c, c.getContext('2d')!] as const
}

export function coneTexture() {
  const [c, ctx] = canvas(128, 256)
  const img = ctx.createImageData(128, 256)
  for (let y = 0; y < 256; y++) {
    const t = 1 - y / 255
    const spread = 0.08 + t * 0.9
    const fall = Math.pow(1 - t, 1.6) * (0.25 + 0.75 * Math.min(1, t * 12))
    for (let x = 0; x < 128; x++) {
      const u = (x / 127 - 0.5) * 2
      const g = Math.exp(-Math.pow(u / spread, 2) * 2.2)
      const a = Math.min(1, g * fall * 1.25)
      const i = (y * 128 + x) * 4
      img.data[i] = img.data[i + 1] = img.data[i + 2] = 255
      img.data[i + 3] = a * 255
    }
  }
  ctx.putImageData(img, 0, 0)
  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

export function radialTexture(inner = 'rgba(255,255,255,1)', size = 256) {
  const [c, ctx] = canvas(size, size)
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2)
  g.addColorStop(0, inner)
  g.addColorStop(1, 'rgba(255,255,255,0)')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, size, size)
  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

export function screenTitleTexture(cinema: string, line: string) {
  const [c, ctx] = canvas(2048, 858)
  ctx.clearRect(0, 0, c.width, c.height)
  ctx.fillStyle = '#071329'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.font = '700 148px Inter, -apple-system, "SF Pro Display", Helvetica, Arial, sans-serif'
  ;(ctx as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = '4px'
  ctx.fillText(cinema, c.width / 2 + 2, c.height / 2 - 44)
  ctx.font = '600 44px Inter, -apple-system, "SF Pro Text", Helvetica, Arial, sans-serif'
  ;(ctx as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = '10px'
  ctx.globalAlpha = 0.78
  ctx.fillText(line.toUpperCase(), c.width / 2 + 5, c.height / 2 + 106)
  const tex = new THREE.CanvasTexture(c)
  tex.anisotropy = 4
  return tex
}

export function stripeTexture(a: string, b: string, stripes = 16) {
  const [c, ctx] = canvas(512, 8)
  const w = c.width / stripes
  for (let i = 0; i < stripes; i++) {
    ctx.fillStyle = i % 2 ? b : a
    ctx.fillRect(i * w, 0, w + 1, c.height)
  }
  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.wrapS = THREE.RepeatWrapping
  return tex
}

import * as THREE from 'three'

/** Texturas geradas no navegador (sem baixar nada): madeira, tecido, piso, grama, asfalto, tapete e a tela da TV. */
const cache = new Map<string, THREE.CanvasTexture>()

function make(key: string, px: number, draw: (g: CanvasRenderingContext2D, px: number) => void, repeat = true, py = px) {
  const hit = cache.get(key)
  if (hit) return hit
  const c = document.createElement('canvas')
  c.width = px
  c.height = py
  const g = c.getContext('2d')!
  draw(g, px)
  const t = new THREE.CanvasTexture(c)
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 8
  cache.set(key, t)
  return t
}

/** Gerador pseudo-aleatório fixo (as texturas saem iguais toda vez). */
function rng(seed: number) {
  let s = seed
  return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646
}

function noise(g: CanvasRenderingContext2D, px: number, py: number, amt: number, seed = 7, size = 1) {
  const r = rng(seed)
  for (let y = 0; y < py; y += size) for (let x = 0; x < px; x += size) {
    const v = r()
    g.fillStyle = v > 0.5 ? `rgba(255,255,255,${(v - 0.5) * amt})` : `rgba(0,0,0,${(0.5 - v) * amt})`
    g.fillRect(x, y, size, size)
  }
}

/** Veio de madeira claro (multiplica a cor do móvel). */
export const woodTex = () => make('wood', 256, (g, px) => {
  g.fillStyle = '#FFFFFF'; g.fillRect(0, 0, px, px)
  const r = rng(11)
  for (let i = 0; i < 46; i++) {
    const y = r() * px, a = 0.05 + r() * 0.09
    g.strokeStyle = `rgba(90,60,30,${a})`; g.lineWidth = 0.6 + r() * 2.2
    g.beginPath(); g.moveTo(0, y)
    for (let x = 0; x <= px; x += 16) g.lineTo(x, y + Math.sin(x / 40 + i) * 3 * r())
    g.stroke()
  }
  noise(g, px, px, 0.08, 3)
})

/** Trama de tecido (sofá, cama, cadeiras estofadas). */
export const fabricTex = () => make('fabric', 128, (g, px) => {
  g.fillStyle = '#FFFFFF'; g.fillRect(0, 0, px, px)
  for (let i = 0; i < px; i += 2) {
    g.fillStyle = 'rgba(0,0,0,0.05)'; g.fillRect(i, 0, 1, px)
    g.fillStyle = 'rgba(0,0,0,0.035)'; g.fillRect(0, i, px, 1)
  }
  noise(g, px, px, 0.12, 5)
})

/** Reboco das paredes. */
export const plasterTex = () => make('plaster', 128, (g, px) => {
  g.fillStyle = '#FFFFFF'; g.fillRect(0, 0, px, px)
  noise(g, px, px, 0.07, 9, 2)
})

/** Piso cerâmico (lajota com rejunte e veio leve, como nas fotos). */
export const tileTex = (key: string, base: string, grout: string, veins = true) => make(`tile-${key}`, 256, (g, px) => {
  g.fillStyle = base; g.fillRect(0, 0, px, px)
  if (veins) {
    const r = rng(key.length * 31)
    g.strokeStyle = 'rgba(150,150,165,0.16)'; g.lineWidth = 1.4
    for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(r() * px, 0); g.bezierCurveTo(r() * px, px / 3, r() * px, px / 2, r() * px, px); g.stroke() }
  }
  noise(g, px, px, 0.05, 13, 2)
  const grad = g.createLinearGradient(0, 0, px, px)
  grad.addColorStop(0, 'rgba(255,255,255,0.18)'); grad.addColorStop(1, 'rgba(0,0,0,0.04)')
  g.fillStyle = grad; g.fillRect(0, 0, px, px)
  g.fillStyle = grout; g.fillRect(0, 0, px, 4); g.fillRect(0, 0, 4, px)
})

export const grassTex = () => make('grass', 256, (g, px) => {
  g.fillStyle = '#8DBA6C'; g.fillRect(0, 0, px, px)
  const r = rng(21)
  for (let i = 0; i < 2600; i++) {
    const x = r() * px, y = r() * px
    g.fillStyle = r() > 0.5 ? 'rgba(70,120,50,0.35)' : 'rgba(190,225,150,0.35)'
    g.fillRect(x, y, 1.5, 3 + r() * 3)
  }
})

export const concreteTex = () => make('concrete', 256, (g, px) => {
  g.fillStyle = '#DAD6CF'; g.fillRect(0, 0, px, px)
  noise(g, px, px, 0.12, 17, 2)
  g.fillStyle = 'rgba(0,0,0,0.18)'; g.fillRect(0, 0, px, 3); g.fillRect(0, 0, 3, px)
})

export const asphaltTex = () => make('asphalt', 256, (g, px) => {
  g.fillStyle = '#5E5B63'; g.fillRect(0, 0, px, px)
  noise(g, px, px, 0.2, 19, 2)
})

/** Tapete com borda e listras na cor escolhida. */
export const rugTex = (color: string) => make(`rug-${color}`, 256, (g, px) => {
  g.fillStyle = color; g.fillRect(0, 0, px, px)
  g.strokeStyle = 'rgba(255,255,255,0.55)'; g.lineWidth = 6; g.strokeRect(18, 18, px - 36, px - 36)
  g.strokeStyle = 'rgba(0,0,0,0.12)'; g.lineWidth = 3; g.strokeRect(30, 30, px - 60, px - 60)
  g.fillStyle = 'rgba(255,255,255,0.22)'
  for (let i = 0; i < 6; i++) g.fillRect(50, 60 + i * 26, px - 100, 8)
  noise(g, px, px, 0.14, 23)
}, false)

/** Imagem da TV ligada: pôr do sol lilás com morros sálvia. */
export const screenTex = () => make('screen', 256, (g, px) => {
  const h = 144
  const sky = g.createLinearGradient(0, 0, 0, h)
  sky.addColorStop(0, '#6E5AA8'); sky.addColorStop(0.6, '#C3AEEC'); sky.addColorStop(1, '#F6C9A8')
  g.fillStyle = sky; g.fillRect(0, 0, px, h)
  g.fillStyle = '#FFE6B8'; g.beginPath(); g.arc(px * 0.68, h * 0.62, 18, 0, Math.PI * 2); g.fill()
  g.fillStyle = '#7FA86A'; g.beginPath(); g.moveTo(0, h); g.quadraticCurveTo(px * 0.3, h * 0.55, px * 0.6, h * 0.85); g.quadraticCurveTo(px * 0.8, h * 0.7, px, h * 0.8); g.lineTo(px, h); g.fill()
  g.fillStyle = '#5C8A4E'; g.beginPath(); g.moveTo(0, h * 0.9); g.quadraticCurveTo(px * 0.5, h * 0.75, px, h); g.lineTo(0, h); g.fill()
}, false, 144)

/** Céu do fundo (de cima para baixo). */
export const skyTex = () => make('sky', 4, (g) => {
  const grad = g.createLinearGradient(0, 0, 0, 256)
  grad.addColorStop(0, '#CFE3F2'); grad.addColorStop(0.55, '#EEE8F6'); grad.addColorStop(1, '#F7F1E6')
  g.fillStyle = grad; g.fillRect(0, 0, 4, 256)
}, false, 256)

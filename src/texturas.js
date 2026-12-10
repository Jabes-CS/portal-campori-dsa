import * as THREE from 'three'

export function aleatorio(seed) {
  let s = seed >>> 0
  return () => {
    s = (s + 0x6d2b79f5) | 0
    let t = Math.imul(s ^ (s >>> 15), 1 | s)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const tela = (w, h) => {
  const c = document.createElement('canvas')
  c.width = w; c.height = h
  return [c, c.getContext('2d')]
}

function textura(c, cor = true) {
  const t = new THREE.CanvasTexture(c)
  if (cor) t.colorSpace = THREE.SRGBColorSpace
  t.wrapS = t.wrapT = THREE.RepeatWrapping
  t.anisotropy = 8
  return t
}

// Eucalipto descascado: veios ao longo da peça, alguns nós e rachaduras finas.
export function madeira() {
  const r = aleatorio(7), W = 512, H = 1024
  const [c, g] = tela(W, H), [b, gb] = tela(W, H)
  g.fillStyle = '#d3ae7a'; g.fillRect(0, 0, W, H)
  gb.fillStyle = '#909090'; gb.fillRect(0, 0, W, H)
  const veio = (ctx, x, cor, lw, amp) => {
    ctx.strokeStyle = cor; ctx.lineWidth = lw
    for (const dx of [-W, 0, W]) {
      ctx.beginPath()
      for (let y = 0; y <= H; y += 32) {
        const px = x + dx + Math.sin(y / H * Math.PI * 2 + x) * amp
        y ? ctx.lineTo(px, y) : ctx.moveTo(px, y)
      }
      ctx.stroke()
    }
  }
  for (let i = 0; i < 420; i++) {
    const x = r() * W, claro = r() > 0.5
    veio(g, x, claro ? `rgba(240,212,162,${r() * 0.3})` : `rgba(128,84,42,${r() * 0.24})`, 0.6 + r() * 4, 5)
    if (i % 2) veio(gb, x, claro ? 'rgba(200,200,200,.25)' : 'rgba(40,40,40,.28)', 0.6 + r() * 2.4, 5)
  }
  for (let i = 0; i < 9; i++) {
    const x = 40 + r() * (W - 80), y = 40 + r() * (H - 80), s = 6 + r() * 9
    for (let k = 4; k > 0; k--) {
      g.fillStyle = 'rgba(92,54,24,.16)'
      g.beginPath(); g.ellipse(x, y, s * k / 4, s * k / 2.2, 0, 0, 7); g.fill()
    }
    gb.fillStyle = 'rgba(30,30,30,.5)'
    gb.beginPath(); gb.ellipse(x, y, s * 0.6, s, 0, 0, 7); gb.fill()
  }
  for (let i = 0; i < 16; i++) {
    const x = r() * W, y = r() * H, l = 60 + r() * 220
    for (const [ctx, cor] of [[g, 'rgba(70,40,18,.55)'], [gb, 'rgba(0,0,0,.8)']]) {
      ctx.strokeStyle = cor; ctx.lineWidth = 1.3
      ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + 5, y + l / 2, x + 1, y + l); ctx.stroke()
    }
  }
  return { map: textura(c), bump: textura(b, false) }
}

export function topoMadeira() {
  const r = aleatorio(3), [c, g] = tela(256, 256)
  g.fillStyle = '#dfc08f'; g.fillRect(0, 0, 256, 256)
  for (let i = 1; i < 17; i++) {
    g.strokeStyle = `rgba(122,78,38,${0.18 + r() * 0.3})`; g.lineWidth = 1 + r() * 2
    g.beginPath(); g.ellipse(128 + r() * 4, 128 + r() * 4, i * 7.6, i * 7.2, r(), 0, 7); g.stroke()
  }
  g.strokeStyle = 'rgba(70,40,18,.6)'; g.lineWidth = 2
  for (let i = 0; i < 5; i++) {
    const a = r() * 7
    g.beginPath(); g.moveTo(128, 128); g.lineTo(128 + Math.cos(a) * 90, 128 + Math.sin(a) * 90); g.stroke()
  }
  return textura(c)
}

// Trança diagonal, usada como cor e relevo das cordas.
export function corda() {
  const [c, g] = tela(64, 64)
  g.fillStyle = '#fff'; g.fillRect(0, 0, 64, 64)
  g.lineWidth = 9; g.strokeStyle = '#8b8b8b'
  for (let i = -2; i < 4; i++) { g.beginPath(); g.moveTo(i * 32, 0); g.lineTo(i * 32 + 64, 64); g.stroke() }
  return textura(c)
}

// Textura contínua de manchas (chão e terra).
export function ruido(base, manchas, n, tam, seed = 5, S = 1024) {
  const r = aleatorio(seed), [c, g] = tela(S, S)
  g.fillStyle = base; g.fillRect(0, 0, S, S)
  for (let i = 0; i < n; i++) {
    const x = r() * S, y = r() * S, s = tam[0] + r() * (tam[1] - tam[0]), k = 0.35 + r() * 0.5, a = r() * 3
    g.fillStyle = manchas[Math.floor(r() * manchas.length)]
    for (const dx of [-S, 0, S]) for (const dy of [-S, 0, S]) {
      const px = x + dx, py = y + dy
      if (px < -s || px > S + s || py < -s || py > S + s) continue
      g.beginPath(); g.ellipse(px, py, s, s * k, a, 0, 7); g.fill()
    }
  }
  return textura(c)
}

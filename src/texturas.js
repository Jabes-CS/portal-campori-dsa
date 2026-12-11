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

const tela = (w, h, k = 2) => {
  const c = document.createElement('canvas'), g = c.getContext('2d')
  c.width = w * k; c.height = h * k
  g.scale(k, k)
  return [c, g]
}

function textura(c, cor = true) {
  const t = new THREE.CanvasTexture(c)
  if (cor) t.colorSpace = THREE.SRGBColorSpace
  t.wrapS = t.wrapT = THREE.RepeatWrapping
  t.anisotropy = 16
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

// Bambu seco: um gomo por repetição, com o nó escuro na emenda.
export function bambu() {
  const r = aleatorio(19), [c, g] = tela(128, 256)
  const f = g.createLinearGradient(0, 0, 0, 256)
  f.addColorStop(0, '#8f7a3a'); f.addColorStop(0.03, '#e2d08c'); f.addColorStop(0.12, '#cdbb6c'); f.addColorStop(0.9, '#c2b062'); f.addColorStop(0.98, '#a58f48'); f.addColorStop(1, '#6f5a28')
  g.fillStyle = f; g.fillRect(0, 0, 128, 256)
  for (let i = 0; i < 90; i++) {
    g.strokeStyle = r() > 0.5 ? `rgba(240,228,170,${r() * 0.35})` : `rgba(110,100,40,${r() * 0.22})`
    g.lineWidth = 0.5 + r() * 2; const x = r() * 128
    g.beginPath(); g.moveTo(x, 6); g.lineTo(x, 250); g.stroke()
  }
  return textura(c)
}

// Rótulo simples de embalagem ou placa.
export function rotulo(texto, fundo, frente, w, h, fonte = 'Barlow Condensed', corpo = h * 0.72) {
  const [c, g] = tela(w, h, 3), t = textura(c)
  const pintar = () => {
    g.fillStyle = fundo; g.fillRect(0, 0, w, h)
    if (h > w) { g.fillStyle = 'rgba(255,255,255,.2)'; g.beginPath(); g.arc(w / 2, h * 0.68, w * 0.3, 0, 7); g.fill() }
    g.fillStyle = frente; g.font = `700 ${corpo}px '${fonte}', sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'
    g.fillText(texto, w / 2, h > w ? h * 0.3 : h * 0.53)
    t.needsUpdate = true
  }
  pintar()
  document.fonts?.load(`700 20px '${fonte}'`).then(pintar)
  return t
}

// Malha furada do sombrite, usada como transparência.
export function trama() {
  const [c, g] = tela(256, 256, 2)
  g.fillStyle = '#909090'; g.fillRect(0, 0, 256, 256)
  for (let i = 0; i < 32; i++) {
    g.fillStyle = 'rgba(185,185,185,.8)'; g.fillRect(i * 8, 0, 4, 256)
    g.fillStyle = 'rgba(190,190,190,.35)'; g.fillRect(0, i * 8, 256, 3)
  }
  return textura(c, false)
}

// Nylon das barracas: quadriculado fino do tecido, usado como relevo.
export function nylon() {
  const r = aleatorio(41), [c, g] = tela(256, 256)
  g.fillStyle = '#9a9a9a'; g.fillRect(0, 0, 256, 256)
  for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(${r() > 0.5 ? '255,255,255' : '0,0,0'},${r() * 0.05})`; g.beginPath(); g.ellipse(r() * 256, r() * 256, 4 + r() * 22, 2 + r() * 8, r() * 3, 0, 7); g.fill() }
  g.strokeStyle = 'rgba(235,235,235,.55)'; g.lineWidth = 1.2
  for (let i = 0; i <= 16; i++) { g.beginPath(); g.moveTo(i * 16, 0); g.lineTo(i * 16, 256); g.moveTo(0, i * 16); g.lineTo(256, i * 16); g.stroke() }
  return textura(c, false)
}

// Ramo com folhas sobre fundo transparente.
export function folhagem() {
  const r = aleatorio(63), [c, g] = tela(256, 256), [b, gb] = tela(256, 256)
  // cor e recorte separados: a borda das folhas não pega preto nem branco do fundo
  g.fillStyle = '#56752e'; g.fillRect(0, 0, 256, 256)
  gb.fillStyle = '#000'; gb.fillRect(0, 0, 256, 256)
  for (let i = 0; i < 80; i++) {
    const a = r() * 6.3, d = Math.sqrt(r()) * 92, x = 128 + Math.cos(a) * d, y = 128 + Math.sin(a) * d, L = 24 + r() * 20, t = i / 80
    g.save(); g.translate(x, y); g.rotate(a + (r() - 0.5) * 1.8)
    g.fillStyle = `rgb(${52 + t * 48 + r() * 22},${80 + t * 62 + r() * 24},${24 + t * 22 + r() * 12})`
    gb.save(); gb.setTransform(g.getTransform()); gb.fillStyle = '#fff'
    for (const q of [g, gb]) { q.beginPath(); q.moveTo(-L / 2, 0); q.quadraticCurveTo(0, -L * 0.42, L / 2, 0); q.quadraticCurveTo(0, L * 0.42, -L / 2, 0); q.fill() }
    gb.restore()
    g.strokeStyle = 'rgba(190,205,120,.35)'; g.lineWidth = 0.6; g.beginPath(); g.moveTo(-L / 2, 0); g.lineTo(L / 2, 0); g.stroke()
    g.restore()
  }
  return { map: textura(c), alphaMap: textura(b, false) }
}

// Brilho em volta de uma lâmpada acesa.
export function brilho() {
  const [c, g] = tela(128, 128), d = g.createRadialGradient(64, 64, 0, 64, 64, 64)
  for (const [p, a] of [[0, 1], [0.15, 0.5], [0.5, 0.1], [1, 0]]) d.addColorStop(p, `rgba(255,236,196,${a})`)
  g.fillStyle = d; g.fillRect(0, 0, 128, 128)
  return textura(c)
}

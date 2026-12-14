import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { TENDA, LIXEIRA, SAPATEIRA, SAPATEIRAS, SOMBRITE, criarLixeira, criarSapateira, sombrite, PECAS, SACOS, SAPATOS, REFLETORES } from './moveis.js'
import { madeira, bambu, brilho, aleatorio, rotulo, trama } from './texturas.js'

const Y = new THREE.Vector3(0, 1, 0)
const M = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.75, ...o })
let mats
const comuns = () => mats ||= {
  bambu: M(0xffffff, { map: bambu(), roughness: 0.5 }),
  madeira: M(0xffffff, { map: madeira().map, roughness: 0.8 }),
  azul: M(0x2b82ff, { roughness: 0.6 }),
  corda: M(0xf2efe6),
}

function malha(grupo, geo, mat, pos, rot) {
  const m = new THREE.Mesh(geo, mat)
  if (pos) m.position.set(...pos)
  if (rot) m.rotation.set(...rot)
  m.castShadow = m.receiveShadow = true
  m.raycast = () => {}
  grupo.add(m)
  return m
}
// Vara entre dois pontos. No bambu, um anel saltado a cada nó.
function vara(q, r) {
  const L = q.comprimento, bam = q.mat === 'bambu', hs = bam ? Math.round(L / 0.03) : 4
  const g = new THREE.CylinderGeometry(q.d / 2, q.d / 2, L, 18, hs), p = g.attributes.position, uv = g.attributes.uv, f = r()
  for (let i = 0; i < p.count; i++) {
    const t = p.getY(i) / 0.27 + f, n = Math.abs(t - Math.round(t)), k = bam ? 1 + 0.13 * Math.exp(-((n / 0.05) ** 2)) : 1
    p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k)
    uv.setY(i, bam ? t : uv.getY(i) * L / 1.6 + f)
  }
  g.computeVertexNormals()
  const a = new THREE.Vector3(...q.a), b = new THREE.Vector3(...q.b)
  return g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(Y, b.clone().sub(a).normalize())).translate(...a.lerp(b, 0.5).toArray())
}
function varas(grupo, pecas, seed) {
  const r = aleatorio(seed), C = comuns()
  return pecas.filter(q => q.mat !== 'corda').map(q => clicavel(malha(grupo, vara(q, r), C[q.mat]), q))
}
// Devolve o clique à malha e guarda nela a ficha da peça.
function clicavel(m, q) {
  delete m.raycast
  m.userData.peca = q
  return m
}
const fio = (pts, r, n = 12) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))), n, r, 5)

// Nó de amarra: voltas cruzadas em diagonal.
function amarras(grupo, nos) {
  const voltas = []
  for (const s of [-1, 1]) for (const k of [-1, 0, 1]) {
    const t = new THREE.TorusGeometry(1, 0.17, 7, 26)
    t.rotateY(Math.PI / 2 + s * 0.75).translate(k * 0.24, 0, -k * s * 0.24); voltas.push(t)
  }
  const im = new THREE.InstancedMesh(mergeGeometries(voltas), comuns().azul, nos.length), m = new THREE.Matrix4()
  nos.forEach(([x, y, z, r], i) => im.setMatrixAt(i, m.makeScale(r * 0.82, r * 0.82, r * 0.82).setPosition(x, y, z)))
  im.castShadow = true; im.raycast = () => {}
  grupo.add(im)
}

// Caixa invisível que recebe o clique.
function alvo(grupo, item, w, h, d, pos) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ visible: false }))
  m.position.set(...pos); m.userData.item = item
  grupo.add(m)
  return m
}

function instancias(grupo, geo, mat, lista) {
  const im = new THREE.InstancedMesh(geo, mat, lista.length), o = new THREE.Object3D(), c = new THREE.Color()
  lista.forEach((q, i) => {
    o.position.set(...q.p); o.rotation.set(...(q.r || [0, 0, 0])); o.updateMatrix()
    im.setMatrixAt(i, o.matrix)
    if (q.c) im.setColorAt(i, c.set(q.c))
  })
  im.castShadow = im.receiveShadow = true; im.raycast = () => {}
  grupo.add(im)
}

// ---------- tenda de lanches
function montarTenda(cena) {
  const g = new THREE.Group(), R = TENDA.lado / 2, H = TENDA.parede, r = aleatorio(4)
  g.position.set(TENDA.x, 0, TENDA.z)
  const lona = M(0xf1ebdc, { side: THREE.DoubleSide, roughness: 0.85 }), metal = M(0xb9c0c4, { metalness: 0.6, roughness: 0.4 }), faixa = M(0xc8552d, { side: THREE.DoubleSide })
  // pano pregueado: largura w a partir de x = 0
  const pano = (w, pregas, amp) => {
    const p = new THREE.PlaneGeometry(w, H, pregas * 8, 6).translate(w / 2, H / 2, 0), a = p.attributes.position
    for (let i = 0; i < a.count; i++) a.setZ(i, Math.sin(a.getX(i) / w * Math.PI * 2 * pregas) * amp * (1.25 - a.getY(i) / H * 0.6))
    p.computeVertexNormals()
    return p
  }
  for (const x of [-1, 1]) for (const z of [-1, 1]) malha(g, new THREE.CylinderGeometry(0.022, 0.022, H, 10), metal, [x * (R - 0.03), H / 2, z * (R - 0.03)])
  malha(g, pano(TENDA.lado, 5, 0.012), lona, [-R, 0, -R])
  for (const s of [-1, 1]) malha(g, pano(TENDA.lado, 5, 0.012), lona, [s * R, 0, R], [0, Math.PI / 2, 0])
  // teto de quatro águas com barrado
  const b = R + 0.06, pt = [], e = [[-b, b], [b, b], [b, -b], [-b, -b]]
  e.forEach((p, i) => { const q = e[(i + 1) % 4]; pt.push(p[0], H, p[1], q[0], H, q[1], 0, TENDA.cume, 0) })
  const teto = new THREE.BufferGeometry()
  teto.setAttribute('position', new THREE.Float32BufferAttribute(pt, 3)); teto.computeVertexNormals()
  malha(g, teto, lona)
  for (let i = 0; i < 4; i++) malha(g, new THREE.PlaneGeometry(2 * b, 0.24), faixa, [[0, b], [b, 0], [0, -b], [-b, 0]][i].flatMap((v, k) => (k ? [H - 0.1, v] : [v])), [0, i * Math.PI / 2, 0])
  const placa = malha(g, new THREE.PlaneGeometry(1.1, 0.2), new THREE.MeshBasicMaterial({ map: rotulo('LANCHES', '#c8552d', '#fff8e8', 704, 128) }), [0, H - 0.1, b + 0.006])
  placa.castShadow = false
  malha(g, new THREE.BoxGeometry(2 * R - 0.06, 0.012, 2 * R - 0.06), M(0x6f7f86), [0, 0.02, 0])
  const cortinas = [1, -1].map(s => {
    const c = malha(g, pano(R + 0.02, 5, 0.03), lona, [-s * R, 0, R - 0.02])
    c.scale.x = s
    return { c, s }
  })

  // mesa e itens
  const T = TENDA.mesa, y = T.altura + 0.012, zt = T.z
  malha(g, new THREE.BoxGeometry(T.largura, 0.025, T.fundo), M(0xd9d2c0), [0, T.altura - 0.01, zt])
  malha(g, new THREE.BoxGeometry(T.largura + 0.02, 0.28, T.fundo + 0.02), M(0x2f6f9f), [0, T.altura - 0.135, zt])
  for (const x of [-1, 1]) for (const z of [-1, 1]) malha(g, new THREE.CylinderGeometry(0.018, 0.018, T.altura, 8), metal, [x * (T.largura / 2 - 0.08), T.altura / 2, zt + z * (T.fundo / 2 - 0.07)])
  const caixa = (w, h, d, tex, base) => { const l = M(base), f = M(0xffffff, { map: tex }); return [new THREE.BoxGeometry(w, h, d), [l, l, l, l, f, f]] }

  const sucos = [['SUCO', '#e8812b', '#fff'], ['SUCO', '#7b3fa0', '#fff'], ['SUCO', '#c8313f', '#fff']]
  const canudos = []
  sucos.forEach(([t, c, f], k) => {
    const l = []
    for (let i = 0; i < 2; i++) for (let j = 0; j < 4; j++) {
      const p = [-0.9 + k * 0.16 + i * 0.07, y + 0.0575, zt + 0.27 - j * 0.085]
      l.push({ p, r: [0, (r() - 0.5) * 0.1, 0] }); canudos.push({ p: [p[0] + 0.016, y + 0.135, p[2]], r: [0, 0, -0.25] })
    }
    instancias(g, ...caixa(0.056, 0.115, 0.04, rotulo(t, c, f, 128, 256, 'Barlow Condensed', 46), c), l)
  })
  instancias(g, new THREE.CylinderGeometry(0.0028, 0.0028, 0.06, 6), M(0xffffff), canudos)
  const pacotes = [['BOLACHA', '#d9a441', '#3a1d08'], ['BISCOITO', '#8a3b3b', '#fff']]
  pacotes.forEach(([t, c, f], k) => instancias(g, ...caixa(0.22, 0.07, 0.065, rotulo(t, c, f, 384, 128, 'Barlow Condensed', 74), c),
    Array.from({ length: 9 }, (_, i) => ({ p: [-0.28 + k * 0.25, y + 0.036 + Math.floor(i / 3) * 0.071, zt + 0.24 - (i % 3) * 0.085], r: [0, (r() - 0.5) * 0.12, 0] }))))
  // bandeja com bolachas soltas
  malha(g, new THREE.CylinderGeometry(0.15, 0.13, 0.018, 28), M(0xe6e6e2, { metalness: 0.4, roughness: 0.35 }), [0.3, y + 0.01, zt + 0.17])
  instancias(g, new THREE.CylinderGeometry(0.03, 0.03, 0.009, 16), M(0xffffff), Array.from({ length: 22 }, (_, i) => {
    const a = i * 2.4, d = 0.026 * Math.sqrt(i % 13)
    return { p: [0.3 + Math.cos(a) * d, y + 0.026 + Math.floor(i / 13) * 0.011 + r() * 0.004, zt + 0.17 + Math.sin(a) * d], r: [r() * 0.2, 0, r() * 0.2], c: ['#c98f4a', '#b87a38', '#d6a25c'][i % 3] }
  }))
  // garrafas d'água
  const perfil = [[0, 0], [0.031, 0], [0.033, 0.01], [0.031, 0.06], [0.033, 0.07], [0.031, 0.13], [0.033, 0.15], [0.014, 0.195], [0.013, 0.21]].map(p => new THREE.Vector2(...p))
  const garrafas = Array.from({ length: 12 }, (_, i) => [0.56 + (i % 4) * 0.095, y, zt + 0.25 - Math.floor(i / 4) * 0.1])
  instancias(g, new THREE.LatheGeometry(perfil, 16), M(0xa9d6ee, { transparent: true, opacity: 0.55, roughness: 0.1 }), garrafas.map(p => ({ p })))
  instancias(g, new THREE.CylinderGeometry(0.015, 0.015, 0.018, 12), M(0x1d5fae), garrafas.map(p => ({ p: [p[0], p[1] + 0.217, p[2]] })))
  instancias(g, new THREE.CylinderGeometry(0.0335, 0.0335, 0.05, 16, 1, true), M(0x2c79c4), garrafas.map(p => ({ p: [p[0], p[1] + 0.1, p[2]] })))
  // copos, guardanapos, caixa térmica e galão
  instancias(g, new THREE.CylinderGeometry(0.036, 0.026, 0.085, 16, 1, true), M(0xffffff, { side: THREE.DoubleSide }), Array.from({ length: 24 }, (_, i) => ({ p: [0.16 + Math.floor(i / 12) * 0.09, y + 0.043 + (i % 12) * 0.011, zt - 0.18] })))
  malha(g, new THREE.BoxGeometry(0.15, 0.06, 0.15), M(0xffffff), [0.4, y + 0.03, zt - 0.2])
  malha(g, new THREE.BoxGeometry(0.62, 0.36, 0.4), M(0xe9eef0), [-1.02, 0.21, 0.25])
  malha(g, new THREE.BoxGeometry(0.65, 0.07, 0.43), M(0x2f6f9f), [-1.02, 0.425, 0.25])
  for (const z of [0.1, 0.42]) {
    malha(g, new THREE.CylinderGeometry(0.135, 0.135, 0.36, 24), M(0x8fc7ea, { transparent: true, opacity: 0.7, roughness: 0.15 }), [1.18, 0.21, z])
    malha(g, new THREE.CylinderGeometry(0.03, 0.12, 0.08, 24), M(0x8fc7ea, { transparent: true, opacity: 0.7, roughness: 0.15 }), [1.18, 0.43, z])
    malha(g, new THREE.CylinderGeometry(0.032, 0.032, 0.035, 16), M(0x1d5fae), [1.18, 0.485, z])
  }
  cena.add(g)
  let meta = 0, agora = 0
  return {
    g, alvo: alvo(g, 'tenda', TENDA.lado, H + 0.4, TENDA.lado, [0, (H + 0.4) / 2, 0]),
    abrir(v) { meta = v ? 1 : 0 },
    noite(k) { lona.emissive.setRGB(0.07 - 0.02 * k, 0.06 - 0.026 * k, 0.04 - 0.024 * k) },
    get mexendo() { return agora !== meta },
    atualizar(dt, direto) {
      if (agora === meta) return
      agora = direto ? meta : THREE.MathUtils.clamp(agora + Math.sign(meta - agora) * dt / 0.9, 0, 1)
      const k = agora * agora * (3 - 2 * agora)
      for (const { c, s } of cortinas) c.scale.x = s * (1 - 0.87 * k)
    },
  }
}

// ---------- lixeira dupla
function montarLixeira(cena) {
  const g = new THREE.Group(), L = criarLixeira()
  g.position.set(LIXEIRA.x, 0, LIXEIRA.z)
  const malhas = varas(g, PECAS.lixeira, 8)
  const topo = 0.8 - LIXEIRA.enterro, nos = []
  for (const x of [-0.4, 0, 0.4]) for (const s of [-1, 1]) nos.push([x, topo - 0.06, s * 0.16, 0.042])
  amarras(g, nos)
  const saco = M(0x3f7fb8, { side: THREE.DoubleSide, roughness: 0.35 }), r = aleatorio(12)
  for (const [ic, c] of L.cestos.entries()) {
    // boca retangular presa nos bambus, fundo arredondado
    const NU = 72, NV = 28, p = [], ix = []
    for (let j = 0; j <= NV; j++) for (let i = 0; i <= NU; i++) {
      const a = i / NU * Math.PI * 2, v = j / NV, C = Math.cos(a), S = Math.sin(a), e = 0.35 + v * 0.45
      const k = v < 0.75 ? 1 - 0.06 * v : Math.sqrt(Math.max(0, 1 - ((v - 0.75) / 0.25) ** 2)) * 0.955
      const ruga = 1 + 0.02 * Math.sin(a * 9 + v * 7) * Math.sin(v * 9)
      p.push(c.x + Math.sign(C) * Math.abs(C) ** e * c.largura / 2 * k * ruga, c.topo - c.altura * v - 0.035 * (1 - v) * Math.abs(Math.sin(a * 2)), Math.sign(S) * Math.abs(S) ** e * c.fundo / 2 * k * ruga)
    }
    for (let j = 0; j < NV; j++) for (let i = 0; i < NU; i++) { const k = j * (NU + 1) + i; ix.push(k, k + 1, k + NU + 1, k + 1, k + NU + 2, k + NU + 1) }
    const geo = new THREE.BufferGeometry()
    geo.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); geo.setIndex(ix); geo.computeVertexNormals()
    malhas.push(clicavel(malha(g, geo, saco), SACOS[ic]))
    const organico = c.x < 0, cores = organico ? ['#4f8f2f', '#6fae3a', '#8a6a35', '#3f7528'] : ['#e8e4da', '#c8313f', '#2c79c4', '#d9a441']
    instancias(g, organico ? new THREE.IcosahedronGeometry(0.035, 0) : new THREE.BoxGeometry(0.07, 0.05, 0.045), M(0xffffff), Array.from({ length: 46 }, () => ({
      p: [c.x + (r() - 0.5) * 0.21, c.topo - 0.16 + r() * 0.05, (r() - 0.5) * 0.15], r: [r() * 6, r() * 6, r() * 6], c: cores[Math.floor(r() * 4)],
    })))
  }
  cena.add(g)
  return { g, malhas, alvo: alvo(g, 'lixeira', 1, 0.7, 0.5, [0, 0.35, 0]) }
}

// ---------- sapateira com varal
// Sapato de comprimento 1: calcanhar em z = 0, bico em z = -1.
function geoSapatos() {
  const interp = (pts, t) => { let i = 1; while (pts[i][0] < t && i < pts.length - 1) i++; const [a, b] = [pts[i - 1], pts[i]], k = (t - a[0]) / (b[0] - a[0]); return a[1] + (b[1] - a[1]) * k * k * (3 - 2 * k) }
  const larg = [[0, 0.06], [0.08, 0.125], [0.35, 0.125], [0.7, 0.175], [0.88, 0.14], [0.97, 0.08], [1, 0.02]]
  const alt = [[0, 0.3], [0.12, 0.33], [0.34, 0.31], [0.62, 0.2], [0.88, 0.15], [1, 0.09]]
  const sola = espessura => {
    const s = new THREE.Shape(), n = 24
    for (let i = 0; i <= n; i++) s[i ? 'lineTo' : 'moveTo'](interp(larg, i / n) + 0.006, i / n)
    for (let i = n; i >= 0; i--) s.lineTo(-interp(larg, i / n) - 0.006, i / n)
    return new THREE.ExtrudeGeometry(s, { depth: espessura, bevelEnabled: false }).rotateX(-Math.PI / 2)
  }
  const p = [], ix = [], NU = 14, NV = 22
  for (let j = 0; j <= NV; j++) for (let i = 0; i <= NU; i++) {
    const t = j / NV, a = i / NU * Math.PI, c = Math.cos(a), w = interp(larg, t), h = interp(alt, t) - 0.07
    p.push(Math.sign(c) * Math.abs(c) ** 0.7 * w * (1 - 0.35 * Math.sin(a) * (t < 0.5 ? 1 : 0.3)), 0.07 + h * Math.sin(a) ** 0.75, -t)
  }
  for (let j = 0; j < NV; j++) for (let i = 0; i < NU; i++) { const k = j * (NU + 1) + i; ix.push(k, k + 1, k + NU + 1, k + 1, k + NU + 2, k + NU + 1) }
  const cabedal = new THREE.BufferGeometry()
  cabedal.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); cabedal.setIndex(ix); cabedal.computeVertexNormals()
  const boca = new THREE.SphereGeometry(1, 14, 8).scale(0.072, 0.02, 0.145).rotateX(-0.04).translate(0, 0.322, -0.2)
  const cadarco = mergeGeometries([0, 1, 2].map(k => new THREE.BoxGeometry(0.12, 0.014, 0.022).rotateX(-0.42).translate(0, 0.302 - k * 0.032, -0.42 - k * 0.07)))
  const tira = mergeGeometries([-1, 1].map(s => fio([[0, 0.07, -0.8], [s * 0.06, 0.16, -0.66], [s * 0.125, 0.07, -0.38]], 0.017, 10)))
  return { sola: sola(0.08), cabedal, boca, cadarco, tira }
}
// n: qual das sapateiras. A segunda ganha ids próprios, para o clique destacar só ela.
function montarSapateira(cena, n = 0) {
  const g = new THREE.Group(), S = criarSapateira(), geo = geoSapatos(), r = aleatorio(77 + n * 13), C = comuns(), base = SAPATEIRAS[n]
  const proprio = q => ({ ...q, base, id: n ? `${q.id}|${n + 1}` : q.id })
  g.position.set(base[0], 0, base[1])
  const malhas = varas(g, PECAS.sapateira.map(proprio), 3 + n), pares = []
  amarras(g, S.nos)
  const partes = { sola: [], solaC: [], cabedal: [], boca: [], cadarco: [], tira: [] }
  const X = new THREE.Vector3(1, 0, 0), m = new THREE.Matrix4(), q = new THREE.Quaternion(), cs = Math.cos(SAPATEIRA.angulo), sn = Math.sin(SAPATEIRA.angulo)
  const ct = ['#26323a', '#c8313f', '#2c5fa8', '#e7e3d8', '#4b4f54', '#3f7d55', '#1b1b1d', '#d98a2b'], cc = ['#1d1d20', '#1f4f9a', '#c8313f', '#2f7d4f']
  S.sapatos.forEach(p => {
    const cor = p.modelo === 'tenis' ? ct[Math.floor(r() * ct.length)] : cc[Math.floor(r() * cc.length)]
    for (const s of [-1, 1]) {
      const ny = new THREE.Vector3(0, cs, p.lado * sn), nz = new THREE.Vector3(0, -sn, p.lado * cs)
      X.crossVectors(ny, nz); q.setFromRotationMatrix(m.makeBasis(X, ny, nz))
      const M4 = new THREE.Matrix4().compose(new THREE.Vector3(p.x + s * p.w / 2, p.y, p.z), q, new THREE.Vector3(p.L, p.L, p.L))
      if (s > 0) pares.push(new THREE.Matrix4().compose(new THREE.Vector3(p.x, p.y, p.z), q, new THREE.Vector3(2 * p.w, p.L * 0.3, p.L)))
      if (p.modelo === 'tenis') { partes.sola.push([M4, '#efece4']); partes.cabedal.push([M4, cor]); partes.boca.push([M4, '#121214']); partes.cadarco.push([M4, '#f4f1ea']) } else { partes.solaC.push([M4, cor]); partes.tira.push([M4, '#f0ead8']) }
    }
  })
  const c = new THREE.Color()
  for (const [k, l] of Object.entries(partes)) {
    const im = new THREE.InstancedMesh(geo[k === 'solaC' ? 'sola' : k], M(0xffffff, { side: THREE.DoubleSide }), l.length)
    l.forEach(([mm, cor], i) => { im.setMatrixAt(i, mm); im.setColorAt(i, c.set(cor)) })
    im.castShadow = im.receiveShadow = true; im.raycast = () => {}
    g.add(im)
  }
  // caixa invisível em volta de cada par, para o clique
  const caixas = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, -0.5), new THREE.MeshBasicMaterial({ visible: false }), pares.length)
  pares.forEach((mm, i) => caixas.setMatrixAt(i, mm))
  caixas.userData.lista = SAPATOS.map(proprio)
  g.add(caixas); malhas.push(caixas)
  // varal: cordas e algumas peças penduradas
  const cordas = PECAS.sapateira.filter(q => q.mat === 'corda')
  S.linhas.forEach((l, i) => malhas.push(clicavel(malha(g, fio([[-l.x, l.y, l.z], [0, l.y - 0.02, l.z], [l.x, l.y, l.z]], 0.0035, 24), C.corda), cordas[i])))
  const pendurar = (x, w, h, l, cor) => {
    const p = new THREE.PlaneGeometry(w, 2 * h, 40, 40), a = p.attributes.position
    for (let i = 0; i < a.count; i++) {
      const s = a.getY(i), d = Math.abs(s)
      a.setXYZ(i, a.getX(i), -d, Math.sign(s) * Math.min(0.012, d) + 0.012 * Math.sin(a.getX(i) * 22 + x * 9) * d / h)
    }
    p.computeVertexNormals()
    malha(g, p, M(cor, { side: THREE.DoubleSide, roughness: 0.95 }), [x, l.y - 0.012, l.z])
  }
  const [l0, l1, l2, l3] = S.linhas
  pendurar(-0.62, 0.5, 0.36, l3, '#e7e3d8'); pendurar(0.1, 0.42, 0.32, l3, '#2c79c4'); pendurar(0.68, 0.3, 0.22, l3, '#c8552d')
  pendurar(0.45, 0.48, 0.35, l1, '#d9a441'); pendurar(-0.4, 0.4, 0.3, l0, '#3f7d55'); pendurar(-0.3, 0.26, 0.2, l2, '#f1ebdc')
  cena.add(g)
  return { g, malhas, alvo: alvo(g, 'sapateira', SAPATEIRA.largura, SAPATEIRA.altura, 0.9, [0, SAPATEIRA.altura / 2, 0]) }
}

// ---------- sombrite
function montarSombrite(cena) {
  const g = new THREE.Group(), S = SOMBRITE, s = sombrite(), NU = 48, NV = 28
  const malhas = varas(g, PECAS.sombrite, 15)
  const geo = new THREE.PlaneGeometry(2, 2, NU, NV), p = geo.attributes.position, uv = geo.attributes.uv
  for (let i = 0; i < p.count; i++) {
    const a = s.ponto(p.getX(i), p.getY(i))
    p.setXYZ(i, ...a); uv.setXY(i, a[0], a[2])
  }
  geo.computeVertexNormals()
  const pano = malha(g, geo, new THREE.MeshLambertMaterial({ color: 0x1a2226, alphaMap: trama(), transparent: true, side: THREE.DoubleSide, depthWrite: false }))
  pano.receiveShadow = pano.castShadow = false // a sombra do pano é calculada em clima.js
  const borda = []
  for (const k of [-1, 1]) {
    borda.push(fio(Array.from({ length: 17 }, (_, i) => s.ponto(-1 + i / 8, k)), 0.014, 48))
    borda.push(fio(Array.from({ length: 17 }, (_, i) => s.ponto(k, -1 + i / 8)), 0.014, 48))
  }
  malha(g, mergeGeometries(borda), M(0x20282b))
  cena.add(g)
  return { g, malhas }
}

// ---------- refletores nos pontaletes do sombrite
function montarRefletores(cena) {
  const g = new THREE.Group(), malhas = []
  const corpo = M(0x23282b, { metalness: 0.5, roughness: 0.45 }), vidro = M(0xdfe6ea, { emissive: 0xfff0cf, emissiveIntensity: 0, roughness: 0.2 })
  const aletas = [new THREE.BoxGeometry(0.34, 0.26, 0.05)]
  for (let i = -5; i <= 5; i++) aletas.push(new THREE.BoxGeometry(0.008, 0.22, 0.05).translate(i * 0.028, 0, -0.045))
  const halo = new THREE.SpriteMaterial({ map: brilho(), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0, fog: false })
  for (const q of REFLETORES) {
    const r = new THREE.Group(), [x, y, z] = q.pos, px = Math.sign(x) * SOMBRITE.x
    r.position.set(x, y, z); r.lookAt(...q.mira)
    malhas.push(clicavel(malha(r, mergeGeometries(aletas), corpo), q))
    malha(r, new THREE.PlaneGeometry(0.3, 0.22), vidro, [0, 0, 0.027])
    const s = new THREE.Sprite(halo)
    s.position.z = 0.12; s.scale.setScalar(1.5); s.raycast = () => {}
    r.add(s); g.add(r)
    // alça com duas abraçadeiras no pontalete
    malha(g, new THREE.CylinderGeometry(0.012, 0.012, Math.abs(px - x), 8), corpo, [(px + x) / 2, y - 0.02, z], [0, 0, Math.PI / 2])
    for (const dy of [-0.09, 0.05]) malha(g, new THREE.TorusGeometry(SOMBRITE.d / 2 + 0.004, 0.008, 6, 24), corpo, [px, y + dy, z], [Math.PI / 2, 0, 0])
  }
  cena.add(g)
  // a luz em si é calculada em clima.js; aqui só o vidro aceso e o brilho
  return { g, malhas, intensidade(k) { vidro.emissiveIntensity = 5 * k; halo.opacity = 0.85 * k } }
}

export function criarMoveis(cena) {
  const tenda = montarTenda(cena), lixeira = montarLixeira(cena), [sapateira, sapateira2] = SAPATEIRAS.map((_, n) => montarSapateira(cena, n)), som = montarSombrite(cena), ref = montarRefletores(cena)
  const trocados = new Map(), malhas = [...lixeira.malhas, ...sapateira.malhas, ...sapateira2.malhas], alto = [...som.malhas, ...ref.malhas]
  return {
    tenda, malhas, alto, sombrite: [som.g, ref.g], caixas: [tenda.alvo, lixeira.alvo, sapateira.alvo, sapateira2.alvo],
    luzes(k) { ref.intensidade(k); tenda.noite(k) },
    // destaque: troca o material compartilhado por uma cópia com brilho
    pintar(quem) {
      for (const m of [...malhas, ...alto]) {
        if (!m.userData.peca) continue
        const d = quem(m.userData.peca, m), base = trocados.get(m)
        if (d && !base) { trocados.set(m, m.material); m.material = m.material.clone() }
        if (d) { m.material.emissive.set(d[0]); m.material.emissiveIntensity = d[1] } else if (base) { m.material.dispose(); m.material = base; trocados.delete(m) }
      }
    },
  }
}

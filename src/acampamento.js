import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { BARRACA, TERRENO } from './modelo.js'
import { aleatorio, nylon } from './texturas.js'

const W = BARRACA.largura / 2 - 0.12, F = BARRACA.fundo / 2 - 0.12, H = BARRACA.altura

// Superfície da barraca iglu: pano esticado entre duas varetas cruzadas.
function sup(u, v, o = 0) {
  const h = Math.sqrt(Math.max(0, (1 - Math.abs(u) ** 2.5) * (1 - Math.abs(v) ** 2.5)))
  const vao = 0.07 * Math.sin(Math.min(1, Math.abs(Math.abs(u) - Math.abs(v))) * Math.PI) * h
  return [u * (W + o) * (1 - vao), h * (H + o) * (1 - vao * 0.6) + 0.02, v * (F + o) * (1 - vao)]
}
function malha(u0, u1, v0, v1, nu, nv, o, filtro, arco) {
  const p = [], uv = [], ix = []
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
    const u = u0 + (u1 - u0) * i / nu, v = v0 + (v1 - v0) * j / nv
    const w = arco ? v + (v1 - v) * Math.abs(i / nu * 2 - 1) ** 3 * 0.9 : v
    p.push(...sup(u, w, o)); uv.push(u, w)
  }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
    if (filtro && !filtro((i + 0.5) / nu, (j + 0.5) / nv)) continue
    const k = j * (nu + 1) + i
    // a emenda dos triângulos acompanha as varetas cruzadas, para o vinco sair liso
    if (((i + 0.5) / nu - 0.5) * ((j + 0.5) / nv - 0.5) > 0) ix.push(k, k + nu + 1, k + nu + 2, k, k + nu + 2, k + 1)
    else ix.push(k, k + nu + 1, k + 1, k + 1, k + nu + 1, k + nu + 2)
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3))
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
  g.setIndex(ix)
  g.computeVertexNormals()
  return g
}
const linha = (pts, r, n = 40) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))), n, r, 5)

export function criarBarracas(cena, posicoes) {
  const N = posicoes.length, grupo = new THREE.Group()
  const saia = (u, v) => Math.max(Math.abs(u - 0.5), Math.abs(v - 0.5)) > 0.476
  const varetas = [1, -1].map(s => linha(Array.from({ length: 25 }, (_, i) => { const t = -1 + i / 12; return sup(t * 0.995, s * t * 0.995, 0.03) }), 0.011, 90))
  const cordas = [], estacas = []
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const f = [sx * (W + 0.1), 0.03, sz * (F + 0.1)], e = new THREE.CylinderGeometry(0.008, 0.006, 0.16, 5)
    cordas.push(linha([sup(sx * 0.72, sz * 0.72, 0.02), f], 0.004, 2))
    e.translate(f[0], 0.06, f[2]); estacas.push(e)
  }
  const tecido = nylon()
  tecido.repeat.set(5, 5)
  // zíper em volta da porta e no meio dela
  const porta = (u, w) => sup(u, w, 0.02), arco = u => 0.5 + 0.495 * Math.abs(u / 0.36) ** 3 * 0.9
  const ziper = [linha(Array.from({ length: 33 }, (_, i) => { const u = -0.36 + 0.72 * i / 32; return porta(u, arco(u)) }), 0.007, 80), linha(Array.from({ length: 14 }, (_, i) => porta(0, 0.5 + 0.49 * i / 13)), 0.005, 30)]
  const mat = o => new THREE.MeshStandardMaterial({ roughness: 0.72, side: THREE.DoubleSide, ...o })
  const partes = [
    [malha(-1, 1, -1, 1, 56, 56, 0), mat({ bumpMap: tecido, bumpScale: 0.15, roughness: 0.65 })],
    [malha(-0.36, 0.36, 0.5, 0.995, 34, 30, 0.012, null, true), mat({ color: 0x2a3136, roughness: 0.85 })],
    [mergeGeometries(ziper), mat({ color: 0xc9c4b4, roughness: 0.5 })],
    [malha(-1, 1, -1, 1, 84, 84, 0.015, saia), mat({ color: 0x3a4146 })],
    [mergeGeometries(varetas), mat({ color: 0xd9d4c6 })],
    [mergeGeometries(cordas), mat({ color: 0xf2efe6 })],
    [mergeGeometries(estacas), mat({ color: 0xc9ccd0, metalness: 0.6, roughness: 0.4 })],
  ].map(([g, m]) => {
    const im = new THREE.InstancedMesh(g, m, N)
    im.castShadow = im.receiveShadow = true
    im.raycast = () => {}
    grupo.add(im)
    return im
  })
  const cores = ['#2f6f9f', '#c8552d', '#3f7d55', '#d9a441', '#8a3b3b', '#4c6a8c'], r = aleatorio(9)
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), c = new THREE.Color(), um = new THREE.Vector3(1, 1, 1), Y = new THREE.Vector3(0, 1, 0)
  let ant = -1
  posicoes.forEach((b, i) => {
    m.compose(new THREE.Vector3(b.x, 0, b.z), q.setFromAxisAngle(Y, (b.porta < 0 ? Math.PI : 0) + (r() - 0.5) * 0.03), um)
    for (const im of partes) im.setMatrixAt(i, m)
    partes[0].setColorAt(i, c.set(cores[ant = (ant + 1 + Math.floor(r() * 4)) % cores.length]))
  })
  // caixas invisíveis: impedem o clique de atravessar a barraca
  const caixa = new THREE.InstancedMesh(new THREE.BoxGeometry(2 * W * 0.9, H * 0.85, 2 * F * 0.9), new THREE.MeshBasicMaterial({ visible: false }), N)
  posicoes.forEach((b, i) => caixa.setMatrixAt(i, m.makeTranslation(b.x, H * 0.42, b.z)))
  caixa.computeBoundingSphere()
  grupo.add(caixa); partes.push(caixa)
  cena.add(grupo)
  return { grupo, caixa, quantidade(n) { for (const im of partes) im.count = n } }
}

// Estacas e corda marcando o limite do terreno, com a frente aberta no portal.
export function criarCerca(cena, abertura) {
  const X = TERRENO.frente / 2, Z = TERRENO.lateral / 2, pts = []
  const seg = (a, b) => {
    const n = Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 2.4)
    for (let i = 0; i <= n; i++) pts.push([a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n, i < n])
  }
  seg([-abertura, Z], [-X, Z]); seg([-X, Z], [-X, -Z]); seg([-X, -Z], [X, -Z]); seg([X, -Z], [X, Z]); seg([X, Z], [abertura, Z])
  const estacas = [], cordas = []
  pts.forEach((p, i) => {
    const e = new THREE.CylinderGeometry(0.028, 0.028, 0.8, 8)
    e.translate(p[0], 0.4, p[1]); estacas.push(e)
    if (!p[2]) return
    const n = pts[i + 1]
    for (const y of [0.38, 0.7]) cordas.push(linha([[p[0], y, p[1]], [(p[0] + n[0]) / 2, y - 0.07, (p[1] + n[1]) / 2], [n[0], y, n[1]]], 0.007, 10))
  })
  const g = new THREE.Group()
  for (const [l, c] of [[estacas, 0xb98f5c], [cordas, 0xe9dfc4]]) {
    const m = new THREE.Mesh(mergeGeometries(l), new THREE.MeshStandardMaterial({ color: c, roughness: 0.85 }))
    m.castShadow = true
    m.raycast = () => {}
    g.add(m)
  }
  cena.add(g)
  return g
}

// Desbravador de 1,70 m para dar noção de escala.
export function criarPessoa() {
  const g = new THREE.Group(), M = c => new THREE.MeshStandardMaterial({ color: c, roughness: 0.8 })
  const pele = M(0x9a6a48), camisa = M(0xc9b98e), calca = M(0x24402f), lenco = M(0xf0c419), cabelo = M(0x2a1c14), bota = M(0x1d1b1a)
  const add = (geo, mat, x, y, z, rx = 0, rz = 0, sx = 1, sz = 1) => {
    const m = new THREE.Mesh(geo, mat)
    m.position.set(x, y, z); m.rotation.set(rx, 0, rz); m.scale.set(sx, 1, sz)
    m.castShadow = m.receiveShadow = true
    m.raycast = () => {}
    g.add(m)
  }
  const cap = (r, l) => new THREE.CapsuleGeometry(r, l, 6, 14)
  for (const s of [-1, 1]) {
    add(cap(0.066, 0.62), calca, s * 0.088, 0.48, 0)
    add(cap(0.05, 0.13), bota, s * 0.092, 0.05, 0.04, Math.PI / 2)
    add(cap(0.044, 0.24), camisa, s * 0.225, 1.22, 0, 0, s * 0.14)
    add(cap(0.034, 0.22), pele, s * 0.262, 0.95, 0.03, -0.18, s * 0.05)
  }
  const tronco = [[0, 0.78], [0.15, 0.8], [0.155, 0.95], [0.15, 1.05], [0.185, 1.28], [0.17, 1.38], [0.07, 1.43], [0, 1.44]]
  add(new THREE.LatheGeometry(tronco.map(p => new THREE.Vector2(...p)), 20), camisa, 0, 0, 0, 0, 0, 1.08, 0.66)
  add(new THREE.CylinderGeometry(0.157, 0.157, 0.045, 20), bota, 0, 0.86, 0, 0, 0, 1.08, 0.68)
  add(cap(0.047, 0.06), pele, 0, 1.45, 0)
  add(new THREE.SphereGeometry(0.098, 20, 16), pele, 0, 1.585, 0.005, 0, 0, 0.86, 0.98)
  add(new THREE.SphereGeometry(0.104, 20, 12, 0, Math.PI * 2, 0, 1.55), cabelo, 0, 1.6, -0.008, -0.2, 0, 0.9, 1.02)
  for (const s of [-1, 1]) add(new THREE.SphereGeometry(0.011, 8, 8), bota, s * 0.034, 1.595, 0.094)
  add(new THREE.SphereGeometry(0.014, 8, 8), pele, 0, 1.57, 0.102)
  add(new THREE.TorusGeometry(0.083, 0.026, 8, 20), lenco, 0, 1.405, 0.012, Math.PI / 2 - 0.25)
  add(new THREE.ConeGeometry(0.045, 0.2, 4), lenco, 0, 1.28, 0.125, Math.PI - 0.12, 0, 1, 0.4)
  return g
}

import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { madeira, topoMadeira, corda, aleatorio } from './texturas.js'

const AZUL = 0x2b82ff, LARANJA = 0xff5f1f
const RHO = 0.0065   // raio da corda azul
const R = 0.006      // raio da corda laranja

let mats
function materiais() {
  if (mats) return mats
  const m = madeira(), tc = corda()
  return (mats = {
    lado: new THREE.MeshStandardMaterial({ map: m.map, bumpMap: m.bump, bumpScale: 1.6, roughness: 0.78 }),
    topo: new THREE.MeshStandardMaterial({ map: topoMadeira(), roughness: 0.85 }),
    azul: new THREE.MeshStandardMaterial({ color: AZUL, map: tc, roughness: 0.62, side: THREE.DoubleSide }),
    laranja: new THREE.MeshStandardMaterial({ color: LARANJA, map: tc, roughness: 0.62 }),
  })
}

// Roliço com leve conicidade, ondulação e curvatura de madeira natural.
function geoRolico(L, d, r) {
  const RAD = 22, hs = Math.max(4, Math.round(L * 5))
  const geo = new THREE.CylinderGeometry(d / 2, d / 2, L, RAD, hs)
  const p = geo.attributes.position, uv = geo.attributes.uv
  const fase = r() * 9, curva = (r() - 0.5) * 0.006 * L, un = r(), vn = r(), nLado = (RAD + 1) * (hs + 1)
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i), t = y / L, a = Math.atan2(p.getZ(i), p.getX(i))
    const k = 1 - t * 0.05 + 0.018 * Math.sin(t * 9 * L + fase) + 0.014 * Math.sin(a * 3 + fase + t * 4)
    p.setX(i, p.getX(i) * k + curva * (1 - 4 * t * t))
    p.setZ(i, p.getZ(i) * k)
    if (i < nLado) uv.setXY(i, uv.getX(i) + un, uv.getY(i) * L / 1.6 + vn)
  }
  geo.computeVertexNormals()
  return geo
}

function tubo(pts, raio, fechado = false, segs = 60, rad = 5) {
  const c = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p)), fechado, 'centripetal')
  const g = new THREE.TubeGeometry(c, segs, raio, rad, fechado), uv = g.attributes.uv, n = Math.max(1, Math.round(c.getLength() / (raio * 5)))
  for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * n)
  return g
}
// Laço circular: f(cos, sen) devolve o ponto no espaço.
const laco = (f, raio = R, segs = 30) => tubo(Array.from({ length: 12 }, (_, i) => {
  const a = i / 12 * Math.PI * 2
  return f(Math.cos(a), Math.sin(a))
}), raio, true, segs)

// Amarra quadrada: passa na frente da peça B, atrás da peça A e termina com o enforco.
function geoAmarra(rA, rB, voltas) {
  const partes = [], dB = rA + rB, q = Math.SQRT1_2
  for (let k = 0; k < voltas; k++) {
    const o = k * RHO * 2.05, RA = rA + RHO, RB = rB + RHO, bo = rA + RHO + o, ao = rB + RHO + o, pts = []
    const frente = (b, s) => { for (const [a, n] of [[-q, q], [0, 1], [q, q]]) pts.push([s * a * RB, b, dB + n * RB]) }
    const tras = (a, s) => { for (const [b, n] of [[-q, -q], [0, -1], [q, -q]]) pts.push([a, s * b * RA, n * RA]) }
    frente(bo, 1); pts.push([ao, bo, dB / 2]); tras(ao, -1); pts.push([ao, -bo, dB / 2])
    frente(-bo, -1); pts.push([-ao, -bo, dB / 2]); tras(-ao, 1); pts.push([-ao, bo, dB / 2])
    partes.push(tubo(pts, RHO, true, 84))
  }
  const E = Math.max(rA, rB) + RHO * 1.2
  for (let k = 0; k < 2; k++) partes.push(laco((c, s) => [c * E, s * E, rA + (k - 0.5) * RHO * 2], RHO, 40))
  return mergeGeometries(partes)
}

// Amarra de feixe para peças inclinadas: voltas que abraçam as duas madeiras juntas.
// Eixos: x = bissetriz das peças, y = lado, z = de A para B.
function geoFeixe(rA, rB, voltas) {
  const partes = [], dB = rA + rB, RA = rA + RHO, RB = rB + RHO, q = Math.SQRT1_2
  for (let k = 0; k < voltas; k++) {
    const x = (k - (voltas - 1) / 2) * RHO * 2.05
    const pts = [[0, -RA], [q * RA, -q * RA], [RA, 0], [RB, dB], [q * RB, dB + q * RB], [0, dB + RB], [-q * RB, dB + q * RB], [-RB, dB], [-RA, 0], [-q * RA, -q * RA]]
    partes.push(tubo(pts.map(([y, z]) => [x, y * 1.04, z]), RHO, true, 56))
  }
  return mergeGeometries(partes)
}

function redeEEscada(cordas) {
  const g = [], nos = [], r = aleatorio(5)
  for (const c of cordas) {
    if (c.tipo === 'rede') {
      const e = Math.sign(c.x1 - c.x0), xa = c.x0 + e * c.r, xb = c.x1 - e * c.r, H = c.y1 - c.y0
      const f = (u, v) => [xa + (xb - xa) * u, c.y0 + H * v - 0.018 * Math.sin(Math.PI * u), c.z + 0.01 + 0.012 * Math.sin(u * 7 + v * 5)]
      for (let i = 0; i < c.nh; i++) {
        const v = i / (c.nh - 1), y = c.y0 + H * v
        g.push(tubo(Array.from({ length: 9 }, (_, k) => f(k / 8, v)), R, false, 28))
        for (const x of [c.x0, c.x1]) for (const k of [0, 1])
          g.push(laco((a, b) => [x + a * (c.r + R * 0.7), y + k * R * 2.1 + b * 0.004, c.z + b * (c.r + R * 0.7)]))
      }
      for (let j = 0; j < c.nv; j++) {
        const u = (j + 1) / (c.nv + 1) + (r() - 0.5) * 0.02
        g.push(tubo(Array.from({ length: 12 }, (_, k) => { const p = f(u + 0.012 * Math.sin(k + j), k / 11); p[2] += 0.006; return p }), R, false, 44))
        for (let i = 0; i < c.nh; i++) {
          const p = f(u, i / (c.nh - 1)), n = new THREE.IcosahedronGeometry(0.013, 1)
          n.translate(p[0], p[1], p[2] + 0.003); nos.push(n)
        }
      }
    } else for (const z of c.zs) {
      const dx = c.x - c.xTopo, pts = [[c.xTopo, c.yTopo + 0.045, z], [c.xTopo + dx * 0.8, c.yTopo, z]]
      c.ys.forEach((y, i) => {
        pts.push([c.x + 0.03 * (i % 2 ? 1 : -1), y, z])
        if (i < c.ys.length - 1) pts.push([c.x, (y + c.ys[i + 1]) / 2, z])
      })
      g.push(tubo(pts, R * 1.25, false, 90))
      for (const k of [-1, 1]) g.push(laco((a, b) => [c.xTopo + a * 0.048, c.yTopo + b * 0.048, z + k * R * 1.1]))
      for (const y of c.ys) for (const k of [-1, 0, 1]) g.push(laco((a, b) => [c.x + a * 0.031, y + b * 0.031, z + k * R * 2.1], R, 24))
    }
  }
  return [mergeGeometries(g), mergeGeometries(nos)]
}

export function montarPortal(portal) {
  const M = materiais(), grupo = new THREE.Group(), malhas = new Map(), Y = new THREE.Vector3(0, 1, 0)

  portal.pecas.forEach((q, i) => {
    const r = aleatorio(i * 97 + 13), a = new THREE.Vector3(...q.a), b = new THREE.Vector3(...q.b)
    const lado = M.lado.clone(), topo = M.topo.clone(), tom = 0.86 + r() * 0.24
    lado.color.setRGB(tom, tom * (0.96 + r() * 0.05), tom * (0.9 + r() * 0.1))
    topo.color.copy(lado.color)
    const m = new THREE.Mesh(geoRolico(q.comprimento, q.d, r), [lado, topo, topo])
    m.position.lerpVectors(a, b, 0.5)
    m.quaternion.setFromUnitVectors(Y, b.clone().sub(a).normalize())
    m.castShadow = m.receiveShadow = true
    m.userData.peca = q
    grupo.add(m); malhas.set(q.id, m)
  })

  const porMedida = new Map()
  for (const x of portal.amarras) {
    x.feixe = Math.abs(x.a.reduce((s, c, i) => s + c * x.b[i], 0)) > 0.3
    const k = `${x.rA}|${x.rB}|${x.voltas}|${x.feixe}`
    if (!porMedida.has(k)) porMedida.set(k, [])
    porMedida.get(k).push(x)
  }
  const mt = new THREE.Matrix4(), v = a => new THREE.Vector3(...a)
  for (const l of porMedida.values()) {
    const im = new THREE.InstancedMesh(l[0].feixe ? geoFeixe(l[0].rA, l[0].rB, 7) : geoAmarra(l[0].rA, l[0].rB, l[0].voltas), M.azul, l.length)
    l.forEach((x, i) => {
      const a = v(x.a), b = v(x.b), n = v(x.normal)
      if (x.feixe) { a.addScaledVector(b, Math.sign(a.dot(b))).normalize(); b.crossVectors(n, a) }
      im.setMatrixAt(i, mt.makeBasis(a, b, n).setPosition(...x.ponto))
    })
    im.castShadow = im.receiveShadow = true
    im.raycast = () => {}
    grupo.add(im)
  }

  for (const geo of redeEEscada(portal.cordas)) {
    const m = new THREE.Mesh(geo, M.laranja)
    m.castShadow = m.receiveShadow = true
    m.raycast = () => {}
    grupo.add(m)
  }

  return {
    grupo, malhas,
    destruir() {
      grupo.removeFromParent()
      grupo.traverse(o => {
        if (!o.isMesh) return
        o.geometry.dispose()
        if (o.isInstancedMesh) o.dispose()
        if (Array.isArray(o.material)) o.material.forEach(x => x.dispose())
      })
    },
  }
}

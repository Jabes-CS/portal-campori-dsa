import * as THREE from 'three'

const NX = 34, NY = 20
const cache = new Map(), carregador = new THREE.TextureLoader()
function tex(id) {
  if (!cache.has(id)) {
    const t = carregador.load(`${import.meta.env.BASE_URL}bandeiras/${id}.jpg`)
    t.colorSpace = THREE.SRGBColorSpace
    t.anisotropy = 16
    cache.set(id, t)
  }
  return cache.get(id)
}
const branco = new THREE.MeshStandardMaterial({ color: 0xf1ece0, roughness: 0.8 })

export function criarBandeiras(portal) {
  const grupo = new THREE.Group(), lista = []
  const aro = (x, y, z, rx, rz, vertical) => {
    const t = new THREE.Mesh(new THREE.TorusGeometry(1, 0.07, 6, 28), branco)
    t.scale.set(rx, rz, 0.08)
    t.rotation.set(vertical ? 0 : Math.PI / 2, vertical ? Math.PI / 2 : 0, 0)
    t.position.set(x, y, z)
    t.castShadow = true
    t.raycast = () => {}
    grupo.add(t)
  }
  portal.bandeiras.forEach((b, i) => {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(b.largura, b.altura, NX, NY),
      new THREE.MeshStandardMaterial({ map: tex(b.id), side: THREE.DoubleSide, roughness: 0.74 }),
    )
    m.position.set(b.x, b.y, b.z)
    m.castShadow = m.receiveShadow = true
    m.frustumCulled = false
    m.userData.bandeira = b
    grupo.add(m)
    lista.push({ b, m, fase: i * 1.9 + 1 })
    // os roliços do piso avançam para a frente: abaixo deles o tecido passa por fora
    lista[i].piso = (b.modo === 'mastro' ? portal.medidas.pisoTorre : portal.medidas.pisoCentro) - b.y
    lista[i].fora = portal.medidas.meioPiso + 0.03 - b.z
    // amarração: no pontalete (3 laços) ou no guarda-corpo central (5 laços)
    const { zf, ygc } = portal.medidas, rp = portal.p.dPontalete / 2
    if (b.modo === 'mastro') {
      for (const y of [b.y - 0.025, b.y - b.altura / 2, b.y - b.altura + 0.025])
        aro(b.x, y, (zf - rp + b.z) / 2, rp + 0.012, (b.z - zf + rp) / 2 + 0.006, false)
    } else {
      for (const u of [0.02, 0.26, 0.5, 0.74, 0.98]) aro(b.x + b.largura * u, ygc, b.z - 0.045, 0.05, 0.05, true)
    }
  })

  return {
    grupo, lista,
    destruir() { grupo.removeFromParent(); grupo.traverse(o => { if (o.isMesh) { o.geometry.dispose(); if (o.material !== branco) o.material.dispose() } }) },
    // v: 0 = calmaria, 1 = vento forte
    atualizar(t, v) {
      for (const { b, m, fase, piso, fora } of lista) {
        const p = m.geometry.attributes.position, L = b.largura, H = b.altura, vel = 2.2 + v * 6.5
        const raj = v * (0.82 + 0.18 * Math.sin(t * 0.7 + fase) + 0.08 * Math.sin(t * 2.3 + fase * 2))
        if (b.modo === 'mastro') {
          // presa no lado do pontalete: cada linha avança passo a passo, mantendo o comprimento do tecido
          const queda = Math.max(0, 1.12 - raj * 1.75), ds = L / NX
          for (let j = 0; j <= NY; j++) {
            const w = j / NY
            let x = 0, z = 0, y = -w * H
            for (let i = 0; i <= NX; i++) {
              const u = i / NX
              p.setXYZ(j * (NX + 1) + i, x, y, z)
              const giro = Math.sin(u * 7.2 - t * vel + fase + w * 1.1) * (0.16 + 0.62 * u) * (0.35 + raj * 0.75)
                + 0.22 + 0.18 * Math.sin(t * 0.5 + fase) * raj + queda * 0.9 * Math.sin(u * 13 + w * 2)
              const cai = -queda * (0.7 + 0.5 * u) + 0.07 * Math.sin(u * 5 - t * vel * 0.7 + fase) * raj
              x += Math.cos(giro) * Math.cos(cai) * ds
              z += Math.sin(giro) * Math.cos(cai) * ds
              y += Math.sin(cai) * ds
            }
          }
        } else {
          // pendurada pela borda de cima no guarda-corpo
          const balanco = 0.5 + 0.5 * Math.sin(t * 1.1 + fase)
          for (let j = 0; j <= NY; j++) for (let i = 0; i <= NX; i++) {
            const u = i / NX, w = j / NY, k = Math.pow(w, 1.25)
            const onda = Math.sin(u * 8.5 - t * vel * 0.75 + w * 2.2) * 0.045 + Math.sin(u * 15 - t * vel * 1.15 + w * 4) * 0.014
            p.setXYZ(j * (NX + 1) + i,
              u * L + k * raj * 0.035 * Math.sin(t * 1.6),
              -w * H + k * raj * 0.03 * balanco,
              k * (onda * (0.35 + raj * 1.5) + raj * 0.16 * balanco + 0.03) + 0.006 * Math.sin(u * 31) * (1 - w))
          }
        }
        for (let i = 0; i < p.count; i++) {
          const k = Math.min(1, Math.max(0, (piso + 0.14 - p.getY(i)) / 0.14)), z = p.getZ(i)
          if (k > 0 && z < fora) p.setZ(i, z + (fora - z) * k * k * (3 - 2 * k))
        }
        p.needsUpdate = true
        m.geometry.computeVertexNormals()
      }
    },
  }
}

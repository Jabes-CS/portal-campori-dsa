// Linhas de medida no 3D, com etiquetas em HTML.
import * as THREE from 'three'
import { CSS2DObject } from 'three/addons/renderers/CSS2DRenderer.js'
import { TERRENO } from './modelo.js'

export const metros = (v, c = 2) => v.toFixed(c).replace('.', ',') + ' m'
const mat = new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false })
const Y = new THREE.Vector3(0, 1, 0)

function cota(grupo, a, b, texto, aba, { esp = 0.008, classe = '' } = {}) {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), O = new THREE.Vector3(...aba)
  const barra = (p, q) => {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(esp, esp, p.distanceTo(q), 6), mat)
    m.position.lerpVectors(p, q, 0.5)
    m.quaternion.setFromUnitVectors(Y, q.clone().sub(p).normalize())
    m.raycast = () => {}
    grupo.add(m)
  }
  barra(A, B)
  for (const p of [A, B]) barra(p.clone().sub(O), p.clone().add(O))
  const el = document.createElement('div')
  el.className = 'cota ' + classe
  el.textContent = texto
  const l = new CSS2DObject(el)
  l.position.lerpVectors(A, B, 0.5)
  grupo.add(l)
}

function limpar(g) {
  g.traverse(o => { if (o.isCSS2DObject) o.element.remove(); else if (o.isMesh) o.geometry.dispose() })
  g.clear()
}

export function cotasPortal(grupo, portal, cova) {
  limpar(grupo)
  const { p, medidas: m } = portal, L = m.largura / 2, z = m.meioPiso + 0.45, x = L + 0.45
  cota(grupo, [-L, 0.03, z], [L, 0.03, z], `Largura total ${metros(m.largura)}`, [0, 0, 0.09])
  cota(grupo, [-m.entreTorres / 2, 0.75, 0], [m.entreTorres / 2, 0.75, 0], `Passagem ${metros(m.entreTorres)}`, [0, 0.07, 0])
  cota(grupo, [m.entreTorres / 2 - 0.45, 0, 0], [m.entreTorres / 2 - 0.45, p.passagem, 0], `Altura livre ${metros(p.passagem)}`, [0.07, 0, 0])
  cota(grupo, [x, 0, m.zf], [x, p.altura, m.zf], `Altura ${metros(p.altura)}`, [0.09, 0, 0])
  cota(grupo, [-x, 0.03, -m.meioPiso], [-x, 0.03, m.meioPiso], `Profundidade ${metros(m.profundidade)}`, [0.09, 0, 0])
  if (cova) cota(grupo, [x, -p.enterro, m.zf], [x, 0, m.zf], `Enterrado ${metros(p.enterro)}`, [0.09, 0, 0], { classe: 'terra' })
}

export function cotasTerreno(grupo) {
  limpar(grupo)
  const X = TERRENO.frente / 2, Z = TERRENO.lateral / 2
  cota(grupo, [-X, 0.05, Z + 2.6], [X, 0.05, Z + 2.6], `Frente ${metros(TERRENO.frente)}`, [0, 0, 0.3], { esp: 0.025 })
  cota(grupo, [X + 1, 0.05, -Z], [X + 1, 0.05, Z], `Lateral ${metros(TERRENO.lateral)}`, [0.3, 0, 0], { esp: 0.025 })
}

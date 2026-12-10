import '@fontsource/barlow/400.css'
import '@fontsource/barlow/500.css'
import '@fontsource/barlow/600.css'
import '@fontsource/barlow-condensed/600.css'
import '@fontsource/barlow-condensed/700.css'
import './style.css'
import * as THREE from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { CSS2DRenderer, CSS2DObject } from 'three/addons/renderers/CSS2DRenderer.js'
import { criarPortal, layoutBarracas, PADRAO, TERRENO, TIPOS } from './modelo.js'
import { calcular } from './calculo.js'
import { criarAmbiente } from './ambiente.js'
import { criarGrama } from './grama.js'
import { montarPortal } from './portal3d.js'
import { criarBandeiras } from './bandeiras.js'
import { criarBarracas, criarCerca, criarPessoa } from './acampamento.js'
import { cotasPortal, cotasTerreno, metros } from './cotas.js'
import { criarUI } from './ui.js'

const el = document.getElementById('cena')
const celular = () => innerWidth <= 860
const calmo = matchMedia('(prefers-reduced-motion: reduce)').matches

// ---------- renderizador e câmera
const gl = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' })
gl.shadowMap.enabled = true
gl.shadowMap.type = THREE.PCFShadowMap
gl.toneMapping = THREE.ACESFilmicToneMapping
gl.toneMappingExposure = 0.92
let proporcao = Math.min(devicePixelRatio, celular() ? 1.5 : 2)
gl.setPixelRatio(proporcao)
el.append(gl.domElement)
const rot = new CSS2DRenderer()
rot.domElement.className = 'etiquetas'
el.append(rot.domElement)

const cena = new THREE.Scene()
const camera = new THREE.PerspectiveCamera(42, 1, 0.05, 900)
const orbita = new OrbitControls(camera, gl.domElement)
Object.assign(orbita, { enableDamping: true, dampingFactor: 0.08, minDistance: 0.6, maxDistance: 60, maxPolarAngle: Math.PI / 2 - 0.015, zoomToCursor: true })

// ---------- cena
const ORIGEM = new THREE.Vector3(0, 0, TERRENO.lateral / 2 - 1.1)
const vagas = layoutBarracas()
const ambiente = criarAmbiente(cena, ORIGEM)
const grama = criarGrama(cena, ORIGEM)
if (celular()) grama.qualidade(0.5)
const barracas = criarBarracas(cena, vagas)
const cerca = criarCerca(cena, 3.6)
const gPortal = new THREE.Group()
gPortal.position.copy(ORIGEM)
const gCotas = new THREE.Group(), gTerreno = new THREE.Group(), gAlvo = new THREE.Group()
gPortal.add(gCotas, gAlvo)
const pessoa = criarPessoa()
pessoa.position.set(-0.55, 0, 0.35)
gPortal.add(pessoa)
cena.add(gPortal, gTerreno)
cotasTerreno(gTerreno)

const S = {
  params: { ...PADRAO }, portal: null, calculo: null, selecionada: null, tipo: null,
  nBarracas: vagas.length, maxBarracas: vagas.length,
  ver: { cotas: true, bandeiras: true, barracas: true, pessoa: true }, vista: 'portal', vento: 0.6, cova: false,
}
let p3d, b3d

function reconstruir() {
  const id = S.selecionada?.id, eraBandeira = S.selecionada?.bandeira
  p3d?.destruir(); b3d?.destruir()
  S.portal = criarPortal(S.params)
  S.calculo = calcular(S.portal)
  p3d = montarPortal(S.portal)
  b3d = criarBandeiras(S.portal)
  gPortal.add(p3d.grupo, b3d.grupo)
  const lista = eraBandeira ? S.portal.bandeiras.map(b => ({ ...b, bandeira: true })) : S.portal.pecas
  S.selecionada = lista.find(q => q.id === id) || null
  grama.pintar(S.ver.barracas ? vagas.slice(0, S.nBarracas) : [], S.portal)
  aplicar()
}

// ---------- destaque
const fantasma = new THREE.MeshBasicMaterial({ color: 0xff6a2b, transparent: true, opacity: 0.55, depthTest: false })
function pintar() {
  for (const [id, m] of p3d.malhas) {
    const q = m.userData.peca, sel = S.selecionada?.id === id, tipo = S.tipo === q.tipo, sobre = emCima === m
    const cor = sel ? 0xff5a1a : tipo ? TIPOS[q.tipo].cor : 0xffffff
    for (const x of m.material) { x.emissive.set(cor); x.emissiveIntensity = sel ? 0.5 : tipo ? 0.42 : sobre ? 0.16 : 0 }
  }
}
function marcarAlvo() {
  gAlvo.traverse(o => { if (o.isCSS2DObject) o.element.remove(); else if (o.isMesh) o.geometry.dispose() })
  gAlvo.clear()
  const q = S.selecionada
  if (!q) return
  const etiqueta = (txt, pos, classe = 'alvo') => {
    const d = document.createElement('div')
    d.className = 'cota ' + classe; d.textContent = txt
    const l = new CSS2DObject(d)
    l.position.set(...pos); gAlvo.add(l)
  }
  if (q.bandeira) return
  const meio = q.a.map((v, i) => (v + q.b[i]) / 2)
  if (!q.enterrado) return etiqueta(metros(q.comprimento), [meio[0], meio[1] + 0.14, meio[2]])
  // mostra a parte enterrada mesmo com o chão na frente
  const m = new THREE.Mesh(new THREE.CylinderGeometry(q.d / 2, q.d / 2, q.enterrado, 20), fantasma)
  m.position.set(q.a[0], -q.enterrado / 2, q.a[2]); m.renderOrder = 10; m.raycast = () => {}
  gAlvo.add(m)
  etiqueta(`${metros(q.comprimento - q.enterrado)} acima do chão`, [q.a[0], (q.comprimento - q.enterrado) * 0.55, q.a[2]])
  etiqueta(`${metros(q.enterrado)} na terra`, [q.a[0], -q.enterrado / 2, q.a[2]], 'terra')
}

function aplicar() {
  const longe = S.vista === 'terreno' || S.vista === 'topo'
  b3d.grupo.visible = S.ver.bandeiras
  barracas.grupo.visible = S.ver.barracas
  pessoa.visible = S.ver.pessoa && !S.cova
  cotasPortal(gCotas, S.portal, S.cova)
  const verEtiqueta = (g, v) => { g.visible = v; g.traverse(o => { if (o.isCSS2DObject) o.visible = v }) }
  verEtiqueta(gCotas, S.ver.cotas && !longe)
  verEtiqueta(gTerreno, S.ver.cotas && longe)
  cerca.visible = !S.cova
  ambiente.recortar(S.cova, S.params.enterro); grama.recortar(S.cova)
  orbita.maxPolarAngle = S.cova ? Math.PI * 0.62 : Math.PI / 2 - 0.015
  pintar(); marcarAlvo()
}

// ---------- vistas
const VISTAS = {
  portal: [[-4.3, 2.3, 7.2], [0, 1.35, 0]],
  frente: [[0, 1.65, 8.6], [0, 1.45, 0]],
  lateral: [[-8.2, 1.9, -0.25], [0, 1.4, 0]],
  entrada: [[0.9, 1.6, 4.4], [0, 1.7, -3]],
  solo: [[-2.6, 1.15, 8.0], [0, 0.85, 0]],
  terreno: [[-17, 15, 18], [0, 0, -7]],
  topo: [[0, 34, -6.1], [0, 0, -6.2]],
}
let voo = null, fator = 1
const afastar = () => { const a = areaUtil(); return Math.max(1, 1.5 * a.h / a.w) }
function vista(nome, direto) {
  S.vista = nome
  const cova = nome === 'solo'
  if (cova !== S.cova) S.cova = cova
  ui.vistaAtiva(nome); aplicar()
  const [p, t] = VISTAS[nome], alvo = new THREE.Vector3(...t), pos = new THREE.Vector3(...p)
  // em tela estreita, afasta até caber a mesma largura
  pos.sub(alvo).multiplyScalar(afastar()).add(alvo)
  alvo.add(ORIGEM); pos.add(ORIGEM)
  if (direto || calmo) { camera.position.copy(pos); orbita.target.copy(alvo); voo = null } else voo = { t: 0, p0: camera.position.clone(), t0: orbita.target.clone(), p1: pos, t1: alvo }
}

// ---------- ações do painel
let pendente = false
const ui = criarUI({
  redimensionar: () => redimensionar(),
  selecionar,
  tipo(t) { S.tipo = t; S.selecionada = null; aplicar(); ui.desenhar(S) },
  parametros(p) {
    Object.assign(S.params, p)
    if (pendente) return
    pendente = true
    requestAnimationFrame(() => { pendente = false; reconstruir() })
  },
  barracas(n) { S.nBarracas = n; barracas.quantidade(n); grama.pintar(S.ver.barracas ? vagas.slice(0, n) : [], S.portal) },
  vista,
  ver(k, v) { S.ver[k] = v; if (k === 'barracas') grama.pintar(v ? vagas.slice(0, S.nBarracas) : [], S.portal); aplicar() },
  vento(v) { S.vento = v },
})
function selecionar(q) {
  S.selecionada = q; S.tipo = null
  aplicar()
  if (q) { ui.expandir(); ui.abrir('pecas') } else ui.desenhar(S, true)
}

// ---------- ponteiro
const raio = new THREE.Raycaster(), mouse = new THREE.Vector2(), chao0 = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), toque = new THREE.Vector3()
let emCima = null, dedo = null, baixou = null, moveu = false
function mirar(e) {
  const r = el.getBoundingClientRect()
  mouse.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1)
  raio.setFromCamera(mouse, camera)
}
function acertar() {
  const alvos = [...p3d.malhas.values(), ...(S.ver.bandeiras ? b3d.lista.map(x => x.m) : [])]
  return raio.intersectObjects(alvos, false)[0]
}
let ultimo = null
gl.domElement.addEventListener('pointermove', e => { ultimo = e; moveu = true })
gl.domElement.addEventListener('pointerleave', () => { dedo = null; ultimo = null; if (emCima) { emCima = null; pintar() } })
gl.domElement.addEventListener('pointerdown', e => { baixou = [e.clientX, e.clientY]; voo = null })
gl.domElement.addEventListener('wheel', () => { voo = null }, { passive: true })
gl.domElement.addEventListener('pointerup', e => {
  if (!baixou || Math.hypot(e.clientX - baixou[0], e.clientY - baixou[1]) > 6) { baixou = null; return }
  baixou = null
  mirar(e)
  const m = acertar()?.object
  if (m) selecionar(m.userData.peca || { ...m.userData.bandeira, bandeira: true })
  else if (S.selecionada || S.tipo) selecionar(null)
})
function passarPonteiro() {
  if (!moveu || !ultimo) return
  moveu = false
  mirar(ultimo)
  const p = raio.ray.intersectPlane(chao0, toque)
  dedo = p && camera.position.distanceTo(p) < 18 ? p : null
  if (baixou || ultimo.pointerType === 'touch') return
  const m = acertar()?.object, novo = m?.userData.peca ? m : null
  el.classList.toggle('apontando', !!m)
  if (novo !== emCima) { emCima = novo; pintar() }
}

// ---------- teclado: WASD ou setas para andar
const teclas = new Set()
addEventListener('keydown', e => {
  if (e.target.closest?.('input, button')) return
  if (e.key === 'Escape') selecionar(null)
  teclas.add(e.key.toLowerCase())
})
addEventListener('keyup', e => teclas.delete(e.key.toLowerCase()))
addEventListener('blur', () => teclas.clear())
const fr = new THREE.Vector3(), la = new THREE.Vector3()
function andar(dt) {
  const t = (...k) => k.some(x => teclas.has(x)), f = t('w', 'arrowup') - t('s', 'arrowdown'), l = t('d', 'arrowright') - t('a', 'arrowleft')
  if (!f && !l) return
  voo = null
  camera.getWorldDirection(fr).setY(0).normalize()
  la.crossVectors(fr, camera.up)
  fr.multiplyScalar(f).addScaledVector(la, l).normalize().multiplyScalar(dt * 3)
  camera.position.add(fr); orbita.target.add(fr)
}

// ---------- tamanho: centraliza a cena na área que o painel não cobre
function areaUtil() {
  const p = document.getElementById('painel').getBoundingClientRect()
  return celular() ? { w: innerWidth, h: p.top } : { w: p.left, h: innerHeight }
}
function redimensionar() {
  const w = innerWidth, h = innerHeight, a = areaUtil()
  gl.setSize(w, h); rot.setSize(w, h)
  camera.aspect = w / h
  // mantém o ângulo de visão da área útil
  camera.fov = celular() ? THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(21)) * h / a.h)) : 42
  camera.setViewOffset(w, h, (w - a.w) / 2, (h - a.h) / 2, w, h)
  camera.updateProjectionMatrix()
  // ao abrir ou fechar o painel, mantém o mesmo enquadramento
  const k = afastar()
  camera.position.sub(orbita.target).multiplyScalar(k / fator).add(orbita.target)
  if (voo) { voo.p0.copy(camera.position); voo.p1.sub(voo.t1).multiplyScalar(k / fator).add(voo.t1) }
  fator = k
}
addEventListener('resize', redimensionar)

// ---------- qualidade automática
let quadros = 0, inicio = 0, nivel = 0
const NIVEIS = [
  () => { proporcao = Math.min(proporcao, 1.25); gl.setPixelRatio(proporcao) },
  () => grama.qualidade(0.55),
  () => { proporcao = 1; gl.setPixelRatio(1); const s = ambiente.sol.shadow; s.mapSize.set(2048, 2048); s.map?.dispose(); s.map = null },
  () => { grama.qualidade(0.28); proporcao = 0.8; gl.setPixelRatio(proporcao) },
]
function medir(agora) {
  if (document.hidden || !inicio) { inicio = agora; quadros = 0; return }
  if (++quadros < 50) return
  const ms = (agora - inicio) / quadros
  if (ms > 26 && nivel < NIVEIS.length) { NIVEIS[nivel++](); document.documentElement.dataset.qualidade = nivel }
  inicio = agora; quadros = 0
}

// ---------- laço
reconstruir()
redimensionar()
ui.desenhar(S)
vista('portal', true)
const relogio = new THREE.Timer()
let vento = S.vento, quente = 0
gl.setAnimationLoop(agora => {
  relogio.update(agora)
  const dt = Math.min(relogio.getDelta(), 0.05), t = calmo ? 2 : relogio.getElapsed()
  vento += (S.vento - vento) * Math.min(1, dt * 2)
  if (voo) {
    voo.t = Math.min(1, voo.t + dt / 1.1)
    const k = 1 - (1 - voo.t) ** 4
    camera.position.lerpVectors(voo.p0, voo.p1, k); orbita.target.lerpVectors(voo.t0, voo.t1, k)
    if (voo.t === 1) voo = null
  }
  andar(dt)
  orbita.update()
  if (!S.cova && camera.position.y < 0.12) camera.position.y = 0.12
  passarPonteiro()
  ambiente.atualizar(t)
  if (S.ver.bandeiras) b3d.atualizar(t, vento)
  grama.atualizar(t, vento, camera, dedo)
  gl.render(cena, camera); rot.render(cena, camera)
  if (++quente === 3) ui.pronto()
  if (quente > 60) medir(agora)
})

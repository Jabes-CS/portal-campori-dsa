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
import { TEMPO, criarClima } from './clima.js'
import { criarMoveis } from './moveis3d.js'
import { BARRACA } from './modelo.js'
import { BASES, LIXEIRA, SAPATEIRA, SAPATEIRAS, SOMBRITE, TENDA } from './moveis.js'
import { cotasMoveis, cotasPortal, cotasTerreno, metros } from './cotas.js'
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
// em tela comum, desenha um pouco maior e reduz; nunca cai muito abaixo da resolução da tela
const piso = Math.min(devicePixelRatio, 1.5)
let proporcao = Math.min(Math.max(devicePixelRatio, 1.25), 2)
// a cena quase não muda: as sombras só são refeitas quando algo se move
gl.shadowMap.autoUpdate = false
const sombras = () => { gl.shadowMap.needsUpdate = true }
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
if (celular()) grama.qualidade(0.45)
const barracas = criarBarracas(cena, vagas)
const cerca = criarCerca(cena, 3.6)
const moveis = criarMoveis(cena)
const clima = criarClima({ gl, cena, ambiente, moveis, sombras })
const gMoveis = cotasMoveis(cena)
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
  ver: { cotas: true, bandeiras: true, barracas: true, pessoa: true, sombrite: true }, limpo: false, clima: { noite: false, chuva: false }, item: null, tendaAberta: false, vista: 'portal', vento: 0.6, cova: false,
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
  if (!S.selecionada?.movel) S.selecionada = lista.find(q => q.id === id) || null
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
  moveis.pintar((q, m) => S.selecionada?.id === q.id ? [0xff5a1a, 0.6] : S.tipo === q.grupo ? [0xff5a1a, 0.5] : emCima === m ? [0xffffff, 0.14] : null)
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
  // móveis têm origem própria; o portal fica na origem deste grupo
  if (q.movel) { const [bx, bz] = q.base || BASES[q.movel]; gAlvo.position.set(bx, 0, bz - ORIGEM.z) }
  else gAlvo.position.set(0, 0, 0)
  if (q.centro) return etiqueta(q.etiqueta, q.centro)
  const meio = q.a.map((v, i) => (v + q.b[i]) / 2)
  if (!q.enterrado) return etiqueta(metros(q.comprimento), [meio[0], meio[1] + (q.movel ? 0.05 : 0.14), meio[2]])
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
  for (const g of moveis.sombrite) g.visible = S.ver.sombrite
  TEMPO[0] = S.ver.sombrite ? 1 : 0; clima.refletores()
  sombras()
  pessoa.visible = S.ver.pessoa && !S.cova
  cotasPortal(gCotas, S.portal, S.cova)
  const verEtiqueta = (g, v) => { g.visible = v; g.traverse(o => { if (o.isCSS2DObject) o.visible = v }) }
  verEtiqueta(gCotas, S.ver.cotas && !S.limpo && !longe && !DENTRO.has(S.vista))
  for (const k in gMoveis) verEtiqueta(gMoveis[k], S.ver.cotas && !S.limpo && S.vista === k)
  verEtiqueta(gTerreno, S.ver.cotas && !S.limpo && longe)
  cerca.visible = !S.cova
  ambiente.recortar(S.cova, S.params.enterro); grama.recortar(S.cova)
  orbita.maxPolarAngle = andando ? Math.PI * 0.8 : S.cova ? Math.PI * 0.62 : Math.PI / 2 - 0.015
  pintar(); marcarAlvo()
}

// ---------- vistas
const noCampo = ([x, y, z]) => [x, y, z - ORIGEM.z]
const VISTAS = {
  portal: [[-4.3, 2.3, 7.2], [0, 1.35, 0]],
  frente: [[0, 1.65, 8.6], [0, 1.45, 0]],
  lateral: [[-8.4, 3.7, 1.1], [0, 1.3, 0]],
  entrada: [[0.9, 1.6, 4.4], [0, 1.7, -3]],
  solo: [[-2.6, 1.15, 8.0], [0, 0.85, 0]],
  terreno: [[-17, 15, 18], [0, 0, -7]],
  topo: [[0, 34, -6.1], [0, 0, -6.2]],
  andar: [[0, 1.6, 3.4], [0, 1.52, 2.6]],
  tenda: [[TENDA.x, 1.6, TENDA.z + 3.95], [TENDA.x, 1.15, TENDA.z - 0.45]].map(noCampo),
  aberta: [[TENDA.x, 1.5, TENDA.z + 1.9], [TENDA.x, 0.95, TENDA.z - 0.65]].map(noCampo),
  sapateira: [[SAPATEIRA.x - 1.55, 1.8, SAPATEIRA.z + 2.9], [SAPATEIRA.x - 0.05, 0.82, SAPATEIRA.z]].map(noCampo),
  lixeira: [[LIXEIRA.x + 0.75, 1.35, LIXEIRA.z + 1.5], [LIXEIRA.x, 0.36, LIXEIRA.z]].map(noCampo),
}
const DENTRO = new Set(['andar', 'tenda', 'sapateira', 'lixeira']), CARTAO = { tenda: 1, sapateira: 1, lixeira: 1 }
let voo = null, fator = 1, andando = false
const afastar = () => { const a = areaUtil(); return Math.max(1, 1.5 * a.h / a.w) }
function vista(nome, direto) {
  pararDeAndar()
  if (S.item && S.item !== nome) mostrarItem(null)
  // a peça de um móvel só faz sentido na vista dele
  if (S.selecionada?.movel && S.selecionada.movel !== nome) { S.selecionada = null; ui.desenhar(S) }
  S.vista = nome
  const cova = nome === 'solo'
  if (cova !== S.cova) S.cova = cova
  ui.vistaAtiva(nome); aplicar()
  const [p, t] = VISTAS[nome === 'tenda' && S.tendaAberta ? 'aberta' : nome], alvo = new THREE.Vector3(...t), pos = new THREE.Vector3(...p)
  // em tela estreita, afasta até caber a mesma largura
  if (nome !== 'andar') pos.sub(alvo).multiplyScalar(DENTRO.has(nome) ? Math.min(nome === 'tenda' ? 1.8 : 1.3, afastar()) : afastar()).add(alvo)
  alvo.add(ORIGEM); pos.add(ORIGEM)
  if (direto || calmo) { camera.position.copy(pos); orbita.target.copy(alvo); voo = null } else voo = { t: 0, p0: camera.position.clone(), t0: orbita.target.clone(), p1: pos, t1: alvo }
  if (nome in CARTAO) mostrarItem(nome)
}

// ---------- ações do painel
let pendente = false
const ui = criarUI({
  redimensionar: () => redimensionar(),
  selecionar,
  tipo(t) {
    S.tipo = t; S.selecionada = null
    const movel = t?.includes('|') && t.split('|')[0]
    if (movel && S.vista !== movel) vista(movel); else aplicar()
    ui.desenhar(S)
  },
  clima(k) {
    if (k === 'chuva') S.clima.chuva = !S.clima.chuva; else S.clima.noite = k === 'noite'
    ui.clima(S.clima); clima.mudar(S.clima.noite, S.clima.chuva, calmo)
  },
  parametros(p) {
    Object.assign(S.params, p)
    if (pendente) return
    pendente = true
    requestAnimationFrame(() => { pendente = false; reconstruir() })
  },
  barracas(n) { S.nBarracas = n; barracas.quantidade(n); sombras(); grama.pintar(S.ver.barracas ? vagas.slice(0, n) : [], S.portal) },
  vista,
  ver(k, v) { S.ver[k] = v; if (k === 'barracas') grama.pintar(v ? vagas.slice(0, S.nBarracas) : [], S.portal); aplicar() },
  vento(v) { S.vento = v },
  seta(k, v) { v ? teclas.add(k) : teclas.delete(k) },
  limpo(v) { S.limpo = v; aplicar() },
  item: v => mostrarItem(v),
  tenda(v) {
    S.tendaAberta = v; moveis.tenda.abrir(v)
    vista('tenda')
  },
})
function mostrarItem(v) { S.item = v; ui.cartao(v, S.tendaAberta) }
function selecionar(q) {
  if (q && S.item) mostrarItem(null)
  S.selecionada = q; S.tipo = null
  aplicar()
  if (q && !S.limpo) { ui.expandir(); ui.abrir(q.movel ? 'moveis' : 'pecas') } else { ui.desenhar(S, true); if (S.limpo) ui.cartao(q) }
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
  const alvos = [...p3d.malhas.values(), ...moveis.malhas, ...moveis.caixas]
  if (S.ver.bandeiras) alvos.push(...b3d.lista.map(x => x.m))
  if (S.ver.sombrite) alvos.push(...moveis.alto)
  if (S.ver.barracas) alvos.push(barracas.caixa)
  // a caixa de um móvel só vale se o clique não pegar nenhuma peça dele
  let caixa
  for (const { object: m, instanceId } of raio.intersectObjects(alvos, false)) {
    const u = m.userData
    if (m === barracas.caixa) break
    if (u.item === 'tenda') return caixa || { m, item: 'tenda' }
    if (u.item) { caixa ||= { m, item: u.item }; continue }
    if (u.lista) return { m, q: u.lista[instanceId] }
    return u.bandeira ? { m, q: { ...u.bandeira, bandeira: true } } : { m, q: u.peca }
  }
  return caixa && (porPerto(caixa.item) || caixa)
}
// dedo grosso, bambu fino: aceita a peça que passar a até 4 cm do toque
const segA = new THREE.Vector3(), segB = new THREE.Vector3()
function porPerto(movel) {
  let melhor = 0.04 ** 2, achou
  for (const m of moveis.malhas) {
    const q = m.userData.peca
    if (q?.movel !== movel || !q.a) continue
    const [bx, bz] = q.base || BASES[movel]
    const d = raio.ray.distanceSqToSegment(segA.set(q.a[0] + bx, q.a[1], q.a[2] + bz), segB.set(q.b[0] + bx, q.b[1], q.b[2] + bz))
    if (d < melhor) { melhor = d; achou = { m, q } }
  }
  return achou
}
let ultimo = null
gl.domElement.addEventListener('pointermove', e => { ultimo = e; moveu = true })
gl.domElement.addEventListener('pointerleave', () => { dedo = null; ultimo = null; if (emCima) { emCima = null; pintar() } })
gl.domElement.addEventListener('pointerdown', e => { baixou = [e.clientX, e.clientY]; voo = null })
gl.domElement.addEventListener('wheel', e => { voo = null; if (andando) deslocar(0, e.deltaY < 0 ? 0.3 : -0.3) }, { passive: true })
gl.domElement.addEventListener('pointerup', e => {
  if (!baixou || Math.hypot(e.clientX - baixou[0], e.clientY - baixou[1]) > 6) { baixou = null; return }
  baixou = null
  mirar(e)
  const a = acertar()
  if (a?.item) { if (S.selecionada || S.tipo) selecionar(null); mostrarItem(a.item) } else if (a) selecionar(a.q)
  else { if (S.item) mostrarItem(null); if (S.selecionada || S.tipo) selecionar(null) }
})
function passarPonteiro() {
  if (!moveu || !ultimo) return
  moveu = false
  mirar(ultimo)
  const p = raio.ray.intersectPlane(chao0, toque)
  dedo = p && camera.position.distanceTo(p) < 18 ? p : null
  if (baixou || ultimo.pointerType === 'touch') return
  const a = acertar(), novo = a?.m.userData.peca ? a.m : null
  el.classList.toggle('apontando', !!a)
  if (novo !== emCima) { emCima = novo; pintar() }
}

// ---------- teclado: WASD ou setas para andar
const teclas = new Set()
addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey || e.target.closest?.('input[type=range]')) return
  if (e.key === 'Escape') { selecionar(null); mostrarItem(null) }
  if (e.key.startsWith('Arrow')) e.preventDefault()
  teclas.add(e.key.toLowerCase())
})
addEventListener('keyup', e => teclas.delete(e.key.toLowerCase()))
addEventListener('blur', () => teclas.clear())
const fr = new THREE.Vector3(), la = new THREE.Vector3()
function andar(dt) {
  const t = (...k) => k.some(x => teclas.has(x)), f = t('w', 'arrowup') - t('s', 'arrowdown'), l = t('d', 'arrowright') - t('a', 'arrowleft')
  if (!f && !l) return
  voo = null
  // visto do alto, as setas deslocam a câmera; perto do chão, a pessoa anda
  const alto = camera.position.y > 4
  if (!alto) comecarAAndar(dt)
  const n = Math.hypot(f, l), v = dt * (alto ? camera.position.y * 0.5 : 2.4) / n
  deslocar(l * v, f * v)
}
function comecarAAndar(dt) {
  if (!andando) {
    andando = true
    if (S.cova) S.cova = false
    if (S.vista !== 'andar') { S.vista = 'andar'; ui.vistaAtiva('andar') }
    Object.assign(orbita, { minDistance: 0.2, enableZoom: false, enablePan: false })
    aplicar()
  }
  // a câmera gira quase no próprio lugar, como quem olha em volta
  camera.getWorldDirection(fr)
  camera.position.y += (1.6 - camera.position.y) * Math.min(1, dt * 5)
  orbita.target.copy(camera.position).addScaledVector(fr, 0.3)
}
function pararDeAndar() {
  if (!andando) return
  andando = false
  Object.assign(orbita, { minDistance: 0.6, enableZoom: true, enablePan: true })
}
// Obstáculos em planta: [x, z, meia largura, meio fundo]
const LADO = TENDA.lado / 2
function obstaculos() {
  const o = [...SAPATEIRAS.map(([x, z]) => [x, z, 1.15, 0.48]), [LIXEIRA.x, LIXEIRA.z, 0.5, 0.25]]
  if (S.ver.barracas) for (const b of vagas.slice(0, S.nBarracas)) o.push([b.x, b.z, BARRACA.largura / 2 - 0.16, BARRACA.fundo / 2 - 0.16])
  if (S.ver.sombrite) for (const x of [-1, 1]) for (const z of [SOMBRITE.z0, SOMBRITE.z1]) o.push([x * SOMBRITE.x, z, 0.1, 0.1])
  for (const q of S.portal.pecas) if (q.tipo === 'pontalete') o.push([q.a[0], q.a[2] + ORIGEM.z, q.d / 2, q.d / 2])
  if (S.tendaAberta) o.push([TENDA.x, TENDA.z - LADO, LADO, 0.05], [TENDA.x - LADO, TENDA.z, 0.05, LADO], [TENDA.x + LADO, TENDA.z, 0.05, LADO], [TENDA.x, TENDA.z + TENDA.mesa.z, TENDA.mesa.largura / 2, TENDA.mesa.fundo / 2])
  else o.push([TENDA.x, TENDA.z, LADO, LADO])
  return o
}
const CORPO = 0.14
function deslocar(l, f) {
  camera.getWorldDirection(fr).setY(0).normalize()
  la.crossVectors(fr, camera.up)
  fr.multiplyScalar(f).addScaledVector(la, l)
  const p = camera.position, o = andando ? obstaculos() : []
  const dentro = (x, z) => o.some(q => Math.abs(x - q[0]) < q[2] + CORPO && Math.abs(z - q[1]) < q[3] + CORPO)
  // quem já estiver dentro de um obstáculo pode sair; bateu de lado, desliza
  if (!dentro(p.x, p.z)) {
    if (dentro(p.x + fr.x, p.z)) fr.x = 0
    if (dentro(p.x + fr.x, p.z + fr.z)) fr.z = 0
  }
  const lim = (v, d, m) => THREE.MathUtils.clamp(v + d, -m, m) - v
  fr.set(lim(p.x, fr.x, 40), 0, lim(p.z, fr.z, 40))
  p.add(fr); orbita.target.add(fr)
}

// ---------- tamanho: centraliza a cena na área que o painel não cobre
function areaUtil() {
  const p = document.getElementById('painel').getBoundingClientRect()
  if (S.limpo) return { w: innerWidth, h: innerHeight }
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
  if (andando || DENTRO.has(S.vista)) { fator = k; return }
  camera.position.sub(orbita.target).multiplyScalar(k / fator).add(orbita.target)
  if (voo) { voo.p0.copy(camera.position); voo.p1.sub(voo.t1).multiplyScalar(k / fator).add(voo.t1) }
  fator = k
}
addEventListener('resize', redimensionar)

// ---------- qualidade automática
let quadros = 0, inicio = 0, nivel = 0
// Placa lenta perde fios de grama e detalhe de sombra antes de perder nitidez.
const NIVEIS = [
  () => grama.qualidade(0.65),
  () => { proporcao = Math.max(piso, Math.min(proporcao, 1.5)); gl.setPixelRatio(proporcao) },
  () => { grama.qualidade(0.4); const s = ambiente.sol.shadow; s.mapSize.set(2048, 2048); s.map?.dispose(); s.map = null; sombras() },
  () => { proporcao = Math.max(1, piso * 0.85); gl.setPixelRatio(proporcao) },
]
let lentos = 0
function medir(agora) {
  if (document.hidden || !inicio) { inicio = agora; quadros = 0; return }
  if (++quadros < 40) return
  const ms = (agora - inicio) / quadros
  // só age se continuar lento, para não reagir a um engasgo
  lentos = ms > 30 ? lentos + 1 : 0
  if (lentos >= 2 && nivel < NIVEIS.length) { NIVEIS[nivel++](); lentos = 0; document.documentElement.dataset.qualidade = nivel }
  inicio = agora; quadros = 0
}

// ---------- laço
reconstruir()
redimensionar()
ui.desenhar(S)
if (celular()) ui.iniciarRecolhido()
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
  if (moveis.tenda.mexendo) { moveis.tenda.atualizar(dt, calmo); sombras() }
  clima.atualizar(dt, t)
  orbita.update()
  if (!S.cova && camera.position.y < 0.12) camera.position.y = 0.12
  passarPonteiro()
  ambiente.atualizar(t)
  if (S.ver.bandeiras) b3d.atualizar(t, vento)
  grama.atualizar(t, vento, camera, dedo)
  gl.render(cena, camera); rot.render(cena, camera)
  if (++quente === 3) ui.pronto()
  if (quente === 30) sombras() // já com as bandeiras abertas pelo vento
  if (quente > 60) medir(agora)
})

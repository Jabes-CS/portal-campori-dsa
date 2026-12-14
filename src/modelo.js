// Modelo paramétrico do portal: função pura, sem Three.js.
// Unidades: metros. x = largura (direita de quem olha), y = altura (0 = chão), z = profundidade (+ = frente).

export const TERRENO = { frente: 29, lateral: 17.5 }
export const ALTURA_MAX = 3

export const PADRAO = {
  vao: 3.0,          // eixo a eixo dos pontaletes internos
  torre: 1.2,        // eixo a eixo dentro de cada torre
  fundo: 1.2,        // eixo a eixo frente/fundo
  passagem: 2.05,    // chão até embaixo da longarina central
  altura: 2.95,      // topo dos pontaletes acima do chão
  enterro: 1.0,      // parte do pontalete dentro da terra
  dPontalete: 0.14,
  reforco: true,     // travamentos em X (não existem na maquete)
}
// Mesmas proporções da foto: deck mais baixo, gente precisa abaixar para passar.
export const MAQUETE = { ...PADRAO, passagem: 1.5, reforco: false }

export const D = { longarina: 0.12, piso: 0.08, guarda: 0.07, pe: 0.07, degrau: 0.05, reforco: 0.08 }
export const CONTAGEM = { pisoTorre: 8, pisoCentro: 22, degraus: 6, redeH: 10, redeV: 4 }

export const TIPOS = {
  pontalete: { nome: 'Pontalete', cor: '#e8b04a', funcao: 'Coluna principal. Fica fincada no chão e sustenta todo o portal.' },
  longarina: { nome: 'Longarina', cor: '#e2703a', funcao: 'Viga horizontal que recebe o peso dos roliços do piso.' },
  piso: { nome: 'Roliço do piso', cor: '#8fc1e3', funcao: 'Forma o piso decorativo, amarrado nas duas longarinas.' },
  guarda: { nome: 'Guarda-corpo', cor: '#b7d968', funcao: 'Travessa superior. A do centro também segura a bandeira do Brasil.' },
  pe: { nome: 'Travessa de pé', cor: '#c79bf2', funcao: 'Liga o pontalete da frente ao de trás, rente ao chão.' },
  degrau: { nome: 'Degrau da escada', cor: '#f29ac0', funcao: 'Degrau da escada de corda na lateral externa da torre.' },
  reforco: { nome: 'Travamento em X', cor: '#ff5d5d', funcao: 'Reforço sugerido pelo cálculo. Não existe na maquete: impede a torre de entortar com o vento.' },
}

const sub = (a, b) => a.map((v, i) => v - b[i])
const len = v => Math.hypot(...v)
const unit = v => v.map(c => c / len(v))

export function criarPortal(params = {}) {
  const p = { ...PADRAO, ...params }
  const r = p.dPontalete / 2
  const pecas = [], amarras = [], cordas = []
  const n = {}
  const add = (tipo, a, b, d, extra = {}) => {
    n[tipo] = (n[tipo] || 0) + 1
    const peca = { id: `${tipo}-${n[tipo]}`, numero: n[tipo], tipo, a, b, d, comprimento: len(sub(b, a)), enterrado: 0, ...extra }
    pecas.push(peca); return peca
  }
  // A = peça de trás, B = peça da frente, normal = de A para B
  const amarrar = (A, B, ponto, normal, voltas = 3) =>
    amarras.push({ ponto, a: unit(sub(A.b, A.a)), b: unit(sub(B.b, B.a)), normal, rA: A.d / 2, rB: B.d / 2, voltas, pecas: [A.id, B.id] })

  const xi = p.vao / 2, xe = xi + p.torre, zf = p.fundo / 2
  const y1 = p.passagem + D.longarina / 2                       // longarina central
  const y2 = y1 + D.longarina + D.piso                          // longarina das torres
  const pisoCentro = y1 + D.longarina / 2 + D.piso
  const pisoTorre = y2 + D.longarina / 2 + D.piso
  const yg = pisoTorre + (p.altura - pisoTorre) * 0.6           // guarda-corpo da torre
  const ygc = yg - D.guarda - 0.03                              // guarda-corpo central
  const zl = zf + r + D.longarina / 2, zg = zf + r + D.guarda / 2
  const meioPiso = zl + D.longarina / 2 + 0.05
  const lado = s => (s < 0 ? 'esquerda' : 'direita')
  const prof = s => (s > 0 ? 'frente' : 'fundo')

  // --- pontaletes
  const post = {}
  for (const s of [-1, 1]) for (const [k, x] of [['ext', xe], ['int', xi]]) for (const z of [1, -1])
    post[`${s}${k}${z}`] = add('pontalete', [s * x, -p.enterro, z * zf], [s * x, p.altura, z * zf], p.dPontalete,
      { enterrado: p.enterro, local: `Torre ${lado(s)}, ${k === 'ext' ? 'externo' : 'interno'}, ${prof(z)}` })

  // --- longarinas + guarda-corpos
  const long = {}
  for (const z of [1, -1]) {
    const c = add('longarina', [-xi - 0.25, y1, z * zl], [xi + 0.25, y1, z * zl], D.longarina, { local: `Vão central, ${prof(z)}` })
    const g = add('guarda', [-xi - 0.2, ygc, z * zg], [xi + 0.2, ygc, z * zg], D.guarda, { local: `Vão central, ${prof(z)}` })
    long[`c${z}`] = c
    for (const s of [-1, 1]) {
      amarrar(post[`${s}int${z}`], c, [s * xi, y1, z * zf], [0, 0, z])
      amarrar(post[`${s}int${z}`], g, [s * xi, ygc, z * zf], [0, 0, z])
      const e = r + D.piso + 0.07
      const m = [s * (xi - e), s * (xe + e)].sort((a, b) => a - b)
      const t = add('longarina', [m[0], y2, z * zl], [m[1], y2, z * zl], D.longarina, { local: `Torre ${lado(s)}, ${prof(z)}` })
      const gm = [s * (xi - 0.2), s * (xe + 0.2)].sort((a, b) => a - b)
      const tg = add('guarda', [gm[0], yg, z * zg], [gm[1], yg, z * zg], D.guarda, { local: `Torre ${lado(s)}, ${prof(z)}` })
      long[`${s}${z}`] = t
      for (const k of ['int', 'ext']) {
        const x = s * (k === 'int' ? xi : xe)
        amarrar(post[`${s}${k}${z}`], t, [x, y2, z * zf], [0, 0, z])
        amarrar(post[`${s}${k}${z}`], tg, [x, yg, z * zf], [0, 0, z])
      }
    }
  }

  // --- piso
  const rolico = (x, yl, chave, local) => {
    const y = yl + D.longarina / 2 + D.piso / 2
    const q = add('piso', [x, y, -meioPiso], [x, y, meioPiso], D.piso, { local })
    for (const z of [1, -1]) amarrar(long[`${chave}${z}`], q, [x, yl, z * zl], [0, 1, 0], 2)
  }
  const livreC = p.vao - p.dPontalete, livreT = p.torre - p.dPontalete
  for (let i = 0; i < CONTAGEM.pisoCentro; i++)
    rolico(-livreC / 2 + livreC * (i + 0.5) / CONTAGEM.pisoCentro, y1, 'c', `Vão central, posição ${i + 1} de ${CONTAGEM.pisoCentro}`)
  for (const s of [-1, 1]) {
    const c = s * (xi + p.torre / 2), tot = CONTAGEM.pisoTorre + 2
    const fora = p.torre / 2 + r + D.piso / 2 + 0.01
    const xs = [-fora, ...Array.from({ length: CONTAGEM.pisoTorre }, (_, i) => -livreT / 2 + livreT * (i + 0.5) / CONTAGEM.pisoTorre), fora]
    xs.forEach((x, i) => rolico(c + x, y2, s, `Torre ${lado(s)}, posição ${i + 1} de ${tot}`))
  }

  // --- travessas de pé, escadas, redes, reforços
  const yp = 0.14
  for (const s of [-1, 1]) {
    for (const [k, x, o] of [['int', xi, -1], ['ext', xe, 1]]) {
      const tx = s * (x + o * (r + D.pe / 2))
      const t = add('pe', [tx, yp, -zf - 0.17], [tx, yp, zf + 0.17], D.pe, { local: `Torre ${lado(s)}, lado ${k === 'int' ? 'da passagem' : 'externo'}` })
      for (const z of [1, -1]) amarrar(post[`${s}${k}${z}`], t, [s * x, yp, z * zf], [s * o, 0, 0])
    }
    const ex = s * (xe + r + 0.135), topo = y2 - 0.12, base = 0.34
    const ys = Array.from({ length: CONTAGEM.degraus }, (_, i) => topo - (topo - base) * i / (CONTAGEM.degraus - 1))
    ys.forEach((y, i) => add('degrau', [ex, y, -zf - 0.2], [ex, y, zf + 0.2], D.degrau, { local: `Torre ${lado(s)}, degrau ${CONTAGEM.degraus - i} de baixo para cima` }))
    cordas.push({ tipo: 'escada', x: ex, xTopo: s * (xe + r + D.piso / 2 + 0.01), yTopo: y2 + D.longarina / 2 + D.piso / 2, ys, zs: [-zf - 0.11, zf + 0.11] })
    cordas.push({ tipo: 'rede', x0: s * xi, x1: s * xe, z: zf, r, y0: 0.3, y1: y1 - 0.14, nh: CONTAGEM.redeH, nv: CONTAGEM.redeV })

    if (p.reforco) {
      const rb = r + D.reforco / 2, yb = 0.38, yt = y1 - 0.2
      const diag = (P0, P1, desloc, pBaixo, pTopo, local) => {
        const u = unit(sub(P1, P0)).map(v => v * 0.1)
        const a = P0.map((v, i) => v + desloc[i] * rb - u[i]), b = P1.map((v, i) => v + desloc[i] * rb + u[i])
        const q = add('reforco', a, b, D.reforco, { local })
        amarrar(pBaixo, q, P0, desloc); amarrar(pTopo, q, P1, desloc)
      }
      const X = k => s * (k === 'int' ? xi : xe)
      diag([X('int'), yb, -zf], [X('int'), yt, zf], [s, 0, 0], post[`${s}int-1`], post[`${s}int1`], `Torre ${lado(s)}, lateral da passagem`)
      diag([X('int'), yb, zf], [X('int'), yt, -zf], [-s, 0, 0], post[`${s}int1`], post[`${s}int-1`], `Torre ${lado(s)}, lateral da passagem`)
      diag([X('ext'), yb, -zf], [X('int'), yt, -zf], [0, 0, 1], post[`${s}ext-1`], post[`${s}int-1`], `Torre ${lado(s)}, fundo`)
      diag([X('int'), yb, -zf], [X('ext'), yt, -zf], [0, 0, -1], post[`${s}int-1`], post[`${s}ext-1`], `Torre ${lado(s)}, fundo`)
    }
  }

  // --- bandeiras, na ordem de quem olha de frente
  const zb = zf + r + D.guarda + 0.04
  const hBr = Math.min(0.9, ygc - p.passagem), h = Math.min(hBr * 0.86, p.altura - pisoTorre - 0.04) // acima do piso, para voar livre
  const bandeira = (id, nome, x) => ({ id, nome, x, y: p.altura - 0.02, z: zb, altura: h, largura: h / 0.7, modo: 'mastro' })
  const bandeiras = [
    bandeira('duque-de-caxias', 'Clube Duque de Caxias', -xe),
    bandeira('sao-paulo', 'Estado de São Paulo', -xi),
    { id: 'brasil', nome: 'Brasil', x: -hBr / 1.4, y: ygc - D.guarda / 2, z: zb, altura: hBr, largura: hBr / 0.7, modo: 'travessa' },
    bandeira('desbravadores', 'Desbravadores', xi),
    bandeira('atalaias-do-reino', 'Clube Atalaias do Reino', xe),
  ]

  const largura = 2 * (xe + r + D.piso + 0.07)
  return {
    p, pecas, amarras, cordas, bandeiras,
    medidas: { largura, altura: p.altura, profundidade: 2 * meioPiso, entreTorres: p.vao - p.dPontalete - 2 * D.pe, xi, xe, zf, y1, y2, pisoCentro, pisoTorre, yg, ygc, meioPiso },
  }
}

// Lista de compras: agrupa peças iguais.
export function materiais(portal) {
  const g = new Map()
  for (const q of portal.pecas) {
    const k = `${q.tipo}|${q.comprimento.toFixed(2)}|${q.d}`
    if (!g.has(k)) g.set(k, { tipo: q.tipo, nome: TIPOS[q.tipo].nome, d: q.d, comprimento: q.comprimento, qtd: 0 })
    g.get(k).qtd++
  }
  const azul = portal.amarras.reduce((s, m) => s + (m.voltas + 2) * Math.PI * 2 * (m.rA + m.rB) + 0.6, 0)
  const laranja = portal.cordas.reduce((s, c) => c.tipo === 'rede'
    ? s + c.nh * (Math.abs(c.x1 - c.x0) + 8 * Math.PI * c.r) + c.nv * (c.y1 - c.y0 + 1)
    : s + 2 * (c.yTopo - c.ys.at(-1) + c.ys.length * 0.5), 0)
  return { madeiras: [...g.values()], cordaAzul: Math.ceil(azul * 1.1 / 10) * 10, cordaLaranja: Math.ceil(laranja * 1.1 / 10) * 10 }
}

// 28 barracas só nas laterais, em 5 fileiras de 3 de cada lado: 15 à esquerda e 13 à
// direita, preenchidas da frente (portal) para o fundo. O corredor do meio fica livre para
// a formatura, e a sobra no fundo da direita recebe as sapateiras.
export const BARRACA = { largura: 3, fundo: 3, altura: 1.7, pessoas: 6 }
export const CORREDOR = 0.85
export const LADOS = { esquerda: 15, direita: 13 }
export function layoutBarracas() {
  const { largura: L, fundo: F } = BARRACA, borda = 0.25, entre = 0.2, costas = 0.15
  const coluna = c => TERRENO.frente / 2 - borda - L / 2 - c * (L + entre) // c = 0 encosta na cerca
  // fileiras do fundo para a frente; as portas se abrem para os corredores entre elas
  const fileiras = []
  let z = -TERRENO.lateral / 2 + 0.1 + F / 2
  for (const [porta, passo] of [[1, CORREDOR], [-1, costas], [1, CORREDOR], [-1, costas], [1, 0]]) { fileiras.push({ z, porta }); z += F + passo }
  fileiras.reverse()
  const out = []
  for (const [s, n] of [[-1, LADOS.esquerda], [1, LADOS.direita]]) {
    let k = 0
    for (const f of fileiras) for (let c = 2; c >= 0; c--) if (k++ < n) out.push({ x: s * coluna(c), z: f.z, porta: f.porta, lado: s })
    // a fileira incompleta do fundo fica encostada na cerca lateral
    const ult = out.filter(b => b.lado === s && b.z === fileiras.at(-1).z)
    if (ult.length && ult.length < 3) ult.forEach((b, i) => { b.x = s * coluna(i) })
  }
  return out
}

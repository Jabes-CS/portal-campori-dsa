// Tenda, lixeira, sapateira e sombrite: medidas e peças, sem Three.js.
// Cada móvel usa coordenadas próprias (origem no chão, no centro do móvel).
import { TERRENO } from './modelo.js'

// Tudo no fundo: o meio do terreno fica livre para a formatura.
export const TENDA = { x: 0, z: -7.0, lado: 3, parede: 2.1, cume: 2.75, mesa: { largura: 2, fundo: 0.7, altura: 0.75, z: -0.65 } }
export const LIXEIRA = { x: 3.2, z: -7.9, enterro: 0.2 }
export const SAPATEIRA = {
  x: 6.1, z: -7.0, andares: 3, largura: 2.2, meioX: 1.03, meioZ: 0.36, altura: 2.0, enterro: 0.5,
  dPontalete: 0.07, dX: 0.04, dBarra: 0.03, angulo: 25 * Math.PI / 180, primeiro: 0.36, passo: 0.42,
  numeros: [43, 38, 36, 35, 42, 39, 40, 37],
}
// Duas sapateiras iguais, lado a lado no fundo da direita, onde sobra espaço sem barraca.
export const SAPATEIRAS = [[SAPATEIRA.x, SAPATEIRA.z], [9.35, SAPATEIRA.z]]
export const SOMBRITE = { x: TERRENO.frente / 2 - 0.08, z0: -TERRENO.lateral / 2 + 0.09, z1: 6.45, altura: 4.8, enterro: 1.2, d: 0.14, flechaX: 1.0, flechaZ: 0.5 }

const dist = (a, b) => Math.hypot(...a.map((v, i) => v - b[i]))
const peca = (nome, a, b, d, mat = 'bambu') => ({ nome, a, b, d, mat, comprimento: dist(a, b) })

// 6 bambus de 80 cm, 2 de 90 cm e 3 de 40 cm, como pedido.
export function criarLixeira() {
  const d = 0.04, topo = 0.8 - LIXEIRA.enterro, z = 0.14, pecas = [], cestos = []
  for (const x of [-0.4, 0, 0.4]) {
    for (const s of [-1, 1]) pecas.push(peca('Pé', [x, -LIXEIRA.enterro, s * z], [x, topo, s * z], d))
    const xt = x + (x > 0 ? -1 : 1) * d
    pecas.push(peca('Travessa', [xt, topo - 0.03, -0.2], [xt, topo - 0.03, 0.2], d))
  }
  for (const s of [-1, 1]) pecas.push(peca('Barra comprida', [-0.45, topo - 0.07, s * (z + d)], [0.45, topo - 0.07, s * (z + d)], d))
  for (const x of [-0.2, 0.2]) cestos.push({ x, largura: 0.34, fundo: 0.27, topo: topo - 0.02, altura: 0.5 })
  return { pecas, cestos }
}

// BR: comprimento da sola em metros, aproximado.
export const sola = n => (n + 2) / 150

export function criarSapateira() {
  const S = SAPATEIRA, c = Math.cos(S.angulo), s = Math.sin(S.angulo), pecas = [], nos = [], sapatos = [], folga = 0.06
  // ponto sobre a rampa: lado (1 = frente, -1 = trás), distância do centro e altura acima da rampa
  const rampa = (lado, yc, ao, n) => [yc - ao * s + n * c, lado * (ao * c + n * s)]
  for (const sx of [-1, 1]) for (const sz of [-1, 1])
    pecas.push(peca('Pontalete fino', [sx * S.meioX, -S.enterro, sz * S.meioZ], [sx * S.meioX, S.altura, sz * S.meioZ], S.dPontalete, 'madeira'))
  const nX = S.dX / 2 + S.dBarra / 2, dentro = S.meioX - S.dPontalete / 2 - S.dX * 1.5
  for (let i = 0; i < S.andares; i++) {
    const yc = S.primeiro + i * S.passo, e = S.meioZ + folga, dy = e * Math.tan(S.angulo)
    for (const sx of [-1, 1]) {
      for (const lado of [-1, 1]) {
        const x = sx * (dentro + (lado > 0 ? S.dX : 0))
        pecas.push(peca('Braço do X', [x, yc + dy, -lado * e], [x, yc - dy, lado * e], S.dX))
        for (const z of [-1, 1]) nos.push([sx * (S.meioX - 0.035), yc - lado * z * S.meioZ * Math.tan(S.angulo), z * S.meioZ, 0.052])
      }
      nos.push([sx * (dentro + S.dX / 2), yc, 0, 0.04])
    }
    const barra = (nome, y, z) => {
      pecas.push(peca(nome, [-S.largura / 2, y, z], [S.largura / 2, y, z], S.dBarra))
      for (const sx of [-1, 1]) nos.push([sx * (dentro + S.dX / 2), y, z, 0.032])
    }
    barra('Barra do cruzamento', yc - 0.05, 0)
    for (const lado of [-1, 1]) {
      for (const ao of [0.1, 0.23]) barra('Apoio do sapato', ...rampa(lado, yc, ao, nX))
      barra('Trava do sapato', ...rampa(lado, yc, 0.33, nX + 0.032))
      // pares encostados na trava, com o calcanhar para fora
      const util = 2 * (dentro - S.dX / 2), [y, z] = rampa(lado, yc, 0.312, nX + S.dBarra / 2), fila = []
      for (let x = 0, k = i * 3 + (lado > 0 ? 0 : 4); ; k++) {
        const numero = S.numeros[k % S.numeros.length], L = sola(numero), w = L * 0.36, par = 2 * w + 0.005
        if (x + par > util) { const sobra = (util - x + 0.015) / 2; for (const f of fila) f.x += sobra - util / 2; break }
        fila.push({ x: x + par / 2, w, L, numero, y, z, lado, modelo: k % 4 === 2 ? 'chinelo' : 'tenis' })
        x += par + 0.015
      }
      sapatos.push(...fila)
    }
  }
  const yv = S.altura - 0.06, zb = S.meioZ + S.dPontalete / 2 + S.dBarra / 2
  for (const z of [-1, 1]) {
    pecas.push(peca('Barra do varal', [-S.largura / 2, yv, z * zb], [S.largura / 2, yv, z * zb], S.dBarra))
    for (const sx of [-1, 1]) nos.push([sx * S.meioX, yv, z * (S.meioZ + 0.02), 0.052])
  }
  for (const sx of [-1, 1]) {
    const x = sx * (S.meioX - S.dPontalete / 2 - S.dBarra / 2)
    pecas.push(peca('Ponta do varal', [x, yv + S.dBarra, -0.45], [x, yv + S.dBarra, 0.45], S.dBarra))
    for (const z of [-1, 1]) nos.push([x, yv + S.dBarra / 2, z * zb, 0.03])
  }
  const linhas = [-0.27, -0.09, 0.09, 0.27].map(z => ({ z, y: yv + S.dBarra, x: S.meioX - 0.05 }))
  return { pecas, nos, sapatos, linhas, medidas: { largura: S.largura, fundo: 0.9, altura: S.altura, corda: Math.ceil(nos.length * 0.8 / 5) * 5, varal: Math.ceil(linhas.length * 2 * (S.meioX + 0.2)) } }
}

// Agrupa peças iguais para a lista de corte.
export function listaDeCorte(pecas) {
  const g = new Map()
  for (const q of pecas) {
    const k = `${q.nome}|${q.comprimento.toFixed(2)}`
    if (!g.has(k)) g.set(k, { nome: q.nome, d: q.d, mat: q.mat, comprimento: q.comprimento, qtd: 0 })
    g.get(k).qtd++
  }
  return [...g.values()]
}

export function sombrite() {
  const S = SOMBRITE, largura = 2 * S.x, fundo = S.z1 - S.z0, area = largura * fundo
  // u e v vão de -1 a 1; o pano cede no meio porque só tem apoio nas pontas
  const ponto = (u, v) => [u * S.x, S.altura - 0.08 - S.flechaX * (1 - u * u) - S.flechaZ * (1 - v * v), S.z0 + fundo * (v + 1) / 2]
  // vento de 60 km/h, coeficiente 0,5 e metade do vento atravessando a malha
  const forcaVento = 0.613 * (60 / 3.6) ** 2 * 0.5 * 0.5 * area
  return { largura, fundo, area, ponto, forcaVento, meio: ponto(0, 0)[1] }
}

// ---------- fichas: o que aparece ao clicar em cada parte
export const REFLETOR = { altura: 4.15, potencia: 100 }
const FUNCOES = {
  'lixeira|Pé': 'Fica fincado no chão e segura as barras de cima.',
  'lixeira|Travessa': 'Liga a frente ao fundo e separa os dois sacos.',
  'lixeira|Barra comprida': 'Une os três pares de pés e segura a boca dos sacos.',
  'lixeira|Saco de lixo': 'Preso pela boca nos bambus. Sai para ser trocado.',
  'sapateira|Pontalete fino': 'Coluna fincada no chão. Segura os três andares e o varal.',
  'sapateira|Braço do X': 'Cruza com outro bambu e forma as duas rampas do andar.',
  'sapateira|Barra do cruzamento': 'Passa embaixo do encontro do X e trava um lado no outro.',
  'sapateira|Apoio do sapato': 'A sola do sapato encosta aqui.',
  'sapateira|Trava do sapato': 'Fica mais alta na ponta da rampa e não deixa o sapato cair.',
  'sapateira|Barra do varal': 'Fecha o topo da sapateira e também serve para pendurar roupa.',
  'sapateira|Ponta do varal': 'As cordas do varal são amarradas aqui.',
  'sapateira|Corda do varal': 'Para toalhas e roupas leves.',
  'sombrite|Pontalete do sombrite': 'Coluna de canto que segura o pano e um refletor.',
  'sombrite|Refletor': 'Ilumina o acampamento à noite, virado para dentro da área.',
}
export const BASES = { lixeira: [LIXEIRA.x, LIXEIRA.z], sapateira: [SAPATEIRA.x, SAPATEIRA.z], sombrite: [0, 0] }

function numerar(movel, pecas) {
  const n = {}
  return pecas.map(q => {
    const grupo = `${movel}|${q.nome}`
    n[q.nome] = (n[q.nome] || 0) + 1
    return { ...q, movel, grupo, numero: n[q.nome], id: `${grupo}|${n[q.nome]}`, enterrado: Math.max(0, -Math.min(q.a[1], q.b[1])), funcao: FUNCOES[grupo] }
  })
}
const LIX = criarLixeira(), SAP = criarSapateira()
export const PECAS = {
  lixeira: numerar('lixeira', LIX.pecas),
  sapateira: numerar('sapateira', [...SAP.pecas, ...SAP.linhas.map(l => peca('Corda do varal', [-l.x, l.y, l.z], [l.x, l.y, l.z], 0.007, 'corda'))]),
  sombrite: numerar('sombrite', [-1, 1].flatMap(x => [SOMBRITE.z0, SOMBRITE.z1].map(z => peca('Pontalete do sombrite', [x * SOMBRITE.x, -SOMBRITE.enterro, z], [x * SOMBRITE.x, SOMBRITE.altura, z], SOMBRITE.d, 'madeira')))),
}
const cm = v => `${(v * 100).toFixed(0)} cm`, m2 = v => `${v.toFixed(2).replace('.', ',')} m`
export const SACOS = LIX.cestos.map((c, i) => ({
  movel: 'lixeira', nome: 'Saco de lixo', numero: i + 1, id: `saco|${i}`, grupo: 'lixeira|Saco de lixo', funcao: FUNCOES['lixeira|Saco de lixo'],
  grande: `${(c.largura * 100).toFixed(0)} × ${(c.fundo * 100).toFixed(0)} cm`, legenda: 'abertura de cima', centro: [c.x, c.topo + 0.1, 0], etiqueta: `Saco com ${cm(c.altura)} de altura`,
  linhas: [['Altura do saco', cm(c.altura)], ['Volume aproximado', `${Math.round(c.largura * c.fundo * c.altura * 900)} litros`], ['Lado', i ? 'Direito' : 'Esquerdo']],
}))
export const SAPATOS = SAP.sapatos.map((p, i) => ({
  movel: 'sapateira', nome: p.modelo === 'tenis' ? 'Par de tênis' : 'Par de chinelos', numero: '', id: `sapato|${i}`, grupo: 'sapateira|sapato',
  grande: `Nº ${p.numero}`, legenda: 'número usado na conta', centro: [p.x, p.y + 0.13, p.z - p.lado * 0.1], etiqueta: `Nº ${p.numero}, ${cm(p.L)}`,
  linhas: [['Comprimento da sola', `${(p.L * 100).toFixed(1).replace('.', ',')} cm`], ['Largura do par', cm(2 * p.w)], ['Fileira', p.lado > 0 ? 'Da frente' : 'De trás']],
}))
export const REFLETORES = PECAS.sombrite.map((q, i) => ({
  movel: 'sombrite', nome: 'Refletor', numero: i + 1, id: `refletor|${i}`, grupo: 'sombrite|Refletor', funcao: FUNCOES['sombrite|Refletor'],
  grande: `${REFLETOR.potencia} W`, legenda: 'LED, potência sugerida', centro: [q.a[0] * 0.985, REFLETOR.altura + 0.3, q.a[2]], etiqueta: `Refletor a ${m2(REFLETOR.altura)}`,
  pos: [q.a[0] - Math.sign(q.a[0]) * 0.17, REFLETOR.altura, q.a[2]], mira: [Math.sign(q.a[0]) * 4.5, 0.2, q.a[2] < 0 ? -3.2 : 1.6],
  linhas: [['Altura do chão', m2(REFLETOR.altura)], ['Preso em', `Pontalete ${i + 1} do sombrite`], ['Proteção', 'IP65 ou maior, contra chuva']],
}))

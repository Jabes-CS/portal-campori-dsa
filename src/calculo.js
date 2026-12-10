// Pré-dimensionamento. Referências: NBR 7190 (madeira), NBR 6123 (vento) e
// IBC 1807.3 (poste engastado no solo). Não substitui projeto com ART.
import { D } from './modelo.js'

export const HIP = {
  densidade: 800,          // kg/m³, eucalipto roliço
  fk: 30e6, fvk: 5e6, E: 14.5e9,   // Pa, ordem de grandeza de dicotiledônea C30
  kmod: 0.9 * 0.8 * 0.8,   // carga curta, ao tempo, 2ª categoria
  V0: 40, S2: 0.88, S3: 0.83,      // vento básico (m/s), terreno categoria III, estrutura temporária
  Ca: 1.2,                 // arrasto conservador para roliços e bandeiras
  solo: 2 * 15.7e3,        // Pa por metro de profundidade, solo argiloso/siltoso
  cova: 0.30,              // diâmetro da cova com terra socada (m)
  atrito: 8e3, apoio: 100e3,       // Pa admissíveis
  pessoa: 100,             // kg, uma pessoa durante a montagem
  gama: 1.4, g: 9.81,
}

export function calcular(portal) {
  const { p, pecas, bandeiras, medidas: m } = portal, h = HIP
  const massa = q => Math.PI * q.d ** 2 / 4 * q.comprimento * h.densidade
  const soma = f => pecas.filter(f).reduce((s, q) => s + massa(q), 0)
  const pesoTotal = soma(() => true)
  const fd = h.kmod * h.fk / h.gama, fvd = h.kmod * h.fvk / 1.8, Eef = h.kmod * h.E

  // 1. longarina central: peso do piso + uma pessoa de 100 kg no meio de UMA longarina
  const L = p.vao, d = D.longarina, W = Math.PI * d ** 3 / 32, I = Math.PI * d ** 4 / 64
  const piso = soma(q => q.tipo === 'piso' && q.local.startsWith('Vão'))
  const q = (piso / 2 / L + Math.PI * d * d / 4 * h.densidade) * h.g, P = h.pessoa * h.g
  const tensaoViga = h.gama * (q * L * L / 8 + P * L / 4) / W
  const flecha = 5 * q * L ** 4 / (384 * Eef * I) + P * L ** 3 / (48 * Eef * I)
  // público em cima (3 kN/m²): só para mostrar por que é proibido subir
  const qPub = 3000 * (p.fundo + D.longarina) / 2
  const tensaoPublico = h.gama * (q + qPub) * L * L / 8 / W

  // 2. vento frontal
  const vk = h.V0 * h.S2 * h.S3, pv = 0.613 * vk * vk
  const areas = []
  for (const x of pecas) {
    const y0 = Math.max(0, x.a[1]), y1 = Math.max(0, x.b[1])
    const proj = x.tipo === 'piso' ? x.d * x.d : Math.hypot(x.b[0] - x.a[0], y1 - y0) * x.d + (x.tipo === 'pe' || x.tipo === 'degrau' ? x.d * x.d : 0)
    areas.push([proj, (y0 + y1) / 2])
  }
  for (const b of bandeiras) areas.push([b.altura * b.largura, b.y - b.altura / 2])
  for (const c of portal.cordas) if (c.tipo === 'rede') areas.push([0.012 * (c.nh * p.torre + c.nv * (c.y1 - c.y0)), (c.y0 + c.y1) / 2])
  const forca = areas.reduce((s, [a]) => s + a, 0) * pv * h.Ca
  const tomb = areas.reduce((s, [a, y]) => s + a * y, 0) * pv * h.Ca
  const nPost = 8, V = forca / nPost

  // 3. pontalete: com X o momento vira binário; sem X cada um trabalha como mastro em balanço
  const dp = p.dPontalete, Wp = Math.PI * dp ** 3 / 32, Ap = Math.PI * dp * dp / 4
  const braco = p.reforco ? 0.38 : tomb / forca
  const M = V * braco, Nvento = p.reforco ? tomb / p.fundo / 4 : 0
  const N = pesoTotal * h.g / nPost + Nvento
  const tensaoPost = h.gama * (M / Wp + N / Ap)
  const esbeltez = (p.reforco ? 1 : 2) * m.y1 / (dp / 4)

  // 4. enterro necessário
  const enterroPara = V => {
    for (let e = 0.3; e < 3; e += 0.01) {
      const A = 2.34 * V / (h.solo * e / 3 * h.cova)
      if (e >= 0.5 * A * (1 + Math.sqrt(1 + 4.36 * braco / A))) return e
    }
    return 3
  }
  const enterro = enterroPara(V)
  // vento (km/h) que o enterro adotado aguenta; a força cresce com o quadrado da velocidade
  let ventoMax = 20
  while (ventoMax < 200 && enterroPara(V * ((ventoMax + 1) / (vk * 3.6)) ** 2) <= p.enterro + 1e-9) ventoMax++
  const arranque = Math.max(0, Nvento - pesoTotal * h.g / nPost)
  const resArranque = Math.PI * h.cova * p.enterro * h.atrito
  const resApoio = Math.PI * h.cova ** 2 / 4 * h.apoio + resArranque

  const item = (nome, valor, limite, un, nota) => ({ nome, valor, limite, un, uso: valor / limite, ok: valor <= limite, nota })
  return {
    pesoTotal, vento: { vk, kmh: vk * 3.6, forca, tomb, pressao: pv }, enterroMin: enterro, ventoMax, tensaoPublico, fd,
    checks: [
      item('Altura acima do chão', p.altura, 3, 'm', 'Limite de 3 m informado para o portal.'),
      item('Longarina central, flexão', tensaoViga / 1e6, fd / 1e6, 'MPa', 'Peso do piso mais uma pessoa de 100 kg no meio do vão.'),
      item('Longarina central, flecha', flecha * 1000, L / 200 * 1000, 'mm', 'Quanto a viga cede no meio. Limite: vão ÷ 200.'),
      item('Longarina central, cisalhamento', h.gama * (q * L / 2 + P) * 4 / 3 / (Math.PI * d * d / 4) / 1e6, fvd / 1e6, 'MPa', 'Esforço de corte perto dos pontaletes.'),
      item('Pontalete, flexão com vento', tensaoPost / 1e6, fd / 1e6, 'MPa', p.reforco ? 'Com travamento em X.' : 'Sem travamento em X: cada pontalete trabalha sozinho.'),
      item('Pontalete, esbeltez', esbeltez, 140, '', 'Mede o risco de a coluna flambar.'),
      item('Profundidade enterrada', enterro, p.enterro, 'm', 'Profundidade que o solo exige ÷ profundidade adotada.'),
      item('Arrancamento no solo', arranque / 1000, resArranque / 1000, 'kN', 'O vento tenta puxar um pontalete para fora da cova.'),
      item('Apoio no fundo da cova', N / 1000, resApoio / 1000, 'kN', 'O solo precisa aguentar o pontalete empurrando para baixo.'),
    ],
  }
}

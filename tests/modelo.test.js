import test from 'node:test'; import assert from 'node:assert/strict'
import { criarPortal, layoutBarracas, MAQUETE, PADRAO, TERRENO, BARRACA, ALTURA_MAX, materiais } from '../src/modelo.js'
import { criarLixeira, criarSapateira, listaDeCorte, sombrite, TENDA, SAPATEIRA, LIXEIRA, SOMBRITE, PECAS, SACOS, SAPATOS, REFLETORES, REFLETOR } from '../src/moveis.js'
import { calcular } from '../src/calculo.js'
const conta = (p, t) => p.pecas.filter(q => q.tipo === t).length

test('contagem de madeiras igual à maquete', () => {
  const p = criarPortal(MAQUETE)
  assert.deepEqual(['pontalete', 'longarina', 'guarda', 'piso', 'pe', 'degrau', 'reforco'].map(t => conta(p, t)), [8, 6, 6, 42, 4, 12, 0])
  assert.equal(p.pecas.length, 78)
  assert.equal(criarPortal().pecas.length, 86)
})
test('nada passa de 3 m e só pontalete entra no chão', () => {
  for (const q of criarPortal().pecas) {
    assert.ok(Math.max(q.a[1], q.b[1]) <= ALTURA_MAX)
    if (q.tipo === 'pontalete') { assert.equal(q.enterrado, PADRAO.enterro); assert.ok(Math.abs(q.comprimento - PADRAO.altura - PADRAO.enterro) < 1e-9) }
    else assert.ok(Math.min(q.a[1], q.b[1]) > 0)
  }
})
test('vão central sem pontalete no meio', () => {
  const p = criarPortal()
  assert.ok(p.pecas.filter(q => q.tipo === 'pontalete').every(q => Math.abs(q.a[0]) >= PADRAO.vao / 2 - 1e-9))
})
test('ordem das bandeiras para quem olha de frente', () => {
  const b = criarPortal().bandeiras
  assert.deepEqual(b.map(x => x.id), ['duque-de-caxias', 'sao-paulo', 'brasil', 'desbravadores', 'atalaias-do-reino'])
  const br = b[2]; assert.ok(Math.abs(br.x + br.largura / 2) < 1e-9); assert.ok(b.every(x => x === br || x.altura < br.altura))
})
test('configuração adotada passa em todas as verificações', () => {
  const c = calcular(criarPortal()); console.log(c.enterroMin.toFixed(2), c.pesoTotal.toFixed(0), c.vento, c.tensaoPublico / 1e6)
  console.table(c.checks.map(({ nota, ...x }) => x)); assert.ok(c.checks.every(x => x.ok))
})
test('cálculo reprova 50 cm de enterro e falta de travamento', () => {
  assert.ok(!calcular(criarPortal({ enterro: 0.5 })).checks.every(x => x.ok))
  console.log('vento max 0,5 m:', calcular(criarPortal({ enterro: 0.5 })).ventoMax, '| 1,0 m:', calcular(criarPortal()).ventoMax)
  const s = calcular(criarPortal({ reforco: false })); console.log('sem X enterro', s.enterroMin); assert.ok(!s.checks.every(x => x.ok))
})
test('barracas cabem no terreno e não se sobrepõem', () => {
  const b = layoutBarracas(); console.log('barracas', b.length)
  for (const t of b) { assert.ok(Math.abs(t.x) + BARRACA.largura / 2 <= TERRENO.frente / 2); assert.ok(Math.abs(t.z) + BARRACA.fundo / 2 <= TERRENO.lateral / 2) }
  for (let i = 0; i < b.length; i++) for (let j = 0; j < i; j++) assert.ok(Math.abs(b[i].x - b[j].x) >= BARRACA.largura || Math.abs(b[i].z - b[j].z) >= BARRACA.fundo)
})
test('lista de materiais soma todas as peças', () => {
  const m = materiais(criarPortal()); console.log(m); assert.equal(m.madeiras.reduce((s, x) => s + x.qtd, 0), 86)
})
test('tenda, móveis, portal e postes não batem nas barracas', () => {
  const m = criarPortal().medidas, zp = TERRENO.lateral / 2 - 1.1
  const livres = { tenda: [TENDA.x, TENDA.z, 1.5, 1.5], sapateira: [SAPATEIRA.x, SAPATEIRA.z, 1.1, 0.45], lixeira: [LIXEIRA.x, LIXEIRA.z, 0.45, 0.2], portal: [0, zp, m.largura / 2, m.meioPiso] }
  for (const sx of [-1, 1]) for (const z of [SOMBRITE.z0, SOMBRITE.z1]) livres['poste' + sx + z] = [sx * SOMBRITE.x, z, 0.07, 0.07]
  for (const [nome, [x, z, w, d]] of Object.entries(livres)) for (const b of layoutBarracas())
    assert.ok(Math.abs(b.x - x) >= 1.5 + w || Math.abs(b.z - z) >= 1.5 + d, nome)
})
test('lixeira usa exatamente os bambus pedidos', () => {
  assert.deepEqual(Object.fromEntries(listaDeCorte(criarLixeira().pecas).map(x => [x.comprimento.toFixed(2), x.qtd])), { '0.80': 6, '0.40': 3, '0.90': 2 })
})
test('sapateira: três andares, duas fileiras, sapato apoiado e sem sobrepor', () => {
  const s = criarSapateira()
  console.table(listaDeCorte(s.pecas)); console.log('pares', s.sapatos.length, 'amarras', s.nos.length, s.medidas)
  assert.equal(new Set(s.sapatos.map(q => `${q.y.toFixed(2)}|${q.lado}`)).size, 6)
  assert.equal(s.pecas.filter(q => q.mat === 'madeira').length, 4)
  for (const q of s.sapatos) { assert.ok(Math.abs(q.x) + q.w < SAPATEIRA.meioX); assert.ok(q.L <= 0.312) }
})
test('sombrite passa acima do portal, da tenda e das barracas', () => {
  const s = sombrite(); console.log('sombrite', s.area, s.meio, s.forcaVento)
  assert.ok(s.meio > TENDA.cume + 0.3); assert.ok(s.ponto(0, 1)[1] > ALTURA_MAX)
})
test('cada parte clicável tem ficha própria e completa', () => {
  const todas = [...PECAS.lixeira, ...PECAS.sapateira, ...PECAS.sombrite, ...SACOS, ...SAPATOS, ...REFLETORES]
  assert.equal(new Set(todas.map(q => q.id)).size, todas.length)
  for (const q of [...PECAS.lixeira, ...PECAS.sapateira, ...PECAS.sombrite]) { assert.ok(q.funcao, q.nome); assert.ok(q.comprimento > 0 && q.d > 0, q.nome) }
  for (const q of PECAS.lixeira.filter(q => q.nome === 'Pé')) assert.equal(q.enterrado.toFixed(2), LIXEIRA.enterro.toFixed(2))
  assert.equal(SACOS.length, 2); assert.equal(SAPATOS.length, criarSapateira().sapatos.length)
})
test('um refletor em cada pontalete do sombrite, abaixo do pano e virado para dentro', () => {
  assert.equal(REFLETORES.length, 4); assert.ok(REFLETOR.altura < SOMBRITE.altura)
  for (const q of REFLETORES) { assert.ok(Math.abs(Math.abs(q.pos[0]) - SOMBRITE.x) < 0.3); assert.ok(Math.abs(q.mira[0]) < Math.abs(q.pos[0])); assert.ok(q.mira[1] < q.pos[1]) }
})

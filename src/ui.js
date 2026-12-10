// Painel lateral. Recebe o estado e devolve ações; não conhece Three.js.
import { TIPOS, PADRAO, MAQUETE, BARRACA, TERRENO, materiais } from './modelo.js'
import { metros } from './cotas.js'

const $ = s => document.querySelector(s)
const num = (v, c = 2) => v.toFixed(c).replace('.', ',')
const cm = v => `${num(v * 100, 0)} cm`

const CAMPOS = [
  ['vao', 'Vão entre as torres', 2, 4, 0.1, metros],
  ['torre', 'Largura de cada torre', 0.9, 1.8, 0.1, metros],
  ['fundo', 'Profundidade das torres', 0.9, 1.8, 0.1, metros],
  ['passagem', 'Altura livre da passagem', 1.4, 2.1, 0.05, metros],
  ['altura', 'Altura acima do chão', 2.7, 3, 0.05, metros],
  ['enterro', 'Parte enterrada', 0.3, 1.5, 0.05, metros],
  ['dPontalete', 'Diâmetro do pontalete', 0.1, 0.2, 0.01, cm],
]

export function criarUI(acoes) {
  const alvo = $('#conteudo')
  let aba = 'pecas', S

  const ficha = () => {
    const q = S.selecionada
    if (!q) return ''
    if (q.bandeira) return `<section class="ficha"><h2>Bandeira: ${q.nome}</h2>
      <div class="grande">${num(q.largura)} × ${num(q.altura)} m</div>
      <dl><dt>Amarrada em</dt><dd>${q.modo === 'mastro' ? 'Pontalete da frente' : 'Guarda-corpo central'}</dd><dt>Borda de cima a</dt><dd>${metros(q.y)} do chão</dd></dl>
      <button class="botao fechar" data-acao="limpar">Voltar para a lista</button></section>`
    const ar = q.comprimento - q.enterrado, pct = q.enterrado / q.comprimento * 100
    return `<section class="ficha"><h2>${TIPOS[q.tipo].nome} ${q.numero}</h2><p>${q.local}</p>
      <div class="grande">${metros(q.comprimento)}</div><p>comprimento total da madeira</p>
      ${q.enterrado ? `<div class="regua"><span class="ar" style="width:${100 - pct}%">${metros(ar)} acima</span><span class="chao" style="width:${pct}%">${metros(q.enterrado)}</span></div>` : ''}
      <dl><dt>Diâmetro</dt><dd>${cm(q.d)}</dd>
      ${q.enterrado ? `<dt>Acima do chão</dt><dd>${metros(ar)}</dd><dt>Dentro da terra</dt><dd>${metros(q.enterrado)}</dd>` : `<dt>Altura do chão</dt><dd>${Math.abs(q.a[1] - q.b[1]) > 0.01 ? `${num(Math.min(q.a[1], q.b[1]))} a ${metros(Math.max(q.a[1], q.b[1]))}` : metros(q.a[1])}</dd>`}
      <dt>Peso estimado</dt><dd>${num(Math.PI * q.d ** 2 / 4 * q.comprimento * 800, 0)} kg</dd></dl>
      <p style="margin-top:12px">${TIPOS[q.tipo].funcao}</p>
      <button class="botao fechar" data-acao="limpar">Voltar para a lista</button></section>`
  }

  const telas = {
    pecas() {
      const n = t => S.portal.pecas.filter(q => q.tipo === t).length
      return `${ficha()}<h2>${S.selecionada ? 'Todas as madeiras' : 'Clique em uma madeira do portal'}</h2>
        ${S.selecionada ? '' : '<p>Você vê o tamanho de cada uma. Escolha um tipo abaixo para destacar todas as peças iguais.</p>'}
        <ul class="tipos">${Object.entries(TIPOS).filter(([t]) => n(t)).map(([t, i]) => `<li><button data-tipo="${t}" aria-pressed="${S.tipo === t}"><i style="background:${i.cor}"></i>${i.nome}<b>${n(t)}</b></button></li>`).join('')}
        <li class="total"><span>Total de madeiras</span><b>${S.portal.pecas.length}</b></li></ul>
        <p>A maquete tem 78 madeiras${n('reforco') ? '. As 8 do travamento em X são um reforço sugerido pelo cálculo' : ''}.</p>`
    },
    ajustes() {
      return `<h2>Medidas do portal</h2><p>Mude um valor e o portal, o cálculo e a lista de compras se atualizam.</p>
        ${CAMPOS.map(([k, nome, min, max, passo, f]) => `<label class="campo"><span>${nome}</span><output>${f(S.params[k])}</output><input type="range" data-param="${k}" min="${min}" max="${max}" step="${passo}" value="${S.params[k]}"></label>`).join('')}
        <label class="linha"><input type="checkbox" data-param="reforco" ${S.params.reforco ? 'checked' : ''}><span>Usar travamento em X nas torres</span></label>
        <div class="par"><button class="botao" data-acao="padrao">Recomendado</button><button class="botao" data-acao="maquete">Igual à maquete</button></div>
        <p style="margin-top:10px">Na proporção da maquete a passagem fica com ${metros(MAQUETE.passagem)} de altura, e as pessoas precisam se abaixar. No recomendado, ela sobe para ${metros(PADRAO.passagem)}.</p>
        <h3>Barracas</h3><p>${metros(BARRACA.largura, 1)} × ${metros(BARRACA.fundo, 1)}, até ${BARRACA.pessoas} pessoas cada. Cabem até ${S.maxBarracas} no terreno.</p>
        <label class="campo"><span>Quantidade</span><output>${S.nBarracas} barracas, ${S.nBarracas * BARRACA.pessoas} pessoas</output><input type="range" data-barracas min="0" max="${S.maxBarracas}" value="${S.nBarracas}"></label>`
    },
    calculo() {
      const c = S.calculo, ruins = c.checks.filter(x => !x.ok)
      return `<h2>Segurança da estrutura</h2>
        <div class="veredito ${ruins.length ? 'ruim' : ''}"><strong>${ruins.length ? `${ruins.length} ${ruins.length > 1 ? 'pontos precisam' : 'ponto precisa'} de ajuste` : 'Passa em todas as contas'}</strong>
        <p>Enterre pelo menos ${metros(Math.ceil(c.enterroMin * 20 - 1e-6) / 20)} de cada pontalete. Com ${metros(S.params.enterro)}, o solo segura vento de até ${c.ventoMax} km/h.</p></div>
        ${c.checks.map(x => `<div class="prova"><div>${x.nome}<span>${num(x.valor, x.un === 'm' || x.un === 'kN' ? 2 : 1)} de ${num(x.limite, x.un === 'm' || x.un === 'kN' ? 2 : 1)} ${x.un}</span></div><div class="medidor"><i class="${x.ok ? (x.uso > 0.9 ? 'perto' : '') : 'passou'}" style="width:${Math.min(100, x.uso * 100)}%"></i></div><p>${x.nota}</p></div>`).join('')}
        <h3>O que foi considerado</h3>
        <p>Madeira roliça de eucalipto, peso total de <strong>${num(c.pesoTotal, 0)} kg</strong>. Vento de projeto de <strong>${num(c.vento.kmh, 0)} km/h</strong>, que empurra o portal com ${num(c.vento.forca / 1000, 1)} kN. Covas de 30 cm de diâmetro com terra bem socada, em solo argiloso.</p>
        <div class="aviso"><p><strong>Ninguém sobe no piso.</strong> Com público em cima, a longarina central trabalharia a ${num(c.tensaoPublico / 1e6, 0)} MPa, e o limite é ${num(c.fd / 1e6, 0)} MPa. O piso é só decorativo.</p></div>
        <div class="aviso"><p><strong>É uma estimativa inicial.</strong> Antes de montar, um engenheiro precisa conferir a madeira, o solo do local e as regras do Campori, e assinar a ART.</p></div>`
    },
    compras() {
      const m = materiais(S.portal)
      return `<h2>Lista de compras</h2><p>Medidas já cortadas. Some a perda de corte ao comprar.</p>
        <table><thead><tr><th>Madeira</th><th>Ø</th><th>Tamanho</th><th>Qtd.</th></tr></thead><tbody>
        ${m.madeiras.map(x => `<tr><td>${x.nome}</td><td>${cm(x.d)}</td><td>${metros(x.comprimento)}</td><td>${x.qtd}</td></tr>`).join('')}</tbody></table>
        <h3>Cordas e bandeiras</h3>
        <table><tbody><tr><td>Corda azul das amarras, 12 mm</td><td>${m.cordaAzul} m</td></tr><tr><td>Corda laranja da rede e das escadas, 12 mm</td><td>${m.cordaLaranja} m</td></tr>
        ${S.portal.bandeiras.map(b => `<tr><td>Bandeira ${b.nome}</td><td>${num(b.largura)} × ${num(b.altura)} m</td></tr>`).join('')}</tbody></table>
        <p style="margin-top:14px">São ${S.portal.amarras.length} amarras. ${S.params.altura + S.params.enterro <= 4 ? 'Cada pontalete sai de uma peça comercial de 4 m.' : 'O pontalete passa de 4 m e exige uma peça comercial maior.'}</p>
        <h3>Terreno</h3><p>${metros(TERRENO.frente)} × ${metros(TERRENO.lateral)} = <strong>${num(TERRENO.frente * TERRENO.lateral, 1)} m²</strong></p>`
    },
  }

  function desenhar(S2, rolarTopo) {
    S = S2
    alvo.innerHTML = telas[aba]()
    if (rolarTopo) alvo.scrollTop = 0
  }
  function abrir(nova) {
    aba = nova
    document.querySelectorAll('[data-aba]').forEach(b => b.setAttribute('aria-selected', b.dataset.aba === aba))
    desenhar(S, true)
  }

  document.querySelectorAll('[data-aba]').forEach(b => b.addEventListener('click', () => { recolher(false); abrir(b.dataset.aba) }))
  const recolher = v => {
    $('#painel').classList.toggle('fechado', v)
    $('#puxador').setAttribute('aria-expanded', !v)
    $('#puxador').textContent = v ? 'Abrir painel' : 'Recolher painel'
    acoes.redimensionar()
  }
  $('#puxador').addEventListener('click', () => recolher(!$('#painel').classList.contains('fechado')))

  alvo.addEventListener('click', e => {
    const b = e.target.closest('button')
    if (!b) return
    if (b.dataset.tipo) acoes.tipo(S.tipo === b.dataset.tipo ? null : b.dataset.tipo)
    if (b.dataset.acao === 'limpar') acoes.selecionar(null)
    if (b.dataset.acao === 'padrao') { acoes.parametros({ ...PADRAO }); desenhar(S) }
    if (b.dataset.acao === 'maquete') { acoes.parametros({ ...MAQUETE }); desenhar(S) }
  })
  // ao arrastar, atualiza só o número do campo: redesenhar soltaria o controle da mão
  alvo.addEventListener('input', e => {
    const i = e.target
    if ('barracas' in i.dataset) {
      acoes.barracas(+i.value)
      i.parentElement.querySelector('output').textContent = `${i.value} barracas, ${i.value * BARRACA.pessoas} pessoas`
    } else if (i.dataset.param) {
      const k = i.dataset.param
      if (i.type === 'range') i.parentElement.querySelector('output').textContent = CAMPOS.find(c => c[0] === k)[5](+i.value)
      acoes.parametros({ [k]: i.type === 'checkbox' ? i.checked : +i.value })
    }
  })

  document.querySelectorAll('[data-vista]').forEach(b => b.addEventListener('click', () => acoes.vista(b.dataset.vista)))
  document.querySelectorAll('[data-ver]').forEach(i => i.addEventListener('change', () => acoes.ver(i.dataset.ver, i.checked)))
  $('#vento').addEventListener('input', e => acoes.vento(e.target.value / 100))

  return {
    desenhar, abrir,
    get aba() { return aba },
    expandir: () => recolher(false),
    vistaAtiva(v) { document.querySelectorAll('[data-vista]').forEach(b => b.setAttribute('aria-pressed', b.dataset.vista === v)) },
    pronto() { $('#carga').classList.add('fora') },
  }
}

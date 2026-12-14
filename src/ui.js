// Painel lateral. Recebe o estado e devolve ações; não conhece Three.js.
import { TIPOS, PADRAO, MAQUETE, BARRACA, TERRENO, materiais } from './modelo.js'
import { LIXEIRA, PECAS, REFLETOR, SAPATEIRA, SAPATEIRAS, SOMBRITE, TENDA, criarLixeira, criarSapateira, listaDeCorte, sombrite } from './moveis.js'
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

const tabela = (item, sel, pecas) => `<table class="lista-pecas"><thead><tr><th>Peça</th><th>Ø</th><th>Tamanho</th><th>Qtd.</th></tr></thead><tbody>
  ${listaDeCorte(pecas).map(x => `<tr><td><button data-tipo="${item}|${x.nome}" aria-pressed="${sel === `${item}|${x.nome}`}">${x.nome}</button></td><td>${cm(x.d)}</td><td>${metros(x.comprimento)}</td><td>${x.qtd}</td></tr>`).join('')}</tbody></table>`
const SAP = criarSapateira(), LIX = criarLixeira(), SOM = sombrite(), PARES = SAP.sapatos.length, NSAP = SAPATEIRAS.length
const CARTOES = {
  tenda: ['Tenda de lanches', 'Bolachas, suco de caixinha, água e copos.'],
  sapateira: ['Sapateiras com varal', `São ${NSAP} iguais, no fundo. ${SAPATEIRA.andares} andares, sapatos na frente e atrás. Cabem ${PARES} pares em cada.`],
  lixeira: ['Lixeira dupla', '11 bambus e dois sacos, lado a lado.'],
  sombrite: ['Sombrite', `Cobre ${num(SOM.largura, 1)} × ${num(SOM.fundo, 1)} m sobre as barracas.`],
}

export function criarUI(acoes) {
  const alvo = $('#conteudo')
  let aba = 'pecas', S

  const regua = q => {
    const ar = q.comprimento - q.enterrado, pct = q.enterrado / q.comprimento * 100
    return q.enterrado ? `<div class="regua"><span class="ar" style="width:${100 - pct}%">${metros(ar)} acima</span><span class="chao" style="width:${pct}%">${metros(q.enterrado)}</span></div>` : ''
  }
  const grossura = d => d < 0.01 ? `${num(d * 1000, 0)} mm` : cm(d)
  const fichaMovel = () => {
    const q = S.selecionada
    if (!q?.movel) return ''
    let linhas = q.linhas
    if (!linhas) {
      const y0 = Math.min(q.a[1], q.b[1]), y1 = Math.max(q.a[1], q.b[1])
      const kg = Math.PI * q.d ** 2 / 4 * q.comprimento * (q.mat === 'bambu' ? 450 : 800)
      linhas = [['Material', { bambu: 'Bambu', madeira: 'Madeira roliça', corda: 'Cordão' }[q.mat]], ['Diâmetro', grossura(q.d)],
        ...(q.enterrado ? [['Acima do chão', metros(q.comprimento - q.enterrado)], ['Dentro da terra', metros(q.enterrado)]] : [['Altura do chão', y1 - y0 > 0.01 ? `${num(y0)} a ${metros(y1)}` : metros(y0)]]),
        ...(q.mat === 'corda' ? [] : [['Peso estimado', kg < 1 ? `${num(kg * 1000, 0)} g` : `${num(kg, 1)} kg`]]),
        ['Peças iguais', PECAS[q.movel].filter(x => x.nome === q.nome).length]]
    }
    return `<section class="ficha"><h2>${q.nome} ${q.numero}</h2><p>${CARTOES[q.movel][0]}</p>
      <div class="grande">${q.grande || (q.comprimento < 1 ? cm(q.comprimento) : metros(q.comprimento))}</div><p>${q.legenda || 'comprimento total da peça'}</p>
      ${q.linhas ? '' : regua(q)}
      <dl>${linhas.map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join('')}</dl>
      ${q.funcao ? `<p style="margin-top:12px">${q.funcao}</p>` : ''}
      <button class="botao fechar" data-acao="limpar">Fechar esta peça</button></section>`
  }
  const ficha = () => {
    const q = S.selecionada
    if (!q || q.movel) return ''
    if (q.bandeira) return `<section class="ficha"><h2>Bandeira: ${q.nome}</h2>
      <div class="grande">${num(q.largura)} × ${num(q.altura)} m</div>
      <dl><dt>Amarrada em</dt><dd>${q.modo === 'mastro' ? 'Pontalete da frente' : 'Guarda-corpo central'}</dd><dt>Borda de cima a</dt><dd>${metros(q.y)} do chão</dd></dl>
      <button class="botao fechar" data-acao="limpar">Voltar para a lista</button></section>`
    const ar = q.comprimento - q.enterrado
    return `<section class="ficha"><h2>${TIPOS[q.tipo].nome} ${q.numero}</h2><p>${q.local}</p>
      <div class="grande">${metros(q.comprimento)}</div><p>comprimento total da madeira</p>
      ${regua(q)}
      <dl><dt>Diâmetro</dt><dd>${cm(q.d)}</dd>
      ${q.enterrado ? `<dt>Acima do chão</dt><dd>${metros(ar)}</dd><dt>Dentro da terra</dt><dd>${metros(q.enterrado)}</dd>` : `<dt>Altura do chão</dt><dd>${Math.abs(q.a[1] - q.b[1]) > 0.01 ? `${num(Math.min(q.a[1], q.b[1]))} a ${metros(Math.max(q.a[1], q.b[1]))}` : metros(q.a[1])}</dd>`}
      <dt>Peso estimado</dt><dd>${num(Math.PI * q.d ** 2 / 4 * q.comprimento * 800, 0)} kg</dd></dl>
      <p style="margin-top:12px">${TIPOS[q.tipo].funcao}</p>
      <button class="botao fechar" data-acao="limpar">Voltar para a lista</button></section>`
  }

  const telas = {
    pecas() {
      const n = t => S.portal.pecas.filter(q => q.tipo === t).length
      return `${ficha()}<h2>${ficha() ? 'Todas as madeiras' : 'Clique em uma madeira do portal'}</h2>
        ${ficha() ? '' : '<p>Você vê o tamanho de cada uma. Escolha um tipo abaixo para destacar todas as peças iguais.</p>'}
        <ul class="tipos">${Object.entries(TIPOS).filter(([t]) => n(t)).map(([t, i]) => `<li><button data-tipo="${t}" aria-pressed="${S.tipo === t}"><i style="background:${i.cor}"></i>${i.nome}<b>${n(t)}</b></button></li>`).join('')}
        <li class="total"><span>Total de madeiras</span><b>${S.portal.pecas.length}</b></li></ul>
        <p>A maquete tem 78 madeiras${n('reforco') ? '. As 8 do travamento em X são um reforço sugerido pelo cálculo' : ''}.</p>`
    },
    moveis() {
      const bambus = SAP.pecas.filter(q => q.mat === 'bambu'), total = bambus.reduce((s, q) => s + q.comprimento, 0), gente = S.nBarracas * BARRACA.pessoas
      return `${fichaMovel() || '<p style="margin-bottom:16px">Clique em uma peça na cena para ver o tamanho dela. Clique em um nome abaixo para destacar todas as iguais.</p>'}<h2 id="m-sapateira">Sapateiras com varal</h2>
        <p>São <strong>${NSAP} sapateiras iguais</strong>, lado a lado no fundo da direita. A lista abaixo é de uma delas.</p>
        <p>${metros(SAP.medidas.largura)} de largura, ${metros(SAP.medidas.fundo)} de fundo e ${metros(SAP.medidas.altura)} de altura. Cada andar tem duas rampas cruzadas em X, com uma trava embaixo para o sapato não escorregar.</p>
        ${tabela('sapateira', S.tipo, SAP.pecas)}
        <p style="margin-top:10px"><strong>${bambus.length} bambus</strong>, ${num(total, 0)} m no total. Os pontaletes entram ${num(SAPATEIRA.enterro * 100, 0)} cm na terra. São ${SAP.nos.length} amarras, cerca de ${SAP.medidas.corda} m de corda, e ${SAP.medidas.varal} m de cordão no varal.</p>
        <h3>Quantos sapatos cabem</h3>
        <p><strong>${PARES} pares</strong> em cada uma, ${NSAP * PARES} nas ${NSAP}: ${PARES / 6} por fileira, 2 fileiras por andar, ${SAPATEIRA.andares} andares. A conta mistura os números ${[...SAPATEIRA.numeros].sort((a, b) => a - b).join(', ')}.</p>
        ${gente > NSAP * PARES ? `<div class="aviso"><p>Com as barracas cheias são ${gente} pessoas. Para um par de cada uma, seriam ${Math.ceil(gente / PARES)} sapateiras iguais a esta.</p></div>` : ''}
        <h2 id="m-lixeira" style="margin-top:28px">Lixeira dupla</h2>
        ${tabela('lixeira', S.tipo, LIX.pecas)}
        <p style="margin-top:10px">Os pés entram ${num(LIXEIRA.enterro * 100, 0)} cm na terra, e a boca fica a ${num((0.8 - LIXEIRA.enterro) * 100, 0)} cm do chão.</p>
        <h2 id="m-tenda" style="margin-top:28px">Tenda de lanches</h2>
        <p>${metros(TENDA.lado)} × ${metros(TENDA.lado)}, parede de ${metros(TENDA.parede)} e ${metros(TENDA.cume)} no ponto mais alto. Lona nos quatro lados, com a frente abrindo para o portal. Mesa de ${metros(TENDA.mesa.largura)} × ${metros(TENDA.mesa.fundo)}.</p>
        <h2 id="m-sombrite" style="margin-top:28px">Sombrite</h2>
        <p>${num(SOM.largura, 1)} × ${num(SOM.fundo, 1)} m, ou <strong>${num(SOM.area, 0)} m²</strong> de tecido. São 4 pontaletes de ${metros(SOMBRITE.altura + SOMBRITE.enterro)}, com ${metros(SOMBRITE.enterro)} na terra. No meio, o pano desce até ${metros(SOM.meio)}.</p>
        <p style="margin-top:10px"><strong>4 refletores</strong>, um em cada pontalete, a ${metros(REFLETOR.altura)} do chão e virados para dentro. Sugestão: LED de ${REFLETOR.potencia} W, proteção IP65. Acendem no botão Noite.</p>
        <div class="aviso"><p><strong>Só 4 pontaletes não bastam na prática.</strong> Com vento de 60 km/h, um pano deste tamanho pode puxar a estrutura com perto de ${num(SOM.forcaVento / 9810, 0)} toneladas. Quem for montar precisa prever apoios no meio, cabos e estais, com a conta de um engenheiro.</p></div>`
    },
    ajustes() {
      return `<h2>Medidas do portal</h2><p>Mude um valor e o portal, o cálculo e a lista de compras se atualizam.</p>
        ${CAMPOS.map(([k, nome, min, max, passo, f]) => `<label class="campo"><span>${nome}</span><output>${f(S.params[k])}</output><input type="range" data-param="${k}" min="${min}" max="${max}" step="${passo}" value="${S.params[k]}"></label>`).join('')}
        <label class="linha"><input type="checkbox" data-param="reforco" ${S.params.reforco ? 'checked' : ''}><span>Usar travamento em X nas torres</span></label>
        <div class="par"><button class="botao" data-acao="padrao">Recomendado</button><button class="botao" data-acao="maquete">Igual à maquete</button></div>
        <p style="margin-top:10px">Na proporção da maquete a passagem fica com ${metros(MAQUETE.passagem)} de altura, e as pessoas precisam se abaixar. No recomendado, ela sobe para ${metros(PADRAO.passagem)}.</p>
        <h3>Barracas</h3><p>${metros(BARRACA.largura, 0)} × ${metros(BARRACA.fundo, 0)}, até ${BARRACA.pessoas} pessoas cada. Cabem até ${S.maxBarracas} no terreno.</p>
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

  // cartão do item clicado
  const cartao = $('#cartao')
  function mostrarCartao(item, aberta) {
    cartao.hidden = !item
    if (!item) return
    if (item.id) {
      // sem painel na tela, o cartão mostra a medida da peça
      const q = item, nome = q.bandeira ? `Bandeira ${q.nome}` : `${q.movel ? q.nome : TIPOS[q.tipo].nome} ${q.numero}`
      const tam = q.bandeira ? `${num(q.largura)} × ${num(q.altura)} m` : q.grande || metros(q.comprimento)
      cartao.innerHTML = `<button class="x" data-c="fechar" aria-label="Fechar cartão">×</button><h2>${nome}</h2><p><b>${tam}</b>${q.d ? `, Ø ${grossura(q.d)}` : ''}${q.enterrado ? `, com ${metros(q.enterrado)} na terra` : ''}</p>${q.funcao ? `<p>${q.funcao}</p>` : ''}`
      return
    }
    const [nome, texto] = CARTOES[item]
    cartao.innerHTML = `<button class="x" data-c="fechar" aria-label="Fechar cartão">×</button><h2>${nome}</h2><p>${texto}</p><div class="acoes">
      ${item === 'tenda' ? `<button class="botao forte" data-c="abrir" ${aberta ? 'disabled' : ''}>Abrir tenda</button><button class="botao forte" data-c="cerrar" ${aberta ? '' : 'disabled'}>Fechar tenda</button>` : ''}
      <button class="botao" data-c="medidas">Ver medidas</button></div>`
    cartao.dataset.item = item
  }
  cartao.addEventListener('click', e => {
    const c = e.target.closest('button')?.dataset.c, item = cartao.dataset.item
    if (c === 'fechar') { if (S.selecionada) acoes.selecionar(null); acoes.item(null) }
    if (c === 'abrir' || c === 'cerrar') acoes.tenda(c === 'abrir')
    if (c === 'medidas') { limpo(false); recolher(false); abrir('moveis'); alvo.scrollTop = $(`#m-${item}`).offsetTop - alvo.offsetTop - 16; acoes.item(null) }
  })

  const clima = document.querySelectorAll('[data-clima]')
  for (const b of clima) b.addEventListener('click', () => acoes.clima(b.dataset.clima))

  // sem informações: só a cena, as vistas e as setas
  const limpo = v => {
    document.body.classList.toggle('limpo', v)
    $('#limpar').setAttribute('aria-pressed', v)
    $('#limpar').textContent = v ? 'Mostrar informações' : 'Ocultar informações'
    acoes.limpo(v); acoes.redimensionar()
  }
  $('#limpar').addEventListener('click', () => limpo(!document.body.classList.contains('limpo')))

  // setas na tela: andam enquanto o dedo estiver em cima
  for (const b of document.querySelectorAll('[data-seta]')) {
    const solta = () => { b.classList.remove('ativa'); acoes.seta(b.dataset.seta, false) }
    b.addEventListener('pointerdown', e => { e.preventDefault(); b.setPointerCapture(e.pointerId); b.classList.add('ativa'); acoes.seta(b.dataset.seta, true) })
    for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(t, solta)
    b.addEventListener('contextmenu', e => e.preventDefault())
  }

  document.querySelectorAll('[data-vista]').forEach(b => b.addEventListener('click', () => acoes.vista(b.dataset.vista)))
  document.querySelectorAll('[data-ver]').forEach(i => i.addEventListener('change', () => acoes.ver(i.dataset.ver, i.checked)))
  $('#vento').addEventListener('input', e => acoes.vento(e.target.value / 100))

  return {
    clima(c) { for (const b of clima) b.setAttribute('aria-pressed', { dia: !c.noite, noite: c.noite, chuva: c.chuva }[b.dataset.clima]) },
    desenhar, abrir, cartao: mostrarCartao,
    iniciarRecolhido: () => recolher(true),
    get aba() { return aba },
    expandir: () => recolher(false),
    vistaAtiva(v) { document.querySelectorAll('[data-vista]').forEach(b => b.setAttribute('aria-pressed', b.dataset.vista === v)); document.querySelector(`[data-vista=${v}]`)?.scrollIntoView({ block: 'nearest', inline: 'center' }) },
    pronto() { $('#carga').classList.add('fora') },
  }
}

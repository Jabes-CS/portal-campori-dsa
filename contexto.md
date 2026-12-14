# Contexto do projeto

Leia este arquivo antes de continuar o trabalho. Decisões e motivos: `docs/adr/` (0001 portal, 0002 acampamento, 0003 clima, luz e nitidez, 0004 reorganização do acampamento).

## O que é

Visualização 3D do portal de acampamento dos clubes Duque de Caxias e Atalaias do Reino para o Campori DSA (Barretos, janeiro de 2027).

## Como rodar

```
npm install
npm run dev      # abre em http://localhost:5173
npm test         # confere medidas, contagem, cálculo e barracas
npm run build    # gera a pasta dist
```

Site publicado: https://portal-campori-dsa.vercel.app/ (atualiza a cada push na `main`).

O usuário prefere que o servidor local **não** fique rodando: ligar só para testar e desligar em seguida.

## Onde fica cada coisa

| Arquivo | Função |
|---|---|
| `src/modelo.js` | Medidas, peças, amarras, bandeiras, barracas e lista de compras |
| `src/calculo.js` | Pré-dimensionamento |
| `src/portal3d.js` | Madeiras, amarras azuis, rede e escadas laranja |
| `src/bandeiras.js` | Bandeiras e vento |
| `src/grama.js` | Grama com efeito de pelagem |
| `src/acampamento.js` | Desenho das barracas, cerca e pessoa de 1,70 m (posições em `layoutBarracas`, no `modelo.js`) |
| `src/moveis.js` | Medidas e peças da tenda, lixeira, sapateira e sombrite |
| `src/moveis3d.js` | Desenho 3D desses itens |
| `src/ambiente.js` | Céu, sol, chão, cova e árvores |
| `src/clima.js` | Dia, noite, chuva, refletores e sombra do sombrite |
| `src/cotas.js` | Linhas de medida |
| `src/ui.js`, `src/style.css` | Painel e botões |
| `src/main.js` | Câmera, cliques e laço de animação |
| `tools/bandeiras.mjs` | Gera as imagens das bandeiras |

## Contagem da maquete

8 pontaletes, 6 longarinas, 42 roliços de piso (10 + 22 + 10), 6 guarda-corpos, 4 travessas de pé, 12 degraus: **78 madeiras**. O reforço soma mais 8.

## Bandeiras, da esquerda para a direita de quem olha

Duque de Caxias, São Paulo, **Brasil (centro)**, Desbravadores, Atalaias do Reino.

## Feito

- [x] Portal 3D com clique em cada madeira
- [x] Parte enterrada visível
- [x] Cálculo e lista de compras
- [x] Cinco bandeiras com vento regulável
- [x] Grama com efeito de pelagem
- [x] Terreno de 29 × 17,5 m com 28 barracas de 3 × 3 m só nas laterais, 15 à esquerda e 13 à direita (até 168 pessoas)
- [x] Meio livre para a formatura; tenda, lixeira e duas sapateiras no fundo
- [x] Versão para celular
- [x] Andar pelo acampamento: setas na tela no celular, setas do teclado (ou WASD) no computador, sem atravessar barracas
- [x] Botão que oculta as informações e deixa só a cena
- [x] Tenda de lanches de 3 × 3 m que abre e fecha
- [x] Lixeira dupla e duas sapateiras com varal, com lista de corte
- [x] Sombrite com 4 pontaletes nas pontas
- [x] Lixeira e sapateira com medidas na cena e clique em cada peça
- [x] 4 refletores nos pontaletes do sombrite, acesos à noite
- [x] Botões de dia, noite e chuva
- [x] Imagem mais nítida: resolução preservada, sombra lisa, texturas e árvores novas

## A fazer

- [ ] Confirmar com o usuário: passagem de 2,05 m, travamentos em X e tamanho das bandeiras
- [ ] Confirmar a contagem de peças da parte de trás, pouco visível na foto
- [ ] Conferir o regulamento do Campori para portais
- [ ] Confirmar tipo de solo, vento e se é permitido perfurar o chão
- [ ] Validação por engenheiro, com ART
- [ ] Confirmar com o usuário: corredores de 85 cm entre as barracas e 6 pessoas por barraca
- [ ] Sombrite: definir com quem vai montar os apoios no meio e os estais (só 4 pontaletes não seguram o vento)
- [ ] Refletores: confirmar potência e de onde virá a energia
- [ ] Sapateiras: são 2 de 48 pares (96); para 168 pessoas seriam 4 iguais

## Skills

| Skill | Finalidade | Situação |
|---|---|---|
| `superpowers:using-superpowers` | Orienta a escolha das outras skills | Carregada no início |
| `superpowers:brainstorming` | Organizar requisitos antes de construir | Consultada. A etapa de aprovação foi pulada porque o pedido era ver o resultado rápido |
| `superpowers:systematic-debugging` | Achar a causa de um defeito antes de corrigir | Para usar quando surgir erro |
| `frontend-design` | Refinar o visual do painel | Para usar em ajustes de interface |
| `accessibility-audit` | Conferir contraste, teclado e leitor de tela | Para usar antes de divulgar |
| `vercel:deploy` | Publicar o site | Não foi necessária: a Vercel publica sozinha a cada push |

O Higgsfield não foi usado: as bandeiras têm texto e brasão, que IA de imagem costuma deformar.

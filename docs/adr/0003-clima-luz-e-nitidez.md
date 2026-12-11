# ADR 0003: Dia, noite, chuva, refletores e nitidez

- **Data:** 2026-12-11
- **Estado:** aceito, aberto a ajustes

## Contexto

O usuário achou a imagem pixelada e pediu medidas clicáveis na lixeira e na sapateira, 4 refletores nos pontaletes do sombrite e botões de sol, lua e chuva.

## Causas da imagem pixelada

1. O site baixava a resolução sozinho quando a placa de vídeo ficava lenta.
2. A sombra do sombrite era pontilhada, para imitar meia-sombra.

## Decisões

1. **Nitidez primeiro.** Em placa lenta, o site tira fios de grama e detalhe de sombra antes de mexer na resolução. A resolução cai no máximo 15%.
2. **Sombra do sombrite calculada na conta da luz**, em `src/clima.js`, sem pontilhado.
3. **Sombras refeitas só quando algo muda.** Isso libera a placa para desenhar em resolução maior.
4. **Refletores calculados nos materiais**, sem usar as luzes do Three.js. Acender não trava a tela. Em troca, a luz deles não projeta sombra.
5. **Sol e lua se alternam; a chuva se soma a qualquer um dos dois.**
6. **Cada bambu, saco, corda e par de sapatos é clicável** e tem ficha com tamanho, diâmetro, altura e função.

## Limites

- `src/clima.js` altera trechos internos do Three.js. Ao atualizar a biblioteca, conferir o console: aparece "Trecho de shader mudou" se algo deixar de casar.
- A potência de 100 W é sugestão. Número, altura e instalação elétrica dependem de quem for montar.
- O peso das peças é estimado: 800 kg/m³ para madeira e 450 kg/m³ para bambu.

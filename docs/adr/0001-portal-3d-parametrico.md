# ADR 0001: Portal 3D paramétrico em Three.js

- **Data:** 2026-12-10
- **Estado:** aceito para a primeira versão, aberto a ajustes

## Contexto

O clube precisa ver o portal do acampamento (Campori DSA, Barretos, janeiro de 2027) antes de montar: tamanho de cada madeira, quanto fica enterrado, posição das bandeiras e encaixe no terreno de 29 × 17,5 m. A referência é uma maquete (`imagens/referencia-portal.png`). O portal pode ter no máximo 3 m de altura e o vão central não pode ter apoio no meio.

## Decisões

1. **Vite + Three.js, sem framework.** É um site estático em HTML, CSS e JavaScript, que a Vercel publica sem configuração.
2. **Modelo separado do desenho.** `src/modelo.js` gera a lista de peças só com números. O 3D, o cálculo e a lista de compras leem essa mesma lista, então nunca divergem.
3. **Quantidade de madeiras igual à maquete:** 78.
4. **Passagem mais alta que na maquete.** Na proporção original, com 3 m de altura total, a passagem teria cerca de 1,50 m. Foi elevada para 2,05 m. O botão "Igual à maquete" mostra a proporção original.
5. **Pontalete de 3,95 m: 2,95 m acima do chão e 1,00 m enterrado.** Sai de uma peça comercial de 4 m. Com 50 cm enterrados, a conta só aguenta vento de cerca de 50 km/h.
6. **8 travamentos em X (reforço).** Não existem na maquete. Sem eles, o enterro necessário passa de 1 m. Podem ser desligados em Ajustes.
7. **Piso apenas decorativo.** O cálculo considera uma pessoa durante a montagem, não público.
8. **Bandeiras desenhadas em código**, e não por IA de imagem, para que textos e brasões saiam corretos. A do Duque de Caxias vem do PDF original. O logo da Atalaias foi recuperado da foto.
9. **Grama com a técnica do PlushTile** (tufos, raiz escura, brilho de pelo, abertura no cursor), reescrita para o Three.js. O componente original não foi copiado para o projeto.

## Medidas adotadas

| Item | Medida |
|---|---|
| Largura total | 5,84 m |
| Vão entre eixos das torres | 3,00 m (2,72 m livres) |
| Torre | 1,20 × 1,20 m entre eixos |
| Altura livre | 2,05 m |
| Altura total | 2,95 m |
| Pontalete | Ø 14 cm, 3,95 m |
| Longarina | Ø 12 cm |

## Premissas do cálculo

Estão em `src/calculo.js`, no objeto `HIP`: eucalipto C30, 800 kg/m³, vento básico de 40 m/s (105 km/h de projeto após os fatores), solo argiloso, cova de 30 cm com terra socada. Referências: NBR 7190, NBR 6123 e IBC 1807.3.

É um pré-dimensionamento. Um engenheiro precisa validar madeira, solo, vento local e as regras do evento, e emitir ART.

## Consequências

- Mudar uma medida atualiza tudo de uma vez.
- A qualidade gráfica cai sozinha em computadores lentos.
- Os valores de vento e solo são estimativas até haver confirmação do local.

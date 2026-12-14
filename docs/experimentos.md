# O que uma única jogada muda

## 1. A promoção que desperdiça a vitória

Cole esta FEN no tabuleiro ou abra o exemplo de peão.

```text
8/5P1k/8/7K/8/8/8/8 w - - 0 1
```

O rei branco em h5 controla g6 e h6. Depois de f8=D, a dama cobre g7, g8
e h8. O rei em h7 está sem casas e fora de xeque. É afogamento. Com f8=T,
g7 fica disponível. O rei escapa momentaneamente e a torre tem força
suficiente para concluir o mate. Uma linha ótima em notação de origem e
destino, com a letra r indicando a promoção a torre, é

```text
f7f8r h7g7  f8f1 g7h7  f1f7 h7h8  h5g5 h8g8  g5g6 g8h8  f7f8
```

O filtro do censo exige que promover a torre seja a **única** jogada que
vence, incluindo na comparação qualquer movimento do rei. Foram seis casos
com o peão branco avançando para a oitava fileira, em três pares espelhados.
Em todos eles, a promoção a dama afoga o rei imediatamente. Dois casos têm
distância 11 e quatro têm distância 13. [As seis posições](../dados/censo.json)

## 2. Quando a obrigação de jogar custa a vitória

Para cada arranjo válido com ambos os turnos, o segundo experimento compara
duas consultas. As casas permanecem fixas. O único parâmetro que muda é a vez.

| Final | Vitória nos dois turnos | Empate nos dois | Só ganha com brancas na vez | Só ganha com pretas na vez |
|---|---:|---:|---:|---:|
| KQK | 143.636 | 0 | 872 | 0 |
| KRK | 164.972 | 0 | 10.196 | 0 |
| KBNK | 9.185.408 | 53.320 | 1.636.776 | 0 |
| KBBK | 2.236.384 | 520 | 267.224 | 0 |
| KNNK | 0 | 5.749.036 | 616 | 0 |
| KPK | 97.338 | 38.208 | 27.622 | 160 |

Por exemplo, em `8/8/8/k7/8/K7/1P6/8 w`, as quatro jogadas brancas
empatam. Trocar w por b obriga o rei preto a sair de a5. O lance que resiste
mais é a5–b5, com 45 meios-lances até o mate após a jogada. As outras saídas
deixam 43 e 41. A posição inicial com a vez das pretas tem distância 46.

Esse é um caso de zugzwang recíproco. O resultado piora para o lado que
precisa jogar. A última coluna conta essa inversão entre vitória e empate,
sem contar mudanças que só afetam o tempo até o mate.
[Programa](../experimentos/vez.js) · [Resultados](../dados/vez.json)

## 3. Dois cavalos conseguem dar mate?

Há 120 posições de mate com as pretas na vez e 616 posições em que as brancas
podem dar mate em uma. Dessas 616, em 600 existe uma única jogada vencedora.
O censo não encontrou vitória forçada mais longa com esse material. Ainda
assim, em 1.320 posições empatadas com as pretas na vez há pelo menos uma
escolha que permite mate na próxima jogada. Isso separa a existência de uma
posição de mate da capacidade de forçá-la a partir de uma posição arbitrária.

## 4. Como conferir

1. `node --test` testa geometria, FEN, promoções, captura, avanço duplo,
   oposição e percursos completos a partir dos máximos dos seis finais.
2. `node experimentos/medir.js` constrói as tabelas e faz uma verificação
   no sentido dos lances. Para cada representante, reavalia todos os sucessores
   e reconstrói a distância mínima ou máxima. Nos finais sem peão confere
   também as oito simetrias. Os dois caminhos compartilham a geometria.
3. `node experimentos/vez.js` compara os turnos. Os arquivos gerados são
   determinísticos. Use `git diff -- dados` para verificar a reprodução.
4. A checagem opcional abaixo compara o conjunto de lances legais e a presença
   de xeque com outra implementação. A amostra fixa tem mil casos por final.
   A checagem externa cobre os movimentos, enquanto a recorrência verifica
   as distâncias.

```sh
python -m pip install chess==1.11.2
python experimentos/conferir.py
```

Na versão 1.0, as 6.000 comparações com python-chess coincidiram. A conferência
histórica comparou também os histogramas de vitória de KQK, KBNK e KBBK com
as contagens publicadas por Edwards. Para brancas na vez, mate em n corresponde
a DTM 2n − 1. Para pretas na vez, derrota em n corresponde a DTM 2n. As
127 contagens de vitória por distância coincidiram, incluindo os mates já
consumados. As contagens de empate das brancas na fonte histórica diferem das
deste censo. O Atlas exige que todas as peças estejam em casas distintas e
mantém seu próprio universo de posições. A comparação histórica se restringe
às vitórias. [Tabela de 1994](https://groups.google.com/g/rec.games.chess/c/MOxyPAT7lBk)

# Atlas de mates

**Uma dama empata. Uma torre ganha.** Na posição inicial do Atlas, o peão
branco está a uma casa da promoção. Troque-o por uma dama e o rei preto fica
afogado. Escolha a torre e as brancas forçam o mate em seis lances.

[**Jogar no navegador**](https://luisplacco.github.io/atlas-de-mates/) · [Baixar para jogar offline](https://github.com/luisplacco/atlas-de-mates/releases/latest/download/atlas.html) · [Método](docs/metodo.md) · [Experimentos](docs/experimentos.md) · [Dados](dados/)

Abra o tabuleiro online ou baixe `atlas.html` e abra o arquivo num navegador moderno. O motor roda
localmente, inclusive sem conexão. O primeiro cálculo de cada final pode levar
alguns segundos. Para jogar, clique na peça e na casa de destino. Use **Ocultar
avaliação** para resolver por conta própria ou **Jogar melhor lance** para seguir
uma linha ótima.

## Treinar contra a melhor defesa

Em **Treinar**, resolva 12 desafios de mate em um a sete lances. Cada abertura
tem uma única jogada que mantém a distância mínima. O motor joga de pretas e
resiste pelo maior tempo possível. Se uma tentativa empatar ou alongar o mate,
o tabuleiro conserva a posição para outra tentativa. **Dica de peça** indica
a casa de origem. **Voltar** desfaz a jogada e a resposta do motor.

Os [testes de treino](test/treino.test.js) conferem a primeira jogada única,
aceitam todas as continuações de mesma distância nas posições percorridas e
seguem uma linha ótima até o xeque-mate de cada desafio.

## Um tabuleiro, dois resultados

Abra **Mapa do rei → Explorar oposição de reis**. Mantenha o rei branco em a3,
o peão em b2 e o rei preto em a5. Com as brancas na vez, a partida empata.
Agora abra o mapa novamente, selecione **Trocar a vez** e clique em a5.
As brancas passam a ter mate forçado em 23 lances.

O mapa calcula o resultado para cada casa do rei preto, fixando as outras peças.
No censo de rei e peão, 160 configurações apresentam essa inversão. O estudo
inclui as posições refletidas e conta apenas os arranjos válidos nos dois turnos.

## Seis finais, 44.188.420 posições

Cada posição inclui as casas das peças e a vez de jogar. O motor enumera
representantes por simetria e recompõe os totais físicos. A coluna de mate
mais longo considera posições vencedoras com as brancas na vez.

| Material branco contra rei | Posições nos dois turnos | Mate mais longo | Posições nesse máximo com brancas na vez |
|---|---:|---:|---:|
| Dama e rei | 368.452 | 10 | 8 |
| Torre e rei | 399.112 | 16 | 916 |
| Bispo, cavalo e rei | 24.536.088 | 33 | 1.104 |
| Dois bispos de cores opostas e rei | 5.973.472 | 19 | 120 |
| Dois cavalos e rei | 12.579.944 | 1 | 616 |
| Peão e rei | 331.352 | 28 | 6 |

Duas distinções importam. A distância mede o caminho mais curto até o mate
contra a defesa que mais resiste. E o censo usa critérios locais de legalidade,
sem reconstruir partidas desde a posição inicial. A regra dos 50 lances e o
histórico de repetições ficam fora do modelo. [Convenções e limites](docs/metodo.md)

## Usar no terminal

Node.js 22 ou mais recente. Motor, experimentos e tabuleiro usam a biblioteca
padrão. Na raiz do projeto:

```sh
node cli.js "8/5P1k/8/7K/8/8/8/8 w - - 0 1"
node --test
node web/gerar.js
```

O primeiro comando imprime os lances legais. O asterisco marca as opções
ótimas. DTM é a distância até o mate em meios-lances, com cada jogada individual
valendo uma unidade. O comando de geração cria `dist/atlas.html`.

## Reproduzir os experimentos

```sh
node experimentos/medir.js
node experimentos/vez.js
```

O primeiro comando verifica a recorrência em cada estado representado,
confere as simetrias dos finais sem peão e gera [censo.json](dados/censo.json).
É a parte mais demorada. O segundo compara a vez de jogar e grava
[vez.json](dados/vez.json). O roteiro inclui uma verificação independente
dos movimentos em 6.000 posições usando python-chess.
[Como conferir os resultados](docs/experimentos.md)

## Referências

- Ken Thompson, *Retrograde Analysis of Certain Endgames*, ICCA Journal, 1986. [Artigo](https://doi.org/10.3233/ICG-1986-9302)
- Steven J. Edwards, contagens por distância publicadas em 1994. [Endgame tablebase position count summaries](https://groups.google.com/g/rec.games.chess/c/MOxyPAT7lBk)
- FIDE, artigos 3 e 5 sobre movimento das peças e término da partida. [Laws of Chess](https://handbook.fide.com/chapter/E012023)

[Licença MIT](LICENSE)

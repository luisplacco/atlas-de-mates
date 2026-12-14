# Censo de finais

Execute `node experimentos/medir.js` na raiz. O programa grava o JSON ao concluir
a verificação de todos os estados representados. Cada chave de histograma é uma
distância em meios-lances até o mate. O valor zero identifica um mate na posição
atual. Os empates ficam em campo próprio. As contagens incluem a vez de jogar.

- `unicaVitoria` conta posições das brancas com exatamente um lance que mantém
  a vitória, independentemente da duração.
- `defesaCritica` conta posições empatadas das pretas em que pelo menos um lance
  entrega uma vitória forçada às brancas.
- `afogamentos` conta posições sem xeque e sem lance para as pretas.
- `torres` reúne os finais de peão em que promover a torre é a única vitória
  e promover a dama empata.

Os totais são reconstruídos com os pesos das simetrias. Os exemplos em FEN
indicam uma posição que alcança a maior distância de cada grupo.

O segundo experimento, `node experimentos/vez.js`, gera `vez.json`. As categorias
são do ponto de vista das brancas. `ganhaSePassar` significa que a configuração
só é vencedora com a vez das pretas. Passar a vez é um contrafactual do estudo,
uma comparação entre duas posições distintas.

# Resolver uma partida a partir do fim

Um motor de busca pode perguntar qual lance parece promissor na posição atual.
Neste universo pequeno, dá para fazer outra pergunta. Quais posições levam
obrigatoriamente a um mate que já conhecemos?

## O grafo

Uma posição é um vértice. Cada jogada legal aponta para um sucessor com a
vez trocada. As pretas têm apenas o rei, por isso a vitória é sempre das
brancas. A tabela registra a distância em meios-lances até o mate, ou DTM
(*distance to mate*).

| Situação | Distância |
|---|---|
| Pretas em xeque, sem lance | 0 |
| Brancas jogam e há continuação vencedora | 1 + menor distância finita dos filhos |
| Pretas jogam, há lances e todos perdem | 1 + maior distância dos filhos |
| Afogamento ou possibilidade de evitar a derrota para sempre | Empate |

O [gerador](../motor/tabela.js) começa com os mates. A fila percorre as
distâncias em ordem crescente. Na vez das brancas basta descobrir a primeira
continuação vencedora. Na vez das pretas, um contador guarda quantas defesas
ainda podem escapar. A última a ser eliminada determina a distância.

Um ciclo sem saída forçada para o mate fica sem marca de vitória. Nas posições
restantes das brancas, nenhuma jogada alcança a região vencedora. Nas das
pretas, há uma saída para fora dessa região ou a partida já empatou. Isso dá
uma estratégia de empate mesmo quando o grafo contém ciclos.

O valor interno −2 significa posição descartada. O valor −1 representa um
estado ainda sem prova de vitória durante o cálculo e um empate ao término.
Os valores de zero em diante cabem em um inteiro de oito bits com sinal
para os seis finais medidos. O máximo observado foi 66 meios-lances.

## Como a fila volta no tempo

Para recuperar um pai em que as brancas jogaram, o motor desloca uma peça
branca no sentido inverso, respeita bloqueios e verifica se o pai existe na
tabela. Para recuperar um pai em que as pretas jogaram, o motor procura a
casa anterior do rei preto. Uma captura legal de uma peça branca deixa só
reis, rei e bispo contra rei ou rei e cavalo contra rei. Cada uma dessas
saídas garante o empate. Ela entra na contagem de defesas e fica fora da fila.

O caso do peão exige mais cuidado. Uma promoção a dama ou torre consulta a
tabela do novo material. Se a continuação tem distância d, a posição antes da
promoção entra como candidata na camada d + 1. Inserir todas as promoções no
início da fila poderia esconder um mate mais curto. Promoções a bispo ou cavalo
deixam material insuficiente. A marcha dupla a partir da segunda fileira também
precisa da casa intermediária livre.

## Como cabem milhões de posições

Para os finais sem peão, uma rotação ou reflexão leva o rei preto a uma de dez
casas. A mesma transformação atua em todas as peças. Um rei no triângulo tem
quatro ou oito imagens distintas. O motor escolhe a transformação olhando
apenas o rei preto e conserva os dois arranjos espelhados das outras peças
quando há empate na diagonal.

Para cada possível deslocamento do rei preto, a geometria registra a
transformação inversa. Se duas fugas diferentes chegam a estados equivalentes,
as duas precisam decrementar o contador de defesas. Perder essa multiplicidade
mudaria o resultado. [Geometria e simetrias](../motor/geometria.js)

Dois bispos ou dois cavalos recebem índices separados durante o cálculo.
A contagem física divide o peso por dois para eliminar a troca dos rótulos.
Com peão, a direção do movimento importa. O motor guarda todas as casas sem
redução geométrica.

Para quatro peças há 2 × 10 × 64³ = 5.242.880 índices, incluindo posições
inválidas. A tabela de distâncias ocupa 5 MiB. A fila e os contadores de
defesas usam mais 22,5 MiB durante a construção. A execução também precisa
de memória para o ambiente JavaScript, geometria e eventuais tabelas já
calculadas. Os predecessores são gerados sob demanda.

## Limites do modelo

- As brancas têm o material indicado e as pretas, apenas o rei. Em KBBK os
  bispos estão em cores opostas. O peão branco ocupa as fileiras 2 a 7.
- As casas são distintas, os reis ficam separados e o lado que acabou de
  jogar não pode ter deixado o próprio rei em xeque. O censo é local. Uma
  verificação histórica de alcançabilidade exigiria considerar jogadas anteriores.
- O leitor FEN aceita o tabuleiro e o turno ou os seis campos, com roque e
  en passant marcados por hífen. Ao exportar, os relógios voltam a 0 e 1.
- A análise ignora contadores de lances e repetições. É uma medida teórica de
  distância ao mate. DTM e a distância até uma captura ou avanço de peão são
  métricas diferentes.
- **Outra posição** sorteia índices válidos da tabela reduzida, excluindo mates
  já consumados. Essa distribuição difere da frequência de posições em partidas.

A abordagem segue o princípio de análise retrógrada descrito por Ken Thompson.
[Artigo de 1986](https://pdos.csail.mit.edu/~rsc/thompson86endgame.pdf)

import { analisar } from "./partida.js";

// Cada posição inicial tem uma única jogada que preserva o mate mais curto.
export const desafios = [
  { fen: "8/8/8/8/1N6/1KN5/8/k7 w", mate: 1 },
  { fen: "8/8/7Q/8/2K5/8/8/1k6 w", mate: 2 },
  { fen: "6Q1/8/8/8/3K4/8/2k5/8 w", mate: 3 },
  { fen: "8/8/8/8/3K3R/8/8/2k5 w", mate: 3 },
  { fen: "8/8/8/8/8/1K5B/8/k3B3 w", mate: 3 },
  { fen: "8/4B3/8/8/8/1K6/8/1k1N4 w", mate: 3 },
  { fen: "8/5R2/8/8/8/8/8/1k1K4 w", mate: 4 },
  { fen: "8/5B2/8/6B1/3K4/8/8/1k6 w", mate: 4 },
  { fen: "8/8/8/8/1B6/8/8/1k1KN3 w", mate: 5 },
  { fen: "7k/8/P7/6K1/8/8/8/8 w", mate: 5 },
  { fen: "8/5P1k/8/7K/8/8/8/8 w", mate: 6 },
  { fen: "8/8/7P/4K3/8/6k1/8/8 w", mate: 7 }
];

export function tentar(pos, uci, tabelas) {
  if (pos.vez !== "w") throw new Error("O treino começa com uma jogada das brancas.");
  const { opcoes } = analisar(pos, tabelas);
  const lance = opcoes.find(l => l.uci === uci);
  if (!lance) throw new Error("Lance inválido.");
  if (!lance.otimo) {
    const extras = (lance.dtm - opcoes[0].dtm) / 2;
    const motivo = lance.dtm < 0
      ? "A defesa consegue empatar."
      : "Esse lance ainda vence, mas exige mais " + extras + (extras === 1 ? " lance." : " lances.");
    return { erro: motivo, linha: [] };
  }
  if (lance.dtm === 0) return { linha: [lance] };
  const defesa = analisar(lance.filho, tabelas).opcoes[0];
  return { linha: [lance, defesa] };
}

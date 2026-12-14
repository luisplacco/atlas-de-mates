// Uma amostra determinística de estados físicos, com reflexões e rotações.
import { casas, simetrias } from "../motor/geometria.js";
import { emXeque, fen, lances, lerFen } from "../motor/partida.js";
import { decodificar, finais, formato } from "../motor/tabela.js";

let semente = 20261214;
function sortear(n) {
  semente = (Math.imul(1664525, semente) + 1013904223) >>> 0;
  return Math.floor(semente * n / 2 ** 32);
}

for (const final of finais) {
  const tabela = formato(final);
  let quantidade = 0;
  while (quantidade < 1000) {
    const p = decodificar(tabela, sortear(tabela.lado * 2));
    const mapa = final === "KPK" ? casas : simetrias[sortear(8)];
    if (new Set([p.branco, p.preto, p.a, p.b]).size !== 4) continue;
    const texto = fen({ ...p, branco: mapa[p.branco], preto: mapa[p.preto],
      a: mapa[p.a], b: p.b < 0 ? -1 : mapa[p.b] });
    let pos;
    try {
      pos = lerFen(texto);
    } catch {
      continue;
    }
    const jogadas = lances(pos).map(l => l.uci).sort();
    console.log(JSON.stringify({ fen: texto, xeque: emXeque(pos), jogadas }));
    quantidade++;
  }
}

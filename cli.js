import { gerar } from "./motor/tabela.js";
import { analisar, lerFen } from "./motor/partida.js";

try {
  const pos = lerFen(process.argv.slice(2).join(" ") || "8/8/8/8/8/2N5/8/k1K1N3 w - - 0 1");
  const tabelas = new Map();
  gerar(pos.final, undefined, tabelas);
  const { dtm, opcoes } = analisar(pos, tabelas);
  console.log(pos.final, dtm < 0 ? "empate" : "DTM " + dtm);
  for (const lance of opcoes) {
    console.log(lance.otimo ? "*" : " ", lance.uci, lance.dtm < 0 ? "empate" : "DTM " + lance.dtm);
  }
} catch (erro) {
  console.error(erro.message);
  process.exitCode = 1;
}

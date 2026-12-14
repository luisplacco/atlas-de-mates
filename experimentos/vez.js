// Mantém as mesmas casas e compara só as configurações válidas nos dois turnos.
import { writeFileSync } from "node:fs";
import { finais, gerar, decodificar, ILEGAL, pesoFisico } from "../motor/tabela.js";
import { fen } from "../motor/partida.js";

const resumo = {};
for (const final of finais) {
  const tabela = gerar(final);
  const linha = { pares: 0, ganhaNosDois: 0, empataNosDois: 0, ganhaSeComecar: 0,
    ganhaSePassar: 0, exemplo: null };
  for (let i = 0; i < tabela.lado; i++) {
    const w = tabela.dtm[i], b = tabela.dtm[tabela.lado + i];
    if (w === ILEGAL || b === ILEGAL) continue;
    const peso = pesoFisico(tabela, i);
    linha.pares += peso;
    if (w >= 0 && b >= 0) linha.ganhaNosDois += peso;
    else if (w < 0 && b < 0) linha.empataNosDois += peso;
    else if (w >= 0) linha.ganhaSeComecar += peso;
    else {
      linha.ganhaSePassar += peso;
      if (linha.exemplo === null) linha.exemplo = fen(decodificar(tabela, i));
    }
  }
  resumo[final] = linha;
  console.log(final, linha);
}
writeFileSync(new URL("../dados/vez.json", import.meta.url), JSON.stringify(resumo, null, 2) + "\n");

import { writeFileSync } from "node:fs";
import { gerar, finais, decodificar, ILEGAL, EMPATE, pesoFisico } from "../motor/tabela.js";
import { simetrias } from "../motor/geometria.js";
import { consultar, emXeque, fen, lances } from "../motor/partida.js";

const resultados = {};
const torres = [];
const cache = new Map();

function conferir(pos, d, resumo, peso) {
  // Calcula todos os sucessores no sentido normal, inclusive capturas e promoções.
  const opcoes = lances(pos);
  const defende = pos.vez === "b";
  let melhor = defende ? -1 : Infinity;
  let vencedores = 0, torre = false, damaEmpata = false;
  for (const lance of opcoes) {
    const valor = consultar(lance.filho, cache);
    const custo = valor === EMPATE ? Infinity : valor + 1;
    melhor = defende ? Math.max(melhor, custo) : Math.min(melhor, custo);
    if (valor >= 0) vencedores++;
    if (lance.promocao === "R" && valor >= 0) torre = true;
    if (lance.promocao === "Q" && valor === EMPATE) damaEmpata = true;
  }
  if (!opcoes.length) melhor = defende && emXeque(pos) ? 0 : Infinity;
  const esperado = melhor === Infinity ? EMPATE : melhor;
  if (d !== esperado) throw new Error(fen(pos) + ": tabela " + d + ", esperado " + esperado);
  if (!defende && vencedores === 1) {
    resumo.unicaVitoria += peso;
    if (torre && damaEmpata) torres.push(fen(pos));
  }
  if (defende && d === EMPATE && vencedores > 0) resumo.defesaCritica += peso;
  if (defende && d === EMPATE && !opcoes.length) resumo.afogamentos += peso;
  if (pos.final !== "KPK") {
    for (const mapa of simetrias) {
      const copia = { ...pos, branco: mapa[pos.branco], preto: mapa[pos.preto],
        a: mapa[pos.a], b: pos.b < 0 ? -1 : mapa[pos.b] };
      if (consultar(copia, cache) !== d) throw new Error("Simetria divergente: " + fen(pos));
    }
  }
}

for (const final of finais) {
  const tabela = gerar(final, undefined, cache);
  const material = {};
  for (const vez of ["w", "b"]) {
    const resumo = { legais: 0, empates: 0, maximo: -1, exemplo: "", unicaVitoria: 0,
      defesaCritica: 0, afogamentos: 0, histograma: {} };
    for (let local = 0; local < tabela.lado; local++) {
      const id = local + (vez === "b" ? tabela.lado : 0);
      const d = tabela.dtm[id];
      if (d === ILEGAL) continue;
      const pos = decodificar(tabela, id);
      const peso = pesoFisico(tabela, local);
      resumo.legais += peso;
      if (d === EMPATE) resumo.empates += peso;
      else resumo.histograma[d] = (resumo.histograma[d] ?? 0) + peso;
      if (d > resumo.maximo) {
        resumo.maximo = d;
        resumo.exemplo = fen(pos);
      }
      conferir(pos, d, resumo, peso);
    }
    material[vez] = resumo;
    console.log(final, vez, resumo.legais, resumo.empates, resumo.maximo);
  }
  resultados[final] = material;
  if (!["KQK", "KRK"].includes(final)) cache.delete(final);
}

const dados = { resultados, torres };
writeFileSync(new URL("../dados/censo.json", import.meta.url), JSON.stringify(dados, null, 2) + "\n");

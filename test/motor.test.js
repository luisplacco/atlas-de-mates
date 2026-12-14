import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { analisar, consultar, emXeque, fen, lances, lerFen } from "../motor/partida.js";
import { EMPATE, gerar, indice, decodificar, finais } from "../motor/tabela.js";
import { mapaRei, pesos, triangulo } from "../motor/geometria.js";

const censo = JSON.parse(readFileSync(new URL("../dados/censo.json", import.meta.url)));
const tabelas = new Map();
const peao = "8/5P1k/8/7K/8/8/8/8 w";
const maior = { KQK: 19, KRK: 31, KPK: 55, KBBK: 37, KBNK: 65, KNNK: 1 };

test("as transformações do rei preto têm inversa e cobrem o tabuleiro", () => {
  assert.equal(triangulo.length, 10);
  assert.equal(pesos.reduce((a, b) => a + b), 64);
  for (const [s, t] of mapaRei.entries()) {
    assert.equal(t.mapa[s], triangulo[t.indice]);
    for (let i = 0; i < 64; i++) assert.equal(t.inversa[t.mapa[i]], i);
  }
});

test("FEN valida turno, peças, fileiras e posição dos reis", () => {
  assert.equal(fen(lerFen(peao)), peao + " - - 0 1");
  const invalidas = [
    "8/8/8/8/8/8/8/KkQ5 w", "8/8/8/8/8/8/8/KQ5k w",
    "8/8/8/8/8/8/8/KP5k w", "8/8/8/8/8/8/8/KBB4k z",
    "8/8/8/8/8/8/8/KB1B3k w", "8/8/8/8/8/8/8/8 b", "8/8/8/8 w",
    peao + " K - 0 1", peao + " - f6 0 1", "8/8/8/8/8/8/8/KR4k b"
  ];
  for (const f of invalidas) assert.throws(() => lerFen(f), Error, f);
});

test("avanço duplo exige casa intermediária desocupada", () => {
  const opcoes = f => lances(lerFen(f)).map(l => l.uci);
  assert.ok(opcoes("7k/8/8/8/8/8/P7/K7 w").includes("a2a4"));
  assert.ok(!opcoes("7k/8/8/8/8/K7/P7/8 w").some(x => x.startsWith("a2")));
  assert.ok(!opcoes("7k/8/8/8/K7/8/P7/8 w").includes("a2a4"));
});

test("a captura de uma dama desprotegida é uma saída para o empate", () => {
  gerar("KQK", undefined, tabelas);
  const pos = lerFen("k7/1Q6/8/8/8/8/8/7K b");
  const r = analisar(pos, tabelas);
  assert.equal(r.dtm, EMPATE);
  assert.equal(r.opcoes[0].uci, "a8b7");
  assert.equal(r.opcoes[0].filho, null);
  assert.ok(!lances(lerFen("k7/1Q6/2K5/8/8/8/8/8 b")).length);
});

test("nas seis posições do censo só a torre ganha e a dama afoga", () => {
  gerar("KPK", undefined, tabelas);
  assert.equal(censo.torres.length, 6);
  for (const texto of censo.torres) {
    const { opcoes } = analisar(lerFen(texto), tabelas);
    assert.deepEqual(opcoes.filter(l => l.dtm >= 0).map(l => l.promocao), ["R"]);
    const dama = opcoes.find(l => l.promocao === "Q").filho;
    assert.equal(emXeque(dama), false);
    assert.equal(lances(dama).length, 0);
  }
});

for (const final of finais) {
  test(final + " reproduz os máximos e chega ao mate com jogo perfeito", () => {
    const t = gerar(final, undefined, tabelas);
    const grupo = censo.resultados[final];
    assert.equal(grupo.w.maximo, maior[final]);
    for (const turno of ["w", "b"]) {
      const linha = grupo[turno];
      let p = lerFen(linha.exemplo);
      const id = indice(t, p);
      assert.equal(indice(t, decodificar(t, id)), id);
      for (let d = linha.maximo; d > 0; d--) {
        const { dtm, opcoes } = analisar(p, tabelas);
        assert.equal(dtm, d);
        assert.ok(opcoes[0].otimo);
        assert.equal(opcoes[0].dtm, d - 1);
        p = opcoes[0].filho;
      }
      assert.equal(consultar(p, tabelas), 0);
      assert.ok(emXeque(p));
      assert.equal(lances(p).length, 0);
    }
    if (t.dupla) tabelas.delete(final);
  });
}

test("o histograma fecha com os totais por posição e turno", () => {
  let total = 0;
  for (const grupo of Object.values(censo.resultados)) {
    for (const [turno, linha] of Object.entries(grupo)) {
      let vitorias = 0;
      for (const [d, quantidade] of Object.entries(linha.histograma)) {
        assert.equal(Number(d) % 2, turno === "w" ? 1 : 0);
        vitorias += quantidade;
      }
      assert.equal(linha.legais, vitorias + linha.empates);
      total += linha.legais;
    }
  }
  assert.equal(total, 44_188_420);
  assert.equal(censo.resultados.KBNK.w.histograma[65], 1104);
  assert.equal(censo.resultados.KBBK.w.histograma[37], 120);
  assert.equal(censo.resultados.KQK.b.histograma[0], 364);
});

test("a oposição pode inverter o resultado sem mover nenhuma peça", () => {
  gerar("KPK", undefined, tabelas);
  const pos = lerFen("8/8/8/k7/8/K7/1P6/8 w");
  assert.equal(consultar(pos, tabelas), EMPATE);
  assert.equal(consultar({ ...pos, vez: "b" }, tabelas), 46);
  const dados = JSON.parse(readFileSync(new URL("../dados/vez.json", import.meta.url)));
  for (const [final, linha] of Object.entries(dados)) {
    const total = linha.ganhaNosDois + linha.empataNosDois + linha.ganhaSeComecar + linha.ganhaSePassar;
    assert.equal(linha.pares, total);
    assert.equal(linha.pares, censo.resultados[final].w.legais);
    assert.equal(linha.ganhaSePassar, final === "KPK" ? 160 : 0);
  }
});

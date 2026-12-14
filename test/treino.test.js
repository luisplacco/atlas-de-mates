import test from "node:test";
import assert from "node:assert/strict";
import { desafios, tentar } from "../motor/treino.js";
import { lerFen, analisar, emXeque, lances } from "../motor/partida.js";
import { gerar } from "../motor/tabela.js";

test("todos os desafios têm abertura única e a defesa resiste até a distância prevista", () => {
  const cache = new Map();
  assert.equal(desafios.length, 12);
  assert.equal(new Set(desafios.map(d => d.fen)).size, desafios.length);
  for (const desafio of desafios) {
    let p = lerFen(desafio.fen);
    gerar(p.final, undefined, cache);
    const inicial = analisar(p, cache);
    assert.equal(inicial.opcoes.filter(l => l.otimo).length, 1, desafio.fen);
    assert.equal(inicial.dtm, 2 * desafio.mate - 1);
    for (let restantes = desafio.mate; restantes > 0; restantes--) {
      const { opcoes } = analisar(p, cache);
      for (const l of opcoes) {
        const teste = tentar(p, l.uci, cache);
        if (l.otimo) {
          assert.equal(teste.linha.length, restantes === 1 ? 1 : 2);
          assert.ok(teste.linha.every(jogada => jogada.otimo));
        } else {
          assert.ok(teste.erro);
          assert.deepEqual(teste.linha, []);
        }
      }
      p = tentar(p, opcoes[0].uci, cache).linha.at(-1).filho;
    }
    assert.equal(p.vez, "b");
    assert.ok(emXeque(p));
    assert.deepEqual(lances(p), []);
  }
});

test("promoção a dama empata, promoção a torre recebe a defesa mais longa", () => {
  const cache = new Map();
  gerar("KPK", undefined, cache);
  const p = lerFen("8/5P1k/8/7K/8/8/8/8 w");
  assert.match(tentar(p, "f7f8q", cache).erro, /empatar/);
  assert.deepEqual(tentar(p, "f7f8r", cache).linha.map(l => l.uci), ["f7f8r", "h7g7"]);
  assert.throws(() => tentar(p, "a1a8", cache));
});

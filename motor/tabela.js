import { alcance, bloqueio, casas, cor, mapaRei, pesos, retornos, retornosPeao, saltos, triangulo } from "./geometria.js";

export const ILEGAL = -2;
export const EMPATE = -1;
export const finais = ["KQK", "KRK", "KBNK", "KBBK", "KNNK", "KPK"];

export function formato(final) {
  if (!finais.includes(final)) throw new Error("Final desconhecido: " + final);
  const dupla = final.length === 4;
  const passo = dupla ? 64 : 1;
  const porRei = 64 * 64 * passo;
  const lado = (final === "KPK" ? 64 : triangulo.length) * porRei;
  return { final, dupla, passo, porRei, lado };
}

export function indice(tabela, pos) {
  if (tabela.final === "KPK") {
    return (pos.vez === "b" ? tabela.lado : 0) + (pos.preto * 64 + pos.branco) * 64 + pos.a;
  }
  const { indice: i, mapa } = mapaRei[pos.preto];
  const base = (i * 64 + mapa[pos.branco]) * 64 + mapa[pos.a];
  return (pos.vez === "b" ? tabela.lado : 0) + base * tabela.passo
    + (tabela.dupla ? mapa[pos.b] : 0);
}

export function decodificar(tabela, id) {
  const local = id % tabela.lado;
  const semB = Math.floor(local / tabela.passo);
  return {
    final: tabela.final,
    vez: id < tabela.lado ? "w" : "b",
    preto: tabela.final === "KPK" ? semB >> 12 : triangulo[semB >> 12],
    branco: (semB >> 6) & 63,
    a: semB & 63,
    b: tabela.dupla ? local & 63 : -1
  };
}

export function pesoFisico(tabela, local) {
  if (tabela.final === "KPK") return 1;
  const peso = pesos[Math.floor(local / tabela.porRei)];
  return tabela.final[1] === tabela.final[2] ? peso / 2 : peso;
}

// Todo ataque de cavalo ou rei tem segmento intermediário vazio.
function ataca(mapa, de, para, rei, outra) {
  const par = de * 64 + para;
  return mapa[par] && !bloqueio[par * 64 + rei] && !bloqueio[par * 64 + outra];
}

export function gerar(final, progresso = () => {}, cache = new Map()) {
  if (cache.has(final)) return cache.get(final);
  const tabela = formato(final);
  const peao = final === "KPK";
  const reis = peao ? casas : triangulo;
  const origens = peao ? retornosPeao : retornos;
  const promocoes = peao ? ["KQK", "KRK"].map(f => gerar(f, undefined, cache)) : [];
  const sementes = [];
  const { dupla, lado, passo, porRei } = tabela;
  const dtm = new Int8Array(2 * lado).fill(ILEGAL);
  const pendentes = new Uint8Array(lado);
  const fila = new Uint32Array(2 * lado);
  const mapaA = alcance[final[1]], mapaB = dupla ? alcance[final[2]] : null;
  const alvosA = saltos[final[1]], alvosB = dupla ? saltos[final[2]] : null;
  let inicio = 0, fim = 0;

  // Deixar a outra peça na casa-alvo também funciona nas capturas:
  // ela não ataca a própria casa nem ocupa o interior de nenhum segmento.
  function xeque(alvo, branco, a, b) {
    return ataca(mapaA, a, alvo, branco, dupla ? b : branco)
      || (dupla && ataca(mapaB, b, alvo, branco, a));
  }

  for (const [i, preto] of reis.entries()) {
    for (const branco of casas) {
      if (preto === branco || alcance.K[preto * 64 + branco]) continue;
      for (const a of casas) {
        if (a === preto || a === branco) continue;
        if (peao && (a < 8 || a >= 56)) continue;
        const base = i * porRei + (branco * 64 + a) * passo;
        for (let b = 0; b < passo; b++) {
          if (dupla && (b === a || b === branco || b === preto)) continue;
          if (final === "KBBK" && cor(a) === cor(b)) continue;
          const id = base + b;
          const emXeque = xeque(preto, branco, a, b);
          if (!emXeque) dtm[id] = EMPATE;
          if (peao && !emXeque && a >= 48 && a + 8 !== branco && a + 8 !== preto) {
            const pos = { vez: "b", branco, preto, a: a + 8 };
            for (const destino of promocoes) {
              const d = destino.dtm[indice(destino, pos)];
              if (d >= 0) (sementes[d + 1] ??= []).push(id);
            }
          }
          let fugas = 0;
          for (const alvo of saltos.K[preto]) {
            if (alvo === branco || alcance.K[alvo * 64 + branco]) continue;
            if (!xeque(alvo, branco, a, b)) fugas++;
          }
          pendentes[id] = fugas;
          dtm[lado + id] = EMPATE;
          if (emXeque && fugas === 0) {
            dtm[lado + id] = 0;
            fila[fim++] = lado + id;
          }
        }
      }
    }
    progresso({ fase: "mapa", etapa: i + 1, total: reis.length });
  }

  function ganhar(id, distancia) {
    if (dtm[id] !== EMPATE) return;
    dtm[id] = distancia;
    fila[fim++] = id;
  }

  // Uma promoção pode alcançar um final que já leva vários meios-lances.
  // Injete suas vitórias na camada certa, antes de propagar essa distância.
  let camada = -1;
  while (inicio < fim || camada + 1 < sementes.length) {
    if (inicio === fim || dtm[fila[inicio]] > camada) {
      camada++;
      for (const id of sementes[camada] ?? []) ganhar(id, camada);
      progresso({ fase: "retrocesso", distancia: camada, resolvidos: fim });
      if (inicio === fim) continue;
    }
    const filho = fila[inicio++];
    const distancia = dtm[filho] + 1;
    const local = filho % lado;
    const semB = Math.floor(local / passo);
    const i = semB >> 12, branco = (semB >> 6) & 63, a = semB & 63;
    const b = dupla ? local & 63 : 0;
    if (filho < lado) {
      // O pai é preto. Só perde quando sua última defesa também perde.
      // Uma captura legal deixa material insuficiente e nunca entra na fila.
      for (const { origem, inversa } of origens[i]) {
        const pai = origem * porRei + (inversa[branco] * 64 + inversa[a]) * passo
          + (dupla ? inversa[b] : 0);
        if (dtm[lado + pai] !== EMPATE) continue;
        if (--pendentes[pai] === 0) ganhar(lado + pai, distancia);
      }
    } else {
      // O pai é branco. A primeira continuação vencedora já é a mais rápida.
      const preto = reis[i];
      for (const de of saltos.K[branco]) {
        ganhar(local + (de - branco) * 64 * passo, distancia);
      }
      if (peao) {
        if (a >= 16) ganhar(local - 8, distancia);
        if (a >= 24 && a < 32 && a - 8 !== branco && a - 8 !== preto) {
          ganhar(local - 16, distancia);
        }
        continue;
      }
      for (const de of alvosA[a]) {
        const linha = (a * 64 + de) * 64;
        if (bloqueio[linha + branco] || bloqueio[linha + preto] || (dupla && bloqueio[linha + b])) continue;
        ganhar(local + (de - a) * passo, distancia);
      }
      if (dupla) {
        for (const de of alvosB[b]) {
          const linha = (b * 64 + de) * 64;
          if (bloqueio[linha + branco] || bloqueio[linha + preto] || bloqueio[linha + a]) continue;
          ganhar(local + de - b, distancia);
        }
      }
    }
  }
  const pronta = { ...tabela, dtm };
  cache.set(final, pronta);
  return pronta;
}

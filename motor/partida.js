import { alcance, bloqueio, cor, nome, saltos } from "./geometria.js";
import { EMPATE, ILEGAL, finais, indice } from "./tabela.js";

export const titulos = {
  KQK: "Dama", KRK: "Torre", KBNK: "Bispo e cavalo", KBBK: "Dois bispos",
  KNNK: "Dois cavalos", KPK: "Peão"
};

export function pecas(pos) {
  const lista = [["K", pos.branco], ["k", pos.preto], [pos.final[1], pos.a]];
  if (pos.b >= 0) lista.push([pos.final[2], pos.b]);
  return lista;
}

export function fen(pos) {
  const tabuleiro = Array(64).fill("1");
  for (const [tipo, s] of pecas(pos)) tabuleiro[s] = tipo;
  const linhas = [];
  for (let y = 7; y >= 0; y--) {
    linhas.push(tabuleiro.slice(8 * y, 8 * y + 8).join("").replace(/1+/g, s => s.length));
  }
  return linhas.join("/") + " " + pos.vez + " - - 0 1";
}

export function lerFen(texto) {
  const campos = texto.trim().split(/\s+/);
  const [desenho, vez, roque, passagem, meio, numero] = campos;
  if (![2, 6].includes(campos.length) || !["w", "b"].includes(vez)) {
    throw new Error("Use o tabuleiro FEN seguido de w ou b, ou os seis campos completos.");
  }
  if (campos.length === 6 && (roque !== "-" || passagem !== "-" ||
      !/^\d+$/.test(meio) || !/^[1-9]\d*$/.test(numero))) {
    throw new Error("Use FEN sem roque ou en passant e com contadores válidos.");
  }
  const linhas = desenho.split("/");
  if (linhas.length !== 8) throw new Error("O tabuleiro precisa ter oito fileiras.");
  const lista = [];
  for (const [i, linha] of linhas.entries()) {
    if (!/^[1-8KkQRBNP]+$/.test(linha) || /\d\d/.test(linha)) throw new Error("Fileira FEN inválida.");
    let x = 0;
    for (const c of linha) {
      if (/\d/.test(c)) x += Number(c);
      else lista.push([c, (7 - i) * 8 + x++]);
    }
    if (x !== 8) throw new Error("Cada fileira deve ocupar oito casas.");
  }
  const busca = tipo => lista.filter(([c]) => tipo.includes(c)).map(([, s]) => s);
  const brancos = busca("K"), pretos = busca("k");
  if (brancos.length !== 1 || pretos.length !== 1) throw new Error("Coloque um rei de cada cor.");
  const extras = lista.filter(([c]) => !"Kk".includes(c)).sort(([a], [b]) => a.localeCompare(b));
  const final = "K" + extras.map(([c]) => c).join("") + "K";
  if (!finais.includes(final)) throw new Error("Finais disponíveis: " + finais.join(", ") + ".");
  const a = extras[0][1], b = extras[1]?.[1] ?? -1;
  if (final === "KBBK" && cor(a) === cor(b)) throw new Error("Use bispos de casas de cores opostas.");
  if (final === "KPK" && (a < 8 || a >= 56)) throw new Error("O peão deve estar entre a 2ª e a 7ª fileira.");
  const pos = { final, vez, branco: brancos[0], preto: pretos[0], a, b };
  if (alcance.K[pos.branco * 64 + pos.preto]) throw new Error("Os reis precisam ficar separados.");
  if (vez === "w" && emXeque(pos)) throw new Error("As pretas estão em xeque. Verifique a vez de jogar.");
  return pos;
}

function livre(de, para, ocupadas) {
  const base = (de * 64 + para) * 64;
  return ocupadas.every(s => !bloqueio[base + s]);
}

export function emXeque(pos, alvo = pos.preto) {
  if (alcance.K[pos.branco * 64 + alvo]) return true;
  const extras = pecas(pos).slice(2);
  const ocupadas = [pos.branco, ...extras.map(([, s]) => s)];
  return extras.some(([tipo, s]) => s !== alvo && alcance[tipo][s * 64 + alvo]
    && livre(s, alvo, ocupadas));
}

// Cada filho retém as coordenadas originais para mostrar o lance na tela.
export function lances(pos) {
  const lista = [];
  function incluir(de, para, filho, promocao = "") {
    lista.push({ de, para, filho, promocao, uci: nome(de) + nome(para) + promocao.toLowerCase() });
  }
  if (pos.vez === "b") {
    for (const para of saltos.K[pos.preto]) {
      if (para === pos.branco || emXeque(pos, para)) continue;
      const captura = para === pos.a || para === pos.b;
      incluir(pos.preto, para, captura ? null : { ...pos, preto: para, vez: "w" });
    }
    return lista;
  }
  const ocupadas = pecas(pos).map(([, s]) => s);
  for (const para of saltos.K[pos.branco]) {
    if (!ocupadas.includes(para) && !alcance.K[para * 64 + pos.preto]) {
      incluir(pos.branco, para, { ...pos, branco: para, vez: "b" });
    }
  }
  if (pos.final === "KPK") {
    const para = pos.a + 8;
    if (ocupadas.includes(para)) return lista;
    if (para >= 56) {
      for (const tipo of "QRBN") {
        const filho = "QR".includes(tipo) ? { ...pos, a: para, vez: "b", final: "K" + tipo + "K" } : null;
        incluir(pos.a, para, filho, tipo);
      }
    } else {
      incluir(pos.a, para, { ...pos, a: para, vez: "b" });
      if (pos.a < 16 && !ocupadas.includes(para + 8)) {
        incluir(pos.a, para + 8, { ...pos, a: para + 8, vez: "b" });
      }
    }
    return lista;
  }
  for (const chave of pos.b < 0 ? ["a"] : ["a", "b"]) {
    const de = pos[chave];
    const tipo = pos.final[chave === "a" ? 1 : 2];
    for (const para of saltos[tipo][de]) {
      if (ocupadas.includes(para) || !livre(de, para, ocupadas)) continue;
      incluir(de, para, { ...pos, [chave]: para, vez: "b" });
    }
  }
  return lista;
}

export function consultar(pos, tabelas) {
  if (!pos) return EMPATE;
  const tabela = tabelas.get(pos.final);
  if (!tabela) throw new Error("Calcule o final " + pos.final + " antes de consultar.");
  const d = tabela.dtm[indice(tabela, pos)];
  if (d === ILEGAL || d === undefined) throw new Error("Posição ilegal: " + fen(pos));
  return d;
}

export function analisar(pos, tabelas) {
  const dtm = consultar(pos, tabelas);
  const opcoes = lances(pos);
  for (const lance of opcoes) {
    lance.dtm = consultar(lance.filho, tabelas);
    lance.otimo = dtm < 0 ? lance.dtm < 0 : lance.dtm === dtm - 1;
  }
  const custo = lance => lance.dtm < 0 ? Infinity : lance.dtm;
  const sinal = pos.vez === "w" ? 1 : -1;
  opcoes.sort((a, b) => sinal * (custo(a) - custo(b)) || a.uci.localeCompare(b.uci));
  return { dtm, opcoes };
}

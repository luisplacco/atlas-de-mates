// a1 = 0, b1 = 1, ... h8 = 63. Uma jogada não depende da orientação da tela.
export const casas = Array.from({ length: 64 }, (_, i) => i);
export const cor = s => (s ^ (s >> 3)) & 1;
export const nome = s => "abcdefgh"[s % 8] + (1 + (s >> 3));
export const saltos = {};
export const alcance = {};
export const bloqueio = new Uint8Array(64 ** 3);

for (const tipo of "KQRBN") {
  const mapa = new Uint8Array(64 * 64);
  alcance[tipo] = mapa;
  saltos[tipo] = casas.map(de => casas.filter(para => {
    if (de === para) return false;
    const dx = Math.abs((de & 7) - (para & 7));
    const dy = Math.abs((de >> 3) - (para >> 3));
    const reta = dx === 0 || dy === 0;
    const diagonal = dx === dy;
    const atinge = {
      K: Math.max(dx, dy) === 1,
      Q: reta || diagonal,
      R: reta,
      B: diagonal,
      N: dx * dy === 2
    }[tipo];
    if (!atinge) return false;
    mapa[de * 64 + para] = 1;
    if (tipo === "Q") {
      const passo = (para - de) / Math.max(dx, dy);
      for (let s = de + passo; s !== para; s += passo) {
        bloqueio[(de * 64 + para) * 64 + s] = 1;
      }
    }
    return true;
  }));
}

alcance.P = new Uint8Array(64 * 64);
for (const de of casas) {
  for (const para of [de + 7, de + 9]) {
    if (para < 64 && Math.abs((de & 7) - (para & 7)) === 1) alcance.P[de * 64 + para] = 1;
  }
}

// Só o rei preto é levado ao triângulo. Empates na diagonal ficam duplicados.
export const triangulo = casas.filter(s => (s >> 3) <= (s & 7) && (s & 7) < 4);
export const simetrias = Array.from({ length: 8 }, (_, modo) => casas.map(s => {
  let x = s & 7, y = s >> 3;
  if (modo & 1) x = 7 - x;
  if (modo & 2) y = 7 - y;
  return modo & 4 ? 8 * x + y : 8 * y + x;
}));
export const mapaRei = casas.map(s => {
  const mapa = simetrias.find(t => triangulo.includes(t[s]));
  const inversa = [];
  for (const origem of casas) inversa[mapa[origem]] = origem;
  return { indice: triangulo.indexOf(mapa[s]), mapa, inversa };
});
export const pesos = triangulo.map((_, i) => mapaRei.filter(t => t.indice === i).length);

// Uma entrada por aresta concreta. Duas fugas podem cair na mesma casa reduzida.
export const retornos = triangulo.map(() => []);
for (const [origem, rei] of triangulo.entries()) {
  for (const destino of saltos.K[rei]) {
    const { indice, inversa } = mapaRei[destino];
    retornos[indice].push({ origem, inversa });
  }
}

// O peão tem direção fixa. Usamos o tabuleiro completo para KPK.
export const retornosPeao = casas.map(s => saltos.K[s].map(origem => ({ origem, inversa: casas })));

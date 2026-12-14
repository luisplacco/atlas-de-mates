import { casas, nome } from "../motor/geometria.js";
import { decodificar, indice, ILEGAL } from "../motor/tabela.js";
import { analisar, emXeque, fen, lerFen, pecas, titulos } from "../motor/partida.js";
import { desafios, tentar } from "../motor/treino.js";

const exemplos = {
  KPK: "8/5P1k/8/7K/8/8/8/8 w",
  KQK: "7K/6Q1/8/8/8/3k4/8/8 w",
  KRK: "7K/8/8/8/8/8/2k5/1R6 w",
  KBBK: "8/8/8/8/7B/8/3k4/K2B4 w",
  KBNK: "8/8/8/8/8/7B/8/Nk5K w",
  KNNK: "8/8/8/8/8/2N5/8/k1K1N3 w"
};
const nomes = { K: "Rei", k: "Rei", Q: "Dama", R: "Torre", B: "Bispo", N: "Cavalo", P: "Peão" };
const simbolos = { K: "♚", k: "♚", Q: "♛", R: "♜", B: "♝", N: "♞", P: "♟" };
const porId = id => document.getElementById(id);
const tabelas = new Map();
const modal = porId("modal");
const trilha = [];
let posicao, resultado, tarefa, anterior, selecionada, encerramento;
let invertido = false, oculto = false;
let treino = -1;

function botao(texto, acao, classe = "") {
  const el = document.createElement("button");
  el.textContent = texto;
  el.className = classe;
  el.onclick = acao;
  return el;
}

function abrir(secao) {
  for (const s of modal.querySelectorAll("section")) s.hidden = s.id !== secao;
  modal.showModal();
}

function escolher(s) {
  if (!resultado || encerramento) return;
  const opcoes = resultado.opcoes.filter(l => l.de === selecionada && l.para === s);
  if (opcoes.length === 1) return jogar(opcoes[0]);
  if (opcoes.length > 1) {
    porId("escolhas").replaceChildren(...opcoes.map(l => botao(nomes[l.promocao], () => {
      modal.close();
      jogar(l);
    })));
    abrir("promover");
    return;
  }
  selecionada = s !== selecionada && resultado.opcoes.some(l => l.de === s) ? s : null;
  desenhar();
}

function desenhar() {
  const mapa = new Map(pecas(posicao).map(([tipo, s]) => [s, tipo]));
  if (encerramento) {
    mapa.delete(encerramento.de);
    mapa.set(encerramento.para, encerramento.promocao || "k");
  }
  const alvos = resultado?.opcoes.filter(l => l.de === selecionada).map(l => l.para) ?? [];
  const elementos = casas.map(i => {
    const s = invertido ? i ^ 7 : i ^ 56;
    const peca = mapa.get(s);
    const casa = botao("", () => escolher(s), "casa");
    casa.dataset.casa = nome(s);
    let rotulo = nome(s);
    if (peca) {
      const span = document.createElement("span");
      span.className = "peca" + (peca === "k" ? "" : " branca");
      span.textContent = simbolos[peca] + "\uFE0E";
      casa.append(span);
      rotulo += ", " + nomes[peca] + (peca === "k" ? " das pretas" : " das brancas");
    }
    casa.setAttribute("aria-label", rotulo);
    if (!(((s >> 3) ^ s) & 1)) casa.classList.add("escura");
    if (s === anterior?.de || s === anterior?.para) casa.classList.add("ultima");
    if (s === selecionada) casa.classList.add("escolhida");
    if (alvos.includes(s)) casa.classList.add("destino");
    if (i % 8 === 0) {
      const linha = document.createElement("i");
      linha.textContent = nome(s)[1];
      casa.append(linha);
    }
    if (i >= 56) {
      const coluna = document.createElement("i");
      coluna.textContent = nome(s)[0];
      coluna.className = "col";
      casa.append(coluna);
    }
    return casa;
  });
  porId("tabuleiro").replaceChildren(...elementos);
}

function distancia(d) {
  if (d < 0) return "Empate";
  if (d === 0) return "Xeque-mate";
  return "Mate em " + Math.ceil(d / 2);
}

function atualizar() {
  desenhar();
  const treinando = treino >= 0;
  const esconder = treinando || oculto;
  const pretas = encerramento ? posicao.vez === "w" : posicao.vez === "b";
  const opcoes = resultado?.opcoes ?? [];
  const d = resultado?.dtm;
  porId("vez").textContent = encerramento || (resultado && !opcoes.length)
    ? "Fim da partida" : (pretas ? "Pretas jogam" : "Brancas jogam");
  porId("vez").classList.toggle("pretas", pretas);
  porId("codigo").textContent = treinando ? "Desafio " + (treino + 1) + " de " + desafios.length
    : encerramento ? "" : posicao.final;
  porId("treinar").textContent = treinando ? "Sair do treino" : "Treinar";
  porId("melhor").textContent = treinando ? "Dica de peça" : "Jogar melhor lance";
  porId("sortear").textContent = treinando
    ? (treino + 1 === desafios.length ? "Voltar ao início" : "Próximo desafio") : "Outra posição";
  porId("ocultar").hidden = treinando;
  porId("voltar").disabled = !trilha.length;
  porId("melhor").disabled = !opcoes.length;
  porId("sortear").disabled = !tabelas.has(posicao.final);
  porId("mapa").disabled = !resultado || treinando;
  porId("importar").disabled = Boolean(encerramento);
  porId("ocultar").textContent = oculto ? "Mostrar avaliação" : "Ocultar avaliação";
  porId("ocultar").setAttribute("aria-pressed", String(oculto));
  for (const el of porId("finais").children) {
    el.setAttribute("aria-pressed", String(el.dataset.final === posicao.final));
  }
  const hist = porId("historico");
  hist.textContent = trilha.map(item => item.lance.uci).join("  ·  ");
  hist.scrollTop = hist.scrollHeight;
  let titulo = "Calculando…", detalhe = "Preparando a tabela de finais neste dispositivo.";
  if (encerramento) {
    titulo = "Empate";
    detalhe = "Material insuficiente para dar mate. Volte um lance para explorar outra sequência.";
  } else if (resultado) {
    titulo = distancia(d);
    if (treinando && d === 0) {
      titulo = "Desafio resolvido";
      detalhe = "Xeque-mate no caminho mais curto contra a melhor defesa.";
    } else if (treinando) {
      detalhe = anterior ? "As pretas responderam com " + anterior.uci + ". Sua vez."
        : "Você joga de brancas. Encontre o mate mais curto contra a melhor defesa.";
    } else if (d === 0) detalhe = "O rei preto está em xeque e não pode escapar.";
    else if (!opcoes.length) detalhe = "Afogamento. O rei preto está sem lances legais e fora de xeque.";
    else if (oculto) {
      titulo = "Qual é o seu lance?";
      detalhe = "Escolha uma peça e uma casa de destino ou jogue pela lista.";
    } else if (d < 0) detalhe = "Com a melhor defesa, as pretas conseguem evitar o mate.";
    else detalhe = "Com jogo perfeito, as brancas dão mate em " + d + (d === 1 ? " meio-lance." : " meios-lances.");
    if (pretas && opcoes.length && emXeque(posicao)) detalhe = "Xeque. " + detalhe;
  }
  porId("estado").textContent = titulo;
  porId("detalhe").textContent = detalhe;
  const lista = esconder ? [...opcoes].sort((a, b) => a.uci.localeCompare(b.uci)) : opcoes;
  porId("lista").replaceChildren(...lista.map(l => {
    const el = botao("", () => jogar(l), "lance" + (l.otimo && !esconder ? " otimo" : ""));
    const jogada = document.createElement("span");
    jogada.textContent = nome(l.de) + " → " + nome(l.para) + (l.promocao ? "  " + nomes[l.promocao] : "");
    const avaliacao = document.createElement("span");
    avaliacao.textContent = esconder ? "" : distancia(l.dtm);
    el.append(jogada, avaliacao);
    el.onmouseenter = () => {
      for (const s of [l.de, l.para]) document.querySelector('[data-casa="' + nome(s) + '"]').classList.add("previa");
    };
    el.onmouseleave = () => document.querySelectorAll(".previa").forEach(c => c.classList.remove("previa"));
    return el;
  }));
  porId("lista").scrollTop = 0;
}

function carregar(pos) {
  tarefa?.terminate();
  posicao = pos;
  resultado = null;
  selecionada = null;
  encerramento = null;
  function pronto() {
    resultado = analisar(posicao, tabelas);
    atualizar();
  }
  if (tabelas.has(pos.final)) return pronto();
  atualizar();
  const url = URL.createObjectURL(new Blob([fonteWorker], { type: "text/javascript" }));
  tarefa = new Worker(url);
  URL.revokeObjectURL(url);
  const ativa = tarefa;
  tarefa.onmessage = ({ data }) => {
    if (ativa !== tarefa) return;
    if (data.info) {
      const info = data.info;
      porId("detalhe").textContent = info.fase === "mapa"
        ? "Mapeando casas do rei · " + info.etapa + " de " + info.total
        : "Voltando a partir dos mates · distância " + info.distancia;
      return;
    }
    for (const [final, tabela] of data.tabelas) tabelas.set(final, tabela);
    ativa.terminate();
    tarefa = null;
    pronto();
  };
  tarefa.onerror = () => {
    porId("estado").textContent = "Cálculo interrompido";
    porId("detalhe").textContent = "Reinicie a posição para tentar novamente.";
  };
  tarefa.postMessage(pos.final);
}

function iniciar(pos, desafio = -1) {
  treino = desafio;
  trilha.length = 0;
  anterior = null;
  carregar(pos);
}

function jogar(lance) {
  if (treino >= 0) {
    const tentativa = tentar(posicao, lance.uci, tabelas);
    if (tentativa.erro) {
      porId("detalhe").textContent = tentativa.erro + " Tente outra vez.";
      selecionada = null;
      desenhar();
      return;
    }
    for (const passo of tentativa.linha) {
      trilha.push({ pos: posicao, lance: passo });
      anterior = passo;
      posicao = passo.filho;
    }
    carregar(posicao);
    return;
  }
  trilha.push({ pos: posicao, lance });
  anterior = lance;
  if (lance.filho) return carregar(lance.filho);
  encerramento = lance;
  resultado = null;
  selecionada = null;
  atualizar();
}

porId("voltar").onclick = () => {
  let item = trilha.pop();
  if (treino >= 0 && item.pos.vez === "b") item = trilha.pop();
  anterior = trilha.at(-1)?.lance;
  carregar(item.pos);
};
porId("reiniciar").onclick = () => iniciar(trilha[0]?.pos ?? posicao, treino);
porId("virar").onclick = () => { invertido = !invertido; desenhar(); };
porId("treinar").onclick = () => {
  if (treino >= 0) iniciar(posicao);
  else iniciar(lerFen(desafios[0].fen), 0);
};
porId("melhor").onclick = () => {
  if (treino < 0) return jogar(resultado.opcoes[0]);
  selecionada = resultado.opcoes[0].de;
  porId("detalhe").textContent = "Procure uma jogada com a peça de " + nome(selecionada) + ".";
  desenhar();
};
porId("ocultar").onclick = () => { oculto = !oculto; atualizar(); };
porId("sortear").onclick = () => {
  if (treino >= 0) {
    const proximo = (treino + 1) % desafios.length;
    return iniciar(lerFen(desafios[proximo].fen), proximo);
  }
  const tabela = tabelas.get(posicao.final);
  let id;
  do {
    id = Math.floor(Math.random() * tabela.dtm.length);
  } while (tabela.dtm[id] === ILEGAL || tabela.dtm[id] === 0);
  iniciar(decodificar(tabela, id));
};
porId("ajuda").onclick = () => abrir("guia");
function mostrarMapa(vez) {
  const tabela = tabelas.get(posicao.final);
  const brancas = new Map(pecas(posicao).filter(([tipo]) => tipo !== "k").map(([tipo, s]) => [s, tipo]));
  porId("turno").textContent = vez === "w" ? "Brancas jogam" : "Pretas jogam";
  porId("troca").onclick = () => mostrarMapa(vez === "w" ? "b" : "w");
  const grade = casas.map(i => {
    const s = invertido ? i ^ 7 : i ^ 56;
    const nova = { ...posicao, vez, preto: s };
    const d = tabela.dtm[indice(tabela, nova)];
    const texto = d === ILEGAL ? simbolos[brancas.get(s)] ?? "" : d < 0 ? "E" : String(Math.ceil(d / 2));
    const el = botao(texto, () => { modal.close(); iniciar(nova); });
    el.disabled = d === ILEGAL;
    el.title = nome(s) + " · " + (el.disabled ? "Casa indisponível" : distancia(d));
    el.setAttribute("aria-label", el.title);
    if (d >= 0) {
      el.classList.add("vitoria");
      el.style.setProperty("--tom", "hsl(159 39% " + (19 + d * 0.28) + "%)");
    } else if (!el.disabled) el.classList.add("empate");
    if (s === posicao.preto) el.classList.add("atual");
    return el;
  });
  porId("grade").replaceChildren(...grade);
}
porId("mapa").onclick = () => {
  mostrarMapa(posicao.vez);
  abrir("explorar");
};
porId("oposicao").onclick = () => {
  modal.close();
  iniciar(lerFen("8/8/8/k7/8/K7/1P6/8 w"));
};
porId("importar").onclick = () => {
  porId("entrada").value = fen(posicao);
  porId("erro").textContent = "";
  abrir("editor");
  porId("entrada").select();
};
porId("formulario").onsubmit = evento => {
  evento.preventDefault();
  try {
    const nova = lerFen(porId("entrada").value);
    modal.close();
    iniciar(nova);
  } catch (erro) {
    porId("erro").textContent = erro.message;
  }
};
for (const [final, exemplo] of Object.entries(exemplos)) {
  const el = botao(titulos[final], () => iniciar(lerFen(exemplo)));
  const icone = document.createElement("span");
  icone.textContent = simbolos[final[1]] + "\uFE0E";
  icone.setAttribute("aria-hidden", "true");
  el.prepend(icone);
  el.dataset.final = final;
  porId("finais").append(el);
}
iniciar(lerFen(exemplos.KPK));

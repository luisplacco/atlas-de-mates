// Empacota o motor e o tabuleiro para uso offline, inclusive por file://.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";

const ler = caminho => readFileSync(new URL(caminho, import.meta.url), "utf8");
const juntar = arquivos => arquivos.map(caminho => ler(caminho)
  .replace(/^import .*;$/gm, "")
  .replace(/^export /gm, "")).join("\n");

const motor = ["../motor/geometria.js", "../motor/tabela.js"];
const worker = juntar([...motor, "calculo.js"]);
const app = juntar([...motor, "../motor/partida.js", "../motor/treino.js", "app.js"]);
const html = ler("pagina.html")
  .replace("/* ESTILO */", () => ler("estilo.css"))
  .replace("/* MOTOR */", () => "const fonteWorker = " + JSON.stringify(worker) + ";\n" + app);
mkdirSync(new URL("../dist/", import.meta.url), { recursive: true });
writeFileSync(new URL("../dist/atlas.html", import.meta.url), html);
console.log("Abra dist/atlas.html em um navegador moderno.");

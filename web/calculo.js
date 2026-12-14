import { gerar } from "../motor/tabela.js";

self.onmessage = ({ data }) => {
  const tabelas = new Map();
  gerar(data, info => self.postMessage({ info }), tabelas);
  self.postMessage({ tabelas }, Array.from(tabelas.values(), t => t.dtm.buffer));
};

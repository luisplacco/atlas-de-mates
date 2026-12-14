"""Verificação opcional dos lances contra python-chess, independente da tabela."""

import json
import subprocess
from pathlib import Path

import chess


def main():
    arquivo = Path(__file__).with_name("amostra.js")
    dados = subprocess.check_output(["node", str(arquivo)], text=True)
    total = 0
    for linha in dados.splitlines():
        caso = json.loads(linha)
        tabuleiro = chess.Board(caso["fen"])
        esperados = sorted(lance.uci() for lance in tabuleiro.legal_moves)
        if caso["xeque"] != tabuleiro.is_check() or caso["jogadas"] != esperados:
            raise ValueError(f"Divergência em {caso}, referência {esperados}")
        total += 1
    if total != 6000:
        raise ValueError("Amostra incompleta")
    print(f"{total} posições conferidas com chess {chess.__version__}")


if __name__ == "__main__":
    main()

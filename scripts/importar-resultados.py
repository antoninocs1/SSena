"""Converte as planilhas "Download de Resultados" da CAIXA (Download_de_Resultados/*.xlsx)
nos arquivos dados/<jogo>.csv usados pela aba Resultados do SSena.

    npm run importar        (precisa do Python com openpyxl: pip install openpyxl)

Baixe as planilhas na página de cada jogo no site da CAIXA, opção "Download de resultados":
    Mega-Sena  https://loterias.caixa.gov.br/Paginas/Mega-Sena.aspx
    Quina      https://loterias.caixa.gov.br/Paginas/Quina.aspx
    Lotofácil  https://loterias.caixa.gov.br/Paginas/Lotofacil.aspx
e salve com o nome do jogo (Mega-Sena.xlsx, Quina.xlsx, Lotofácil.xlsx) na pasta Download_de_Resultados.
"""
import datetime
import os
import sys
import unicodedata

import openpyxl

RAIZ = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
ORIGEM = os.path.join(RAIZ, "Download_de_Resultados")
DESTINO = os.path.join(RAIZ, "dados")
# nome do arquivo (sem acento, minúsculo) → (id do jogo, dezenas sorteadas)
JOGOS = {"mega-sena": ("mega-sena", 6), "megasena": ("mega-sena", 6), "quina": ("quina", 5), "lotofacil": ("lotofacil", 15)}


def simples(t):
    return unicodedata.normalize("NFKD", t).encode("ascii", "ignore").decode().lower()


def converter(caminho, jogo, bolas):
    ws = openpyxl.load_workbook(caminho, data_only=True).worksheets[0]
    linhas = {}
    for r in ws.iter_rows(min_row=2, values_only=True):
        if not r or not isinstance(r[0], (int, float)):
            continue
        n, data = int(r[0]), r[1]
        if isinstance(data, (datetime.datetime, datetime.date)):
            data = data.strftime("%d/%m/%Y")
        dz = sorted(int(x) for x in r[2:2 + bolas])
        g = r[2 + bolas]
        g = int(g) if isinstance(g, (int, float)) else ""
        linhas[n] = f"{n};{str(data).strip()};" + ";".join(f"{x:02d}" for x in dz) + f";{g}"
    cab = "concurso;data;" + ";".join(f"b{i}" for i in range(1, bolas + 1)) + ";ganhadores"
    os.makedirs(DESTINO, exist_ok=True)
    with open(os.path.join(DESTINO, f"{jogo}.csv"), "w", encoding="utf-8", newline="\n") as f:
        f.write(cab + "\n" + "\n".join(linhas[n] for n in sorted(linhas)) + "\n")
    ult = max(linhas)
    print(f"{os.path.basename(caminho)} → dados/{jogo}.csv: {len(linhas)} concursos (último: {linhas[ult].split(';')[1]}, nº {ult})")


def main():
    if not os.path.isdir(ORIGEM):
        sys.exit(f"Pasta não encontrada: {ORIGEM}")
    feitos = 0
    for nome in sorted(os.listdir(ORIGEM)):
        base, ext = os.path.splitext(nome)
        if ext.lower() not in (".xlsx", ".xlsm") or simples(base) not in JOGOS:
            continue
        jogo, bolas = JOGOS[simples(base)]
        converter(os.path.join(ORIGEM, nome), jogo, bolas)
        feitos += 1
    if not feitos:
        sys.exit("Nenhuma planilha Mega-Sena.xlsx, Quina.xlsx ou Lotofácil.xlsx encontrada em Download_de_Resultados.")


if __name__ == "__main__":
    main()

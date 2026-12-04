// Catálogo dos jogos de loteria do SSena.
// Usado pelo menu (hub) e pelo gerador (Gerador/index.html?jogo=<id>).
//
// Campos das regras:
//   de, ate      faixa de dezenas do volante (a = ate - de + 1)
//   sorteadas    quantidade de dezenas sorteadas (b)
//   apostaMin/Max quantidade de dezenas que se pode marcar num cartão (k)
//   faixas       acertos que dão prêmio, com o nome (i)
//   colunas      colunas do volante na tela
//   porSemana    concursos por semana (para as contas de "jogar várias vezes")
//   sorteios     quantos sorteios por concurso (Dupla-Sena = 2)
//   faixa        imagem com o nome do jogo (as faixas do SSena em Delphi), opcional
//   historico    resultados oficiais (aba Resultados): arquivo = CSV em dados/ com todos os concursos,
//                api = nome do jogo na API de resultados da CAIXA (para buscar os concursos novos)
//                pagina = página do jogo no site da CAIXA, onde fica o "Download de resultados" (planilha .xlsx)
//   livre        true = Personalizado: faixa, sorteadas e letras A–J configuráveis (como o "Custom" do SSena em Delphi)
//
// As regras seguem as loterias da CAIXA na data desta versão; confira sempre as regras oficiais.
window.SSENA_JOGOS = [
    {
        id: "mega-sena",
        title: "Mega-Sena",
        icon: "trevo-mega-sena",
        faixa: "assets/jogos/mega-sena.png",
        color: "#209869",
        description: "Marque de 6 a 20 dezenas entre 01 e 60. São sorteadas 6 dezenas; ganha quem acerta 4, 5 ou 6.",
        historico: { arquivo: "dados/mega-sena.csv", api: "megasena", pagina: "https://loterias.caixa.gov.br/Paginas/Mega-Sena.aspx" },
        regras: { porSemana: 3, de: 1, ate: 60, sorteadas: 6, apostaMin: 6, apostaMax: 20, padrao: 6, colunas: 10,
            faixas: [[6, "Sena"], [5, "Quina"], [4, "Quadra"]] },
    },
    {
        id: "quina",
        title: "Quina",
        icon: "trevo-quina",
        faixa: "assets/jogos/quina.png",
        color: "#6d5bd0",
        description: "Marque de 5 a 15 dezenas entre 01 e 80. São sorteadas 5 dezenas; ganha quem acerta de 2 a 5.",
        historico: { arquivo: "dados/quina.csv", api: "quina", pagina: "https://loterias.caixa.gov.br/Paginas/Quina.aspx" },
        regras: { porSemana: 6, de: 1, ate: 80, sorteadas: 5, apostaMin: 5, apostaMax: 15, padrao: 5, colunas: 10,
            faixas: [[5, "Quina"], [4, "Quadra"], [3, "Terno"], [2, "Duque"]] },
    },
    {
        id: "dupla-sena",
        title: "Dupla-Sena",
        icon: "trevo-dupla-sena",
        faixa: "assets/jogos/dupla-sena.png",
        color: "#c0283a",
        description: "Marque de 6 a 15 dezenas entre 01 e 50. São dois sorteios de 6 dezenas por concurso; ganha quem acerta de 3 a 6 em qualquer um deles.",
        regras: { porSemana: 3, de: 1, ate: 50, sorteadas: 6, apostaMin: 6, apostaMax: 15, padrao: 6, colunas: 10, sorteios: 2,
            faixas: [[6, "Sena"], [5, "Quina"], [4, "Quadra"], [3, "Terno"]] },
    },
    {
        id: "lotofacil",
        title: "Lotofácil",
        icon: "trevo-lotofacil",
        faixa: "assets/jogos/lotofacil.png",
        color: "#a3299b",
        description: "Marque de 15 a 20 dezenas entre 01 e 25. São sorteadas 15 dezenas; ganha quem acerta de 11 a 15.",
        historico: { arquivo: "dados/lotofacil.csv", api: "lotofacil", pagina: "https://loterias.caixa.gov.br/Paginas/Lotofacil.aspx" },
        regras: { porSemana: 6, de: 1, ate: 25, sorteadas: 15, apostaMin: 15, apostaMax: 20, padrao: 15, colunas: 5,
            faixas: [[15, "15 pontos"], [14, "14 pontos"], [13, "13 pontos"], [12, "12 pontos"], [11, "11 pontos"]] },
    },
    {
        id: "lotomania",
        title: "Lotomania",
        icon: "trevo-lotomania",
        faixa: "assets/jogos/lotomania.png",
        color: "#f78100",
        description: "Marque 50 dezenas entre 00 e 99. São sorteadas 20 dezenas; ganha quem acerta 15 a 20 — ou nenhuma!",
        historico: { api: "lotomania" },
        regras: { porSemana: 3, de: 0, ate: 99, sorteadas: 20, apostaMin: 50, apostaMax: 50, padrao: 50, colunas: 10,
            faixas: [[20, "20 pontos"], [19, "19 pontos"], [18, "18 pontos"], [17, "17 pontos"], [16, "16 pontos"], [15, "15 pontos"], [0, "0 pontos"]] },
    },
    {
        id: "timemania",
        title: "Timemania",
        icon: "trevo-timemania",
        color: "#22a34a",
        description: "Marque 10 dezenas entre 01 e 80. São sorteadas 7 dezenas; ganha quem acerta de 3 a 7 (o Time do Coração é escolhido no volante oficial).",
        historico: { api: "timemania" },
        regras: { porSemana: 3, de: 1, ate: 80, sorteadas: 7, apostaMin: 10, apostaMax: 10, padrao: 10, colunas: 10,
            faixas: [[7, "7 acertos"], [6, "6 acertos"], [5, "5 acertos"], [4, "4 acertos"], [3, "3 acertos"]] },
    },
    {
        id: "dia-de-sorte",
        title: "Dia de Sorte",
        icon: "trevo-dia-de-sorte",
        color: "#cb852b",
        description: "Marque de 7 a 15 dezenas entre 01 e 31. São sorteadas 7 dezenas; ganha quem acerta de 4 a 7 (o Mês de Sorte é escolhido no volante oficial).",
        historico: { api: "diadesorte" },
        regras: { porSemana: 3, de: 1, ate: 31, sorteadas: 7, apostaMin: 7, apostaMax: 15, padrao: 7, colunas: 7,
            faixas: [[7, "7 acertos"], [6, "6 acertos"], [5, "5 acertos"], [4, "4 acertos"]] },
    },
    {
        id: "personalizado",
        title: "Personalizado (Custom)",
        icon: "trevo-personalizado",
        color: "#0ea5e9",
        description: "Monte o seu jogo como no SSena original: escolha a faixa de dezenas (de 00 a 100), quantas são sorteadas, quantas apostar e até use as letras A a J.",
        regras: { porSemana: 2, de: 1, ate: 100, sorteadas: 5, apostaMin: 1, apostaMax: 99, padrao: 5, colunas: 10, livre: true, faixas: [] },
    },
];

// Grupos do menu e da tela inicial (na ordem em que aparecem).
window.SSENA_GRUPOS = [
    { id: "loterias", title: "Loterias", jogos: ["mega-sena", "quina", "dupla-sena", "lotofacil", "lotomania", "timemania", "dia-de-sorte"] },
    { id: "livre", title: "Monte o seu jogo", jogos: ["personalizado"] },
];

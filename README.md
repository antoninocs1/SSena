# 🍀 SSena — Loterias e Probabilidades

Gerador de cartões, conferência de resultados e calculadora de probabilidades para as loterias,
feito com **JavaScript, HTML e CSS puros**, sem frameworks e sem instalação. É a versão web do programa
**SSena 1.02**, escrito em Delphi em 2006 (Salvador-BA), com o mesmo visual de menu do
[DinoGames](https://github.com/antoninocs1/DinoGames): menu lateral, tema claro/escuro, PWA e modo offline.

**Versão 1.011**

## Jogos

| Jogo | Volante | Sorteadas | Aposta | Prêmios |
| --- | --- | --- | --- | --- |
| Mega-Sena | 01–60 | 6 | 6 a 20 | 6, 5, 4 |
| Quina | 01–80 | 5 | 5 a 15 | 5, 4, 3, 2 |
| Lotofácil | 01–25 | 15 | 15 a 20 | 15 a 11 |
| Dupla-Sena | 01–50 | 6 (2 sorteios) | 6 a 15 | 6, 5, 4, 3 |
| Lotomania | 00–99 | 20 | 50 | 20 a 15 e 0 |
| Timemania | 01–80 | 7 | 10 | 7 a 3 |
| Dia de Sorte | 01–31 | 7 | 7 a 15 | 7 a 4 |
| Personalizado (Custom) | você escolhe (00–100 e letras A–J) | você escolhe | 1 a 99 | — |

As regras ficam em `hub/jogos.js`. Confira sempre as regras oficiais.

## Do SSena em Delphi para a web

Mantido do programa original:

- **Matriz de dezenas** (volante) para marcar; dezenas marcadas em vermelho
- Botões **Limpar**, **Selecionar todas**, **Inverter seleção**, **Inserir dezenas** e **Gerar dezenas aleatórias**
- Configuração: dezenas apostadas (k), dezenas sorteadas (b), faixa (a), quantidade de cartões, **Permitir letras**, **Mostrar cabeçalho** e **Numerar cartões**
- **Gerar cartões** sem repetir (com o contador de repetidos descartados, o "Rpt")
- Editor de **Cartões** com limpar, salvar, abrir, exportar para o Excel (.csv), estatísticas, localizar e substituir
- **Conferir dezenas sorteadas** com o relatório "Encontrado N cartões com X dezena(s)"
- Rótulos de **Nº de combinações possíveis**, **Probabilidade (x)** e **(1/x)**, **Nº máximo de cartões**
- As fórmulas `Fatorial`, `Binomial`, `WinProbability` e `SNumeroBinomial` (agora com BigInt: valores exatos)
- As faixas com o nome de cada jogo e o trevo como símbolo; o letreiro "Programa SSena · Versão · Salvador-BA"; a dica na barra de status
- Tudo salvo automaticamente (antes `SSena.CNF` e `SSena.TXT`; agora no navegador, separado por jogo). Abre os `.TXT` antigos (Windows-1252)

Novidades:

- **Modo Simples / Completo** (no alto da tela, vale para todos os jogos): o Simples mostra só o essencial — 🎲 gerar,
  volante, conferir e 📈 Resultados —; o Completo traz fixas, filtros, desdobramento, PA/PG, Probabilidades, Frequência e o editor completo.
  Um gerador só: marcou dezenas suficientes no volante, o 🎲 passa a sortear entre as marcadas
- **🎲 Números aleatórios** em destaque: jogo pronto em um clique (Surpresinha), sem marcar nada, com o gerador criptográfico do navegador (`crypto.getRandomValues`, sem viés); **✔ Marcar no volante** leva os números gerados (todos ou de um cartão só) para a matriz do jogo
- **Trocar de jogo não apaga nada**: cada jogo fica aberto na sua própria janela (números gerados, aba, rolagem e conferência continuam lá ao voltar), e tudo é salvo na hora ao sair
- **Guia de passos** (1 Marque → 2 Configure → 3 Gere → 4 Confira) que mostra o passo atual; sem dezenas marcadas, *Gerar cartões* oferece o sorteio no volante inteiro
- Timemania, Dia de Sorte e regras atuais das loterias (ex.: Mega-Sena até 20 dezenas, Lotomania 00–99)
- **Dezenas fixas** (📌 entram em todos os cartões) e **arrastar com o mouse** para marcar várias
- **Desdobramento completo** (todas as combinações) e **filtros** de pares, soma e dezenas seguidas
- **📐 PA/PG**: marca dezenas em progressão aritmética ou geométrica
- **🔥 Mais usadas** e aba **Frequência** (mapa de calor das dezenas nos cartões)
- Conferência da **Dupla-Sena** com 2 sorteios, faixas de prêmio por jogo, lista dos cartões premiados e destaque das sorteadas no volante
- Aba **Probabilidades** com o cálculo de cada faixa, números binomiais, progressões e chance de ganhar jogando várias vezes
- **📈 Resultados** (Mega-Sena, Quina e Lotofácil com todo o histórico; Lotomania, Timemania e Dia de Sorte pela CAIXA):
  a planilha “Dezenas que mais saíram” dentro do app — **Calcular a partir de** um ano (até o último concurso) ou dos últimos concursos, frequência, %, desvio (σ),
  atraso e maior atraso de cada dezena, mapa de calor, teste qui-quadrado, soma (PA), pares e repetidas do concurso anterior
- **Dezenas para jogar**: quentes, frias, atrasadas, equilibrado ou 🎲 aleatório ponderado pelo histórico →
  **✔ Marcar no volante** ou **✨ Gerar cartões com elas**; no painel 🎲 Números aleatórios, a opção **Ponderado pelo histórico**
  (peso 2^z: cada desvio padrão acima da média dobra a chance da dezena)
- **🍀 Mesclar** (Mega-Sena, Quina e Lotofácil): sorteia k dezenas, junta com as k que mais saíram no período e você
  escolhe k entre elas (as que estão nas duas listas já vêm escolhidas) ou toca em **🍀 Escolher k na sorte**; **🔄 Outras** sorteia novas aleatórias → **✔ Marcar no volante** ou **✨ Gerar o cartão**
- Conferir os cartões em **todos os concursos do período** (quantas vezes cada faixa teria saído × o esperado) ou num concurso só (🎯)
- **Calculadora**: probabilidade, fatorial, binomial e arranjo, triângulo de Pascal, PA, PG e jogos repetidos, com passo a passo
- **Tutorial de Matemática**: princípio da contagem, fatorial, arranjo, combinação, Pascal e binômio de Newton,
  probabilidade, distribuição hipergeométrica, apostas múltiplas, PA, PG, valor esperado e os algoritmos do app —
  estatística dos resultados (binomial, desvio padrão, qui-quadrado, atraso geométrico) e os algoritmos do app —
  cada um com conceito, desenvolvimento teórico, fórmulas, exemplo e o que foi aplicado no SSena, além de exercícios resolvidos. O botão **Salvar em PDF** gera o tutorial inteiro para estudar ou imprimir
- Compartilhar (WhatsApp), copiar, imprimir, atalhos (Ctrl+Enter gera, Ctrl+F localiza)

## Recursos do app (modelo DinoGames)

- Menu lateral recolhível (gaveta no celular), tema claro/escuro e efeito lanterna
- Páginas **Sobre**, **Nos apoie** (PIX) e **Outros apps** (PCF, DinoGames, MathAcs e EvangLar)
- **Visitantes** na tela inicial: contador de acessos (Abacus, sem cadastro) e quadro de visitantes por país
  (Flag Counter; o código do contador fica em `FLAG_COUNTER`, no `hub/hub.js`; vazio, o quadro não aparece).
  Só contam no site publicado
- **Versão** no rodapé do menu
- **PWA**: instalar no celular ou computador; funciona offline (service worker). No Android, se o link
  foi aberto dentro de outro app (WhatsApp, por exemplo), o botão Instalar oferece **Abrir no Chrome** e **Copiar o link**
- Aviso **Nova versão disponível → Atualizar** e botão ⟳ para limpar o cache do SSena

## Resultados das loterias

Os concursos ficam em `dados/<jogo>.csv` (`concurso;data;b1;…;bN;ganhadores`), gerados a partir das planilhas
**“Download de resultados”** do site da CAIXA, na página de cada jogo:

| Jogo | Página (opção “Download de resultados”) |
| --- | --- |
| Mega-Sena | https://loterias.caixa.gov.br/Paginas/Mega-Sena.aspx |
| Quina | https://loterias.caixa.gov.br/Paginas/Quina.aspx |
| Lotofácil | https://loterias.caixa.gov.br/Paginas/Lotofacil.aspx |

Para atualizar:

- **No app:** a aba 📈 Resultados busca sozinha os concursos novos na API de resultados da CAIXA (⟳ Atualizar) e
  também abre a planilha `.xlsx` baixada da CAIXA (📂 Carregar planilha da CAIXA). Fica guardado no navegador.
- **No projeto:** salve as planilhas em `Download_de_Resultados/` (Mega-Sena.xlsx, Quina.xlsx, Lotofácil.xlsx) e rode
  `npm run importar` (Python com openpyxl), ou `npm run resultados` para completar os CSV direto pela API da CAIXA.

## Como rodar localmente

```bash
npm start          # ou: node server.js
# abra http://localhost:8080
```

Não há dependências para instalar — o `server.js` usa só o Node.js.

## Testes

```bash
npm test
```

Conferem probabilidades, leitura e conferência de cartões, sorteio, os CSV de resultados, a lista de arquivos do
modo offline e se a versão é a mesma em todos os lugares. Ficam em `testes/` (só o Node.js, sem dependências).

## Nova versão

```bash
npm run versao            # 1.000 -> 1.001 (ou: npm run versao -- 1.100)
```

Atualiza a versão do rodapé (`hub/hub.js`), o cache do PWA (`sw.js`), o README, o `package.json` e os `?v=` dos arquivos.

Os ícones PNG do PWA são gerados por `npm run icones` (Python com Pillow), com o mesmo trevo de `assets/ssena.svg`.

## Publicar (GitHub Pages)

Todos os caminhos são relativos: ative em *Settings → Pages → Deploy from a branch → main / (root)*
e o app fica em `https://antoninocs1.github.io/SSena/`.

## Estrutura

```
index.html            # app principal: menu, início, calculadora, sobre, nos apoie
hub/hub.css           # estilos do menu (modelo DinoGames)
hub/ssena.css         # estilos próprios (calculadora, tutorial, fórmula)
hub/hub.js            # menu, páginas, tema, PWA, versão e contador de acessos
hub/jogos.js          # catálogo e regras das loterias
hub/probabilidade.js  # binomial (BigInt), probabilidade e formatação
hub/matematica.js     # calculadora (probabilidade, fatorial, Pascal, PA, PG…)
hub/impressao.css     # folha impressa e PDF do tutorial
hub/util.js           # funções pequenas compartilhadas
hub/icons.js          # ícones SVG e trevos de cada jogo
Gerador/              # o gerador de cartões (abre como Gerador/index.html?jogo=<id>)
Gerador/gerador.js    # núcleo: estado salvo, configuração, abas e início
Gerador/calculo.js    # funções puras: dezenas, leitura de cartões, sorteio e análise
Gerador/armazem.js    # guarda listas grandes de cartões (IndexedDB)
Gerador/volante.js    # matriz de dezenas e botões de marcar
Gerador/geracao.js    # geração de cartões e painel 🎲 Números aleatórios
Gerador/editor.js     # aba Cartões
Gerador/conferencia.js # aba Conferência
Gerador/probabilidades.js # abas Probabilidades e Frequência
Gerador/mesclar.js    # 🍀 Mesclar
Gerador/resultados.js # aba Resultados: histórico, estatística, dezenas para jogar, leitura do .xlsx
tutorial/             # Tutorial de Matemática: tutorial.js (capítulos) e pdf.js (botão “Salvar em PDF”)
testes/               # testes automáticos (npm test)
dados/                # resultados oficiais em CSV (Mega-Sena, Quina, Lotofácil)
Download_de_Resultados/ # planilhas "Download de resultados" da CAIXA (origem dos CSV)
assets/               # trevo do SSena, faixas dos jogos e ícones do PWA
scripts/              # bump-version.js, gen-icons.py, importar-resultados.py e resultados.mjs
sw.js                 # service worker (offline)
```

## Aviso

O SSena não tem ligação com a CAIXA. Nenhum programa aumenta a chance de ganhar: todas as combinações
têm a mesma probabilidade. Jogue com responsabilidade.

Autor: **Antonino Costa da Silva** · Colaboração: **Antonio Carlos Ferreira**

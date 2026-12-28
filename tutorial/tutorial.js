// Tutorial de Matemática: todos os capítulos, na ordem da tela, e a montagem do índice e do texto.
// Capítulo novo: acrescente um item em CAPITULOS. O índice é feito a partir do "titulo".
window.SSENA_TUTORIAL = (() => {
    "use strict";
    const CAPITULOS = [
        // ---------- 1. Princípio fundamental da contagem ----------
        {
            id: "contagem",
            titulo: "1. Princípio fundamental da contagem",
            html: `
<h3>1. Princípio fundamental da contagem</h3>
<h4>Conceito</h4>
<p>Se uma decisão é feita em etapas independentes, com <em>m₁</em> opções na 1ª etapa, <em>m₂</em> na 2ª, …, <em>mₖ</em> na última, o total de maneiras de tomar a decisão completa é o <strong>produto</strong> das opções.</p>
<h4>Desenvolvimento teórico</h4>
<p>Para cada escolha da 1ª etapa existem <em>m₂</em> continuações; logo há <em>m₁·m₂</em> pares. Repetindo o raciocínio (indução sobre o número de etapas) chega-se ao produto de todas as etapas. É a base de todo o restante: fatorial, arranjo e combinação são casos particulares.</p>
<div class="tut-formula">N = m₁ × m₂ × … × mₖ</div>
<h4>Exemplo</h4>
<p>Escolher a 1ª dezena da Mega-Sena (60 opções), depois a 2ª entre as que sobraram (59), …, até a 6ª (55): 60 × 59 × 58 × 57 × 56 × 55 = 36.045.979.200 sequências <em>ordenadas</em>.</p>
<h4>No SSena</h4>
<p>É o ponto de partida dos cálculos de “Nº de combinações possíveis” e explica por que o número de cartões cresce tão rápido quando você marca mais dezenas.</p>
`,
        },

        // ---------- 2. Fatorial ----------
        {
            id: "fatorial",
            titulo: "2. Fatorial",
            html: `
<h3>2. Fatorial</h3>
<h4>Conceito</h4>
<p>O fatorial de um número natural <em>n</em> é o produto de todos os naturais de 1 até <em>n</em>. Conta de quantas maneiras se pode <strong>ordenar</strong> <em>n</em> objetos distintos (permutação).</p>
<h4>Desenvolvimento teórico</h4>
<p>Pelo princípio da contagem, para enfileirar <em>n</em> objetos há <em>n</em> opções para o 1º lugar, <em>n − 1</em> para o 2º, …, 1 para o último. Define-se <strong>0! = 1</strong> para que a recorrência <em>n! = n·(n − 1)!</em> valha também para <em>n = 1</em> e as fórmulas de combinação funcionem com <em>p = 0</em> ou <em>p = n</em>. O fatorial cresce mais rápido que qualquer exponencial; a <strong>fórmula de Stirling</strong> o aproxima.</p>
<div class="tut-formula">n! = n × (n − 1) × (n − 2) × … × 3 × 2 × 1 &nbsp;&nbsp;|&nbsp;&nbsp; 0! = 1 &nbsp;&nbsp;|&nbsp;&nbsp; n! = n·(n − 1)! &nbsp;&nbsp;|&nbsp;&nbsp; n! ≈ √(2πn)·(n/e)ⁿ</div>
<h4>Exemplo</h4>
<p>6! = 6 × 5 × 4 × 3 × 2 × 1 = 720: as 6 dezenas sorteadas da Mega-Sena podem sair em 720 ordens diferentes. Já 60! tem 82 algarismos.</p>
<h4>No SSena</h4>
<p>O programa em Delphi calculava <code>Fatorial(n)</code> em ponto flutuante (<code>Extended</code>). Na versão web o fatorial é feito com <strong>BigInt</strong> (inteiros de tamanho ilimitado), por isso 60! ou 100! saem exatos. Ele aparece na aba <em>Probabilidades</em> e na Calculadora (ferramenta 2).</p>
`,
        },

        // ---------- 3. Arranjo simples ----------
        {
            id: "arranjo",
            titulo: "3. Arranjo simples",
            html: `
<h3>3. Arranjo simples</h3>
<h4>Conceito</h4>
<p>Arranjo é a quantidade de maneiras de escolher <em>p</em> elementos de um conjunto de <em>n</em>, <strong>quando a ordem importa</strong> (como num pódio: 1º, 2º e 3º lugares).</p>
<h4>Desenvolvimento teórico</h4>
<p>Há <em>n</em> opções para a 1ª posição, <em>n − 1</em> para a 2ª, …, <em>n − p + 1</em> para a última: <em>n·(n − 1)·…·(n − p + 1)</em>. Multiplicando e dividindo por <em>(n − p)!</em> obtém-se a forma com fatoriais.</p>
<div class="tut-formula">A(n, p) = n! / (n − p)! = n·(n − 1)·…·(n − p + 1)</div>
<h4>Exemplo</h4>
<p>A(60, 6) = 60!/54! = 36.045.979.200 — o mesmo número do capítulo 1: é a quantidade de sequências <em>ordenadas</em> de 6 dezenas.</p>
<h4>No SSena</h4>
<p>Na loteria a ordem do sorteio <strong>não</strong> importa, então o arranjo conta cada aposta várias vezes. A aba <em>Probabilidades</em> mostra essa comparação: A(a, b) dividido por b! dá C(a, b).</p>
`,
        },

        // ---------- 4. Combinação e números binomiais ----------
        {
            id: "combinacao",
            titulo: "4. Combinação e números binomiais",
            html: `
<h3>4. Combinação simples e números binomiais</h3>
<h4>Conceito</h4>
<p>Combinação é a quantidade de <strong>subconjuntos</strong> de <em>p</em> elementos escolhidos entre <em>n</em>, sem importar a ordem. O resultado é o <strong>número binomial</strong> “n sobre p”, escrito C(n, p) ou <span class="f-bin small"><span>n</span><span>p</span></span>.</p>
<h4>Desenvolvimento teórico</h4>
<p>Cada subconjunto de <em>p</em> elementos aparece em <em>p!</em> ordens diferentes entre os arranjos. Logo, número de arranjos = número de combinações × <em>p!</em>, e daí C(n, p) = A(n, p)/p!. Propriedades importantes:</p>
<ul>
    <li><strong>Simetria:</strong> C(n, p) = C(n, n − p) — escolher quem entra é o mesmo que escolher quem fica de fora.</li>
    <li><strong>Bordas:</strong> C(n, 0) = C(n, n) = 1.</li>
    <li><strong>Relação de Stifel:</strong> C(n, p) = C(n − 1, p − 1) + C(n − 1, p) — separando os subconjuntos que contêm ou não um elemento fixo.</li>
    <li><strong>Soma de uma linha:</strong> C(n, 0) + C(n, 1) + … + C(n, n) = 2ⁿ (todos os subconjuntos).</li>
    <li><strong>Vandermonde:</strong> Σᵢ C(m, i)·C(r, p − i) = C(m + r, p).</li>
</ul>
<div class="tut-formula">C(n, p) = n! / (p! · (n − p)!) = [n·(n − 1)·…·(n − p + 1)] / p!</div>
<h4>Exemplo</h4>
<p>C(60, 6) = (60·59·58·57·56·55)/720 = <strong>50.063.860</strong> resultados possíveis na Mega-Sena. Outros: Quina C(80, 5) = 24.040.016; Lotofácil C(25, 15) = 3.268.760; Dupla-Sena C(50, 6) = 15.890.700; Dia de Sorte C(31, 7) = 2.629.575; Timemania C(80, 7) = 3.176.716.400; Lotomania C(100, 20) ≈ 5,36 × 10²⁰.</p>
<h4>No SSena</h4>
<ul>
    <li><em>Nº de combinações possíveis</em> C(a, k) e <em>Nº máximo de cartões</em> C(dezenas marcadas, k), os rótulos do programa original.</li>
    <li>A geração <strong>sem repetir cartões</strong> e o modo <em>Todas as combinações (desdobramento)</em> listam exatamente C(n, k) cartões.</li>
    <li>Com <strong>dezenas fixas</strong> (f fixas), o máximo de cartões passa a ser C(n, k − f).</li>
    <li>O cálculo usa a forma multiplicativa com BigInt, que evita os fatoriais gigantes e dá o valor exato (a versão Delphi abreviava como “50,06 Milhões”, o que o SSena web também mostra).</li>
</ul>
`,
        },

        // ---------- 5. Triângulo de Pascal e binômio de Newton ----------
        {
            id: "pascal",
            titulo: "5. Triângulo de Pascal e binômio de Newton",
            html: `
<h3>5. Triângulo de Pascal e binômio de Newton</h3>
<h4>Conceito</h4>
<p>O triângulo de Pascal organiza os números binomiais: a linha <em>n</em> contém C(n, 0), C(n, 1), …, C(n, n). Cada número é a soma dos dois que estão acima dele.</p>
<h4>Desenvolvimento teórico</h4>
<p>A regra de construção é a relação de Stifel. As bordas valem 1, as linhas são simétricas e somam 2ⁿ. Os números da linha <em>n</em> são os coeficientes do desenvolvimento do <strong>binômio de Newton</strong>.</p>
<div class="tut-formula">(x + y)ⁿ = Σₚ₌₀ⁿ C(n, p) · xⁿ⁻ᵖ · yᵖ</div>
<h4>Exemplo</h4>
<p>Linha 4: 1 4 6 4 1 → (x + y)⁴ = x⁴ + 4x³y + 6x²y² + 4xy³ + y⁴. Fazendo x = y = 1: 1 + 4 + 6 + 4 + 1 = 2⁴ = 16.</p>
<h4>No SSena</h4>
<p>A Calculadora (ferramenta 4) desenha o triângulo e destaca C(n, p) com as duas parcelas de Stifel. Ele ajuda a visualizar por que C(k, b) — as apostas simples dentro de um cartão — cresce tão depressa.</p>
`,
        },

        // ---------- 6. Probabilidade clássica ----------
        {
            id: "probabilidade",
            titulo: "6. Probabilidade clássica",
            html: `
<h3>6. Probabilidade clássica</h3>
<h4>Conceito</h4>
<p>Quando todos os resultados de um experimento são <strong>igualmente prováveis</strong>, a probabilidade de um evento A é a razão entre os casos favoráveis e os casos possíveis (definição de Laplace).</p>
<h4>Desenvolvimento teórico</h4>
<p>O espaço amostral Ω reúne todos os resultados; um evento é um subconjunto de Ω. Valem 0 ≤ P(A) ≤ 1, P(Ω) = 1 e, para eventos que não podem ocorrer juntos, P(A ∪ B) = P(A) + P(B). O <strong>complementar</strong> “não A” tem P(Ā) = 1 − P(A). Eventos <strong>independentes</strong> (concursos diferentes) multiplicam: P(A e B) = P(A)·P(B). A chance costuma ser escrita como “1 em x”, em que x = 1/P(A).</p>
<div class="tut-formula">P(A) = nº de casos favoráveis / nº de casos possíveis &nbsp;&nbsp;|&nbsp;&nbsp; P(Ā) = 1 − P(A) &nbsp;&nbsp;|&nbsp;&nbsp; P(A ∩ B) = P(A)·P(B) (independentes)</div>
<h4>Exemplo</h4>
<p>Uma aposta simples na Mega-Sena tem 1 caso favorável entre 50.063.860: P = 1/50.063.860 ≈ 0,000002%.</p>
<h4>No SSena</h4>
<p>Todo sorteio tem as combinações igualmente prováveis — por isso <strong>nenhum programa aumenta a chance de uma aposta</strong>. O SSena calcula a probabilidade (x) e o inverso (1/x) exatamente como os rótulos “Probabilidade(x)” e “(1/x)” do programa em Delphi.</p>
`,
        },

        // ---------- 7. Distribuição hipergeométrica (a fórmula do SSena) ----------
        {
            id: "hiper",
            titulo: "7. Distribuição hipergeométrica (a fórmula do SSena)",
            html: `
<h3>7. Distribuição hipergeométrica — a fórmula do SSena</h3>
<h4>Conceito</h4>
<p>Descreve sorteios <strong>sem reposição</strong>: de uma urna com <em>a</em> bolas, das quais <em>k</em> são “suas” (as dezenas apostadas), tiram-se <em>b</em> bolas. Qual a chance de exatamente <em>i</em> serem suas?</p>
<h4>Desenvolvimento teórico</h4>
<p>Casos possíveis: C(a, b) maneiras de sortear <em>b</em> dezenas. Casos favoráveis: escolher quais <em>i</em> das suas <em>k</em> dezenas saem — C(k, i) — <strong>e</strong> quais <em>b − i</em> das <em>a − k</em> dezenas que você não marcou completam o sorteio — C(a − k, b − i). Pelo princípio da contagem os dois se multiplicam. Somando para todos os <em>i</em>, a identidade de Vandermonde garante que o total é 1.</p>
<div class="formula" aria-label="p(A) = C(a−k, b−i) × C(k, i) ÷ C(a, b)">
    <span class="f-p">p(A) =</span>
    <span class="f-frac">
        <span class="f-num"><span class="f-bin"><span>a − k</span><span>b − i</span></span> × <span class="f-bin"><span>k</span><span>i</span></span></span>
        <span class="f-den"><span class="f-bin"><span>a</span><span>b</span></span></span>
    </span>
</div>
<p class="tut-legend">a = dezenas disponíveis · b = sorteadas · k = apostadas · i = acertos</p>
<h4>Exemplo (Mega-Sena, aposta de 6 dezenas)</h4>
<table class="prob-table">
    <thead><tr><th>Faixa</th><th>Cálculo</th><th>Chance</th></tr></thead>
    <tbody>
        <tr><td>Sena (i = 6)</td><td>C(54, 0)·C(6, 6)/C(60, 6) = 1/50.063.860</td><td>1 em 50.063.860</td></tr>
        <tr><td>Quina (i = 5)</td><td>C(54, 1)·C(6, 5)/C(60, 6) = 324/50.063.860</td><td>1 em 154.518</td></tr>
        <tr><td>Quadra (i = 4)</td><td>C(54, 2)·C(6, 4)/C(60, 6) = 21.465/50.063.860</td><td>1 em 2.332</td></tr>
    </tbody>
</table>
<p>Na Lotofácil (a = 25, b = 15, k = 15): 15 pontos 1 em 3.268.760; 14 pontos 1 em 21.792; 13 pontos 1 em 692; 12 pontos 1 em 59,9; 11 pontos 1 em 11,4.</p>
<h4>No SSena</h4>
<p>É a função <code>WinProbability(a, b, k, i)</code> do programa em Delphi, mantida na versão web (<code>SSENA_PROB.prob</code>). Ela alimenta o resumo da Configuração, a aba <em>Probabilidades</em> de cada jogo (com o cálculo de cada faixa) e a Calculadora (ferramenta 1).</p>
`,
        },

        // ---------- 8. Apostas múltiplas e desdobramento ----------
        {
            id: "multipla",
            titulo: "8. Apostas múltiplas e desdobramento",
            html: `
<h3>8. Apostas múltiplas e desdobramento</h3>
<h4>Conceito</h4>
<p>Marcar <em>k</em> dezenas (mais que as <em>b</em> sorteadas) equivale a fazer todas as apostas simples de <em>b</em> dezenas contidas nelas. <strong>Desdobrar</strong> é escrever essas apostas uma a uma.</p>
<h4>Desenvolvimento teórico</h4>
<p>Um cartão de <em>k</em> dezenas contém C(k, b) apostas simples; por isso a probabilidade da faixa máxima fica C(k, b) vezes maior — e o preço também é C(k, b) vezes o da aposta simples. Com <em>n</em> dezenas marcadas no volante e cartões de <em>k</em>, o desdobramento completo tem C(n, k) cartões; com <em>f</em> dezenas fixas, C(n − f, k − f).</p>
<div class="tut-formula">apostas simples em um cartão = C(k, b) &nbsp;&nbsp;|&nbsp;&nbsp; P(faixa máxima) = C(k, b)/C(a, b) &nbsp;&nbsp;|&nbsp;&nbsp; desdobramento = C(n − f, k − f)</div>
<h4>Exemplo</h4>
<p>Mega-Sena com 7 dezenas: C(7, 6) = 7 apostas → 1 em 7.151.980. Com 15 dezenas: C(15, 6) = 5.005 apostas → 1 em 10.003. Com 20 dezenas: C(20, 6) = 38.760 apostas → 1 em 1.292.</p>
<h4>No SSena</h4>
<p>O campo <em>Dezenas por cartão (k)</em>, o modo <em>Todas as combinações (desdobramento)</em>, o botão <em>📌 Fixar</em> e o aviso “só existem X cartões diferentes” usam exatamente essas contas.</p>
`,
        },

        // ---------- 9. Progressão aritmética (PA) ----------
        {
            id: "pa",
            titulo: "9. Progressão aritmética (PA)",
            html: `
<h3>9. Progressão aritmética (PA)</h3>
<h4>Conceito</h4>
<p>Sequência em que cada termo é o anterior <strong>somado</strong> a uma constante <em>r</em>, a razão. Ex.: 3, 10, 17, 24 (r = 7).</p>
<h4>Desenvolvimento teórico</h4>
<p>Aplicando a razão <em>n − 1</em> vezes a partir de a₁ chega-se ao termo geral. Para a soma, escreve-se Sₙ na ordem normal e na ordem inversa e somam-se as duas: cada par (a₁ + aₙ), (a₂ + aₙ₋₁), … tem o mesmo valor, e há <em>n</em> pares, logo 2Sₙ = n(a₁ + aₙ). É o raciocínio atribuído a Gauss menino para somar 1 + 2 + … + 100 = 5.050.</p>
<div class="tut-formula">aₙ = a₁ + (n − 1)·r &nbsp;&nbsp;|&nbsp;&nbsp; Sₙ = n·(a₁ + aₙ)/2 &nbsp;&nbsp;|&nbsp;&nbsp; 1 + 2 + … + n = n(n + 1)/2</div>
<h4>Exemplo</h4>
<p>Na Mega-Sena, a menor soma possível de um cartão é 1 + 2 + … + 6 = 6·7/2 = 21; a maior é 55 + … + 60 = 6·(55 + 60)/2 = 345; a soma média é 6·(1 + 60)/2 = 183.</p>
<h4>No SSena</h4>
<ul>
    <li><strong>📐 PA/PG</strong> no volante marca as dezenas de uma PA (ex.: <code>PA 3 7</code> → 03, 10, 17, 24, …) e mostra a soma Sₙ.</li>
    <li>O filtro <strong>Soma mín./máx.</strong> usa os limites calculados por PA, mostrados na aba <em>Probabilidades</em>.</li>
    <li>O filtro <strong>Máx. de dezenas seguidas</strong> limita a maior PA de razão 1 dentro do cartão (ex.: 07-08-09).</li>
</ul>
`,
        },

        // ---------- 10. Progressão geométrica (PG) e jogos repetidos ----------
        {
            id: "pg",
            titulo: "10. Progressão geométrica (PG) e jogos repetidos",
            html: `
<h3>10. Progressão geométrica (PG) e jogos repetidos</h3>
<h4>Conceito</h4>
<p>Sequência em que cada termo é o anterior <strong>multiplicado</strong> por uma constante <em>q</em>, a razão. Ex.: 1, 2, 4, 8, 16 (q = 2).</p>
<h4>Desenvolvimento teórico</h4>
<p>O termo geral vem de aplicar a razão <em>n − 1</em> vezes. Para a soma, calcula-se q·Sₙ − Sₙ: quase todos os termos se cancelam e sobra a₁qⁿ − a₁. Se |q| &lt; 1, qⁿ → 0 e a soma infinita converge.</p>
<p>Aplicação em probabilidade: se a chance de ganhar num concurso é <em>p</em>, a de não ganhar é 1 − p. Concursos são independentes, então não ganhar em <em>n</em> seguidos é (1 − p)ⁿ — termos de uma PG de razão q = 1 − p. A chance de o 1º prêmio vir exatamente no concurso <em>j</em> é p(1 − p)ʲ⁻¹ (<strong>distribuição geométrica</strong>), cuja média é 1/p.</p>
<div class="tut-formula">aₙ = a₁·qⁿ⁻¹ &nbsp;&nbsp;|&nbsp;&nbsp; Sₙ = a₁·(qⁿ − 1)/(q − 1) &nbsp;&nbsp;|&nbsp;&nbsp; S∞ = a₁/(1 − q), |q| &lt; 1 &nbsp;&nbsp;|&nbsp;&nbsp; P(ganhar ao menos 1 vez em n) = 1 − (1 − p)ⁿ</div>
<h4>Exemplo</h4>
<p>Mega-Sena simples, p = 1/50.063.860. Jogando 1.040 concursos (10 anos, 2 por semana): 1 − (1 − p)¹⁰⁴⁰ ≈ 0,0021%. Em média seriam precisos 50.063.860 concursos — centenas de milhares de anos.</p>
<h4>No SSena</h4>
<p>A aba <em>Probabilidades</em> mostra a chance acumulada para 1, 52, 520 e 5.200 concursos; a Calculadora tem PG (ferramenta 6) e jogos repetidos (ferramenta 7). O botão 📐 PA/PG também marca dezenas em PG (ex.: <code>PG 1 2</code> → 01, 02, 04, 08, 16, 32).</p>
`,
        },

        // ---------- 11. Valor esperado, pares e soma ----------
        {
            id: "esperanca",
            titulo: "11. Valor esperado, pares e soma",
            html: `
<h3>11. Valor esperado, pares e soma</h3>
<h4>Conceito</h4>
<p>O <strong>valor esperado</strong> (média teórica) de uma quantidade aleatória é a soma de cada valor possível vezes a sua probabilidade.</p>
<h4>Desenvolvimento teórico</h4>
<p>Pela <strong>linearidade da esperança</strong>, a média de uma soma é a soma das médias, mesmo sem independência. Cada uma das <em>k</em> dezenas de um cartão aleatório tem média (de + até)/2; logo a soma média é k·(de + até)/2. Do mesmo modo, a quantidade média de dezenas pares é k × (pares do volante)/a, e o número médio de acertos é k·b/a.</p>
<div class="tut-formula">E[X] = Σ x·P(X = x) &nbsp;&nbsp;|&nbsp;&nbsp; E[soma] = k·(de + até)/2 &nbsp;&nbsp;|&nbsp;&nbsp; E[pares] = k·(nº de pares)/a &nbsp;&nbsp;|&nbsp;&nbsp; E[acertos] = k·b/a</div>
<h4>Exemplo</h4>
<p>Mega-Sena: soma média 6·61/2 = 183; pares em média 6·30/60 = 3; acertos em média 6·6/60 = 0,6 por aposta.</p>
<h4>No SSena</h4>
<p>Os filtros <strong>Pares</strong> e <strong>Soma</strong> e a aba <em>Frequência</em> (soma média e pares por cartão dos cartões gerados) permitem comparar seus cartões com esses valores teóricos. Lembre: filtros mudam <em>quais</em> cartões você joga, não a chance de cada um.</p>
`,
        },

        // ---------- 12. Algoritmos usados no aplicativo ----------
        {
            id: "algoritmos",
            titulo: "12. Algoritmos usados no aplicativo",
            html: `
<h3>12. Algoritmos usados no aplicativo</h3>
<ul>
    <li><strong>Enumeração lexicográfica de combinações:</strong> os índices (i₁ &lt; i₂ &lt; … &lt; iₚ) avançam como um hodômetro — aumenta-se o último índice que ainda pode crescer e reinicia-se os seguintes. Gera as C(n, p) combinações em ordem, sem repetição (modo desdobramento).</li>
    <li><strong>Gerador de números aleatórios:</strong> o SSena usa <code>crypto.getRandomValues</code>, o gerador criptográfico do navegador (o Delphi usava <code>Random</code>, um gerador pseudoaleatório comum). Para sortear um inteiro de 0 a n − 1 sem viés, descartam-se os valores de 32 bits acima do maior múltiplo de n (amostragem por rejeição); assim cada dezena tem exatamente a mesma probabilidade 1/n.</li>
    <li><strong>Embaralhamento de Fisher–Yates:</strong> sorteia <em>p</em> elementos distintos trocando cada posição <em>i</em> com uma posição aleatória de <em>i</em> em diante; cada um dos A(n, p) resultados ordenados tem a mesma chance, 1/A(n, p), e portanto cada combinação tem chance 1/C(n, p) (painel 🎲 Números aleatórios, dezenas aleatórias e cartões aleatórios).</li>
    <li><strong>Amostragem com rejeição:</strong> quando C(n, k) é enorme, sorteiam-se cartões e descartam-se os repetidos (o contador “Rpt” do programa em Delphi). Pelo <em>paradoxo do aniversário</em>, repetições começam a aparecer quando o número de cartões se aproxima de √C(n, k).</li>
    <li><strong>Enumerar e sortear:</strong> quando C(n, k) ≤ 200.000, todas as combinações são listadas e o SSena sorteia entre elas — assim nunca falta cartão nem há repetição.</li>
    <li><strong>Aritmética exata com BigInt:</strong> C(n, p) é calculado pela forma multiplicativa r = r·(n − p + i)/i, sempre inteira a cada passo, sem perder precisão.</li>
    <li><strong>Conferência:</strong> para cada cartão conta-se a interseção com as dezenas sorteadas (|cartão ∩ sorteio|) e monta-se o histograma de acertos — o mesmo relatório “Encontrado N cartões com X dezena(s)” do Delphi.</li>
    <li><strong>Sorteio ponderado (roleta):</strong> no modo “ponderado pelo histórico”, cada dezena recebe um peso wᵢ; sorteia-se um número r entre 0 e Σw e escolhe-se a dezena em cuja faixa acumulada r cai; ela sai da lista e repete-se até completar o cartão (sem reposição).</li>
    <li><strong>Conferência no histórico com bits:</strong> cada cartão e cada concurso viram um conjunto de bits (uma palavra de 32 bits para cada 32 dezenas); os acertos são a contagem de bits 1 de (cartão AND concurso). Assim milhares de cartões são conferidos em milhares de concursos em instantes.</li>
    <li><strong>Leitura da planilha .xlsx:</strong> o arquivo do “Download de resultados” da CAIXA é um ZIP com XML; o SSena lê o índice do ZIP, descompacta com <code>DecompressionStream</code> do navegador e lê as linhas da planilha — sem nenhuma biblioteca.</li>
</ul>
`,
        },

        // ---------- 13. Estatística dos resultados (histórico) ----------
        {
            id: "estatistica",
            titulo: "13. Estatística dos resultados (histórico)",
            html: `
<h3>13. Estatística dos resultados (histórico)</h3>
<h4>Conceito</h4>
<p>Com os resultados de <em>n</em> concursos, conta-se quantas vezes cada dezena saiu (a <strong>frequência fᵢ</strong>) — como a planilha “Dezenas que mais saíram”. A estatística diz se essas diferenças são normais para um sorteio justo.</p>
<h4>Desenvolvimento teórico</h4>
<p>Num concurso, uma dezena é sorteada com probabilidade <strong>p = b/a</strong> (Mega-Sena: 6/60 = 0,1). Em <em>n</em> concursos independentes, a frequência segue a <strong>distribuição binomial</strong>: média (valor esperado) E = n·p e desvio padrão σ = √(n·p·(1−p)). Pela aproximação normal, cerca de 95% das dezenas ficam entre E − 2σ e E + 2σ. O <strong>escore z</strong> = (f − E)/σ mede quantos desvios padrão a dezena está acima ou abaixo do esperado.</p>
<p>Para olhar todas as dezenas juntas usa-se o <strong>teste qui-quadrado</strong>. Como as b dezenas de um concurso saem sem reposição, as frequências são levemente dependentes (a soma é sempre n·b); a forma corrigida é χ² = (a−1)/(a·n·p·(1−p)) · Σ(fᵢ − E)², com a − 1 graus de liberdade. Se χ² fica perto de a − 1, as diferenças são do tamanho que o acaso produz; o <strong>valor-p</strong> é a chance de um sorteio justo dar um χ² tão grande ou maior.</p>
<p>O <strong>atraso</strong> (concursos sem sair) segue a <strong>distribuição geométrica</strong>: P(atraso ≥ t) = (1 − p)ᵗ, uma <strong>progressão geométrica</strong> de razão (1 − p). O atraso médio entre duas saídas é 1/p. Como a razão é sempre a mesma, uma dezena atrasada não fica “devendo”: o sorteio não tem memória.</p>
<div class="tut-formula">E = n·p &nbsp;|&nbsp; σ = √(n·p·(1−p)) &nbsp;|&nbsp; z = (f − E)/σ &nbsp;|&nbsp; χ² = (a−1)/(a·n·p·(1−p)) · Σ(fᵢ − E)² &nbsp;|&nbsp; P(atraso ≥ t) = (1 − p)ᵗ</div>
<h4>Exemplo</h4>
<p>Lotofácil, 3.845 concursos: p = 15/25 = 0,6, E = 2.307 e σ ≈ 30,4. A dezena 20 saiu 2.395 vezes (z ≈ +2,9) e a 16, 2.201 (z ≈ −3,5); χ² ≈ 56 com 24 graus de liberdade (valor-p &lt; 0,001). Na Quina (7.177 concursos) o χ² ≈ 101 com 79 graus de liberdade fica no limite do acaso (valor-p ≈ 0,05).</p>
<h4>No SSena</h4>
<p>Na aba <strong>📈 Resultados</strong> de cada jogo: frequência, %, desvio em σ, atraso e maior atraso de cada dezena no período escolhido (por ano ou últimos concursos); o teste qui-quadrado; a soma média (soma da PA) e os pares comparados com o esperado; as <strong>Dezenas para jogar</strong> (quentes, frias, atrasadas, equilibrado ou 🎲 aleatório ponderado), que vão para o volante com <strong>✔ Marcar</strong>; e o painel 🎲 <em>Números aleatórios</em> com a opção <strong>Ponderado pelo histórico</strong>, em que o peso de cada dezena é 2<sup>z</sup> (cada desvio padrão acima da média dobra a chance). Lembre: escolher pelo histórico muda <em>quais</em> dezenas você joga, não a probabilidade de ganhar — cada cartão continua com chance 1/C(a, b).</p>
`,
        },

        // ---------- Exercícios resolvidos ----------
        {
            id: "exercicios",
            titulo: "Exercícios resolvidos",
            html: `
<h3>Exercícios resolvidos</h3>
<details><summary>1. Quantos cartões diferentes de 6 dezenas cabem em 10 dezenas marcadas?</summary><p>C(10, 6) = 10!/(6!·4!) = (10·9·8·7)/(4·3·2·1) = 210 cartões.</p></details>
<details><summary>2. Com 2 dezenas fixas e 10 marcadas (além das fixas), quantos cartões de 6 dezenas existem?</summary><p>Faltam 6 − 2 = 4 dezenas, escolhidas entre 10: C(10, 4) = 210 cartões.</p></details>
<details><summary>3. Qual a chance de acertar a quina na Quina apostando 7 dezenas?</summary><p>p = C(73, 0)·C(7, 5)/C(80, 5) = 21/24.040.016 → 1 em 1.144.763.</p></details>
<details><summary>4. Qual a menor soma possível de um cartão da Lotofácil?</summary><p>As 15 menores dezenas formam a PA 1, 2, …, 15: S = 15·(1 + 15)/2 = 120. A maior é 11 + … + 25 = 15·(11 + 25)/2 = 270.</p></details>
<details><summary>5. Por que a Lotomania premia quem acerta 0 dezenas?</summary><p>Apostando 50 de 100 dezenas, errar todas as 20 sorteadas tem a mesma chance de acertar todas: C(50, 0)·C(50, 20)/C(100, 20) = C(50, 20)·C(50, 0)/C(100, 20) — pela simetria, 1 em 11.372.636 nos dois casos.</p></details>
<details><summary>6. Uma pessoa joga a Lotofácil 3 vezes por semana durante 1 ano. Qual a chance de fazer 15 pontos ao menos uma vez?</summary><p>p = 1/3.268.760, n = 156: 1 − (1 − p)¹⁵⁶ ≈ 156·p ≈ 0,0048% (para p pequeno, 1 − (1 − p)ⁿ ≈ n·p).</p></details>
`,
        },
    ];

    /** Monta o índice e os capítulos na primeira vez que a página é aberta. */
    let montado = false;
    const abrir = () => {
        if (montado) return;
        montado = true;
        document.getElementById("tut-indice").innerHTML = CAPITULOS.map((c) => `<a href="#tutorial" data-ir="tut-${c.id}">${c.titulo}</a>`).join("");
        document.getElementById("tut-corpo").innerHTML = CAPITULOS.map((c) => `<article class="tut" id="tut-${c.id}">${c.html}</article>`).join("");
    };

    return { abrir };
})();

SSENA_TUTORIAL.capitulo("hiper", "7. Distribuição hipergeométrica (a fórmula do SSena)", `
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
`);

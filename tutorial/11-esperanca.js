SSENA_TUTORIAL.capitulo("esperanca", "11. Valor esperado, pares e soma", `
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
`);

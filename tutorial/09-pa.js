SSENA_TUTORIAL.capitulo("pa", "9. Progressão aritmética (PA)", `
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
`);

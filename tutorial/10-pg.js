SSENA_TUTORIAL.capitulo("pg", "10. Progressão geométrica (PG) e jogos repetidos", `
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
`);

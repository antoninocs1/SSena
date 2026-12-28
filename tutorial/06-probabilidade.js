SSENA_TUTORIAL.capitulo("probabilidade", "6. Probabilidade clássica", `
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
`);

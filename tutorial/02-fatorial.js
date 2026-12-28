SSENA_TUTORIAL.capitulo("fatorial", "2. Fatorial", `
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
`);

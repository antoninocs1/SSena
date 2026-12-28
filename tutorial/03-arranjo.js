SSENA_TUTORIAL.capitulo("arranjo", "3. Arranjo simples", `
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
`);

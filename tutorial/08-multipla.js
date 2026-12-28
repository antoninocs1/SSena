SSENA_TUTORIAL.capitulo("multipla", "8. Apostas múltiplas e desdobramento", `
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
`);

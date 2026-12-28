SSENA_TUTORIAL.capitulo("combinacao", "4. Combinação e números binomiais", `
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
`);

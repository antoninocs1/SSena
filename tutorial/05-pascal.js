SSENA_TUTORIAL.capitulo("pascal", "5. Triângulo de Pascal e binômio de Newton", `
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
`);

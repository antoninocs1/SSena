SSENA_TUTORIAL.capitulo("exercicios", "Exercícios resolvidos", `
<h3>Exercícios resolvidos</h3>
<details><summary>1. Quantos cartões diferentes de 6 dezenas cabem em 10 dezenas marcadas?</summary><p>C(10, 6) = 10!/(6!·4!) = (10·9·8·7)/(4·3·2·1) = 210 cartões.</p></details>
<details><summary>2. Com 2 dezenas fixas e 10 marcadas (além das fixas), quantos cartões de 6 dezenas existem?</summary><p>Faltam 6 − 2 = 4 dezenas, escolhidas entre 10: C(10, 4) = 210 cartões.</p></details>
<details><summary>3. Qual a chance de acertar a quina na Quina apostando 7 dezenas?</summary><p>p = C(73, 0)·C(7, 5)/C(80, 5) = 21/24.040.016 → 1 em 1.144.763.</p></details>
<details><summary>4. Qual a menor soma possível de um cartão da Lotofácil?</summary><p>As 15 menores dezenas formam a PA 1, 2, …, 15: S = 15·(1 + 15)/2 = 120. A maior é 11 + … + 25 = 15·(11 + 25)/2 = 270.</p></details>
<details><summary>5. Por que a Lotomania premia quem acerta 0 dezenas?</summary><p>Apostando 50 de 100 dezenas, errar todas as 20 sorteadas tem a mesma chance de acertar todas: C(50, 0)·C(50, 20)/C(100, 20) = C(50, 20)·C(50, 0)/C(100, 20) — pela simetria, 1 em 11.372.636 nos dois casos.</p></details>
<details><summary>6. Uma pessoa joga a Lotofácil 3 vezes por semana durante 1 ano. Qual a chance de fazer 15 pontos ao menos uma vez?</summary><p>p = 1/3.268.760, n = 156: 1 − (1 − p)¹⁵⁶ ≈ 156·p ≈ 0,0048% (para p pequeno, 1 − (1 − p)ⁿ ≈ n·p).</p></details>
`);

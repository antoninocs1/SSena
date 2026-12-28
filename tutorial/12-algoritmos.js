SSENA_TUTORIAL.capitulo("algoritmos", "12. Algoritmos usados no aplicativo", `
<h3>12. Algoritmos usados no aplicativo</h3>
<ul>
    <li><strong>Enumeração lexicográfica de combinações:</strong> os índices (i₁ &lt; i₂ &lt; … &lt; iₚ) avançam como um hodômetro — aumenta-se o último índice que ainda pode crescer e reinicia-se os seguintes. Gera as C(n, p) combinações em ordem, sem repetição (modo desdobramento).</li>
    <li><strong>Gerador de números aleatórios:</strong> o SSena usa <code>crypto.getRandomValues</code>, o gerador criptográfico do navegador (o Delphi usava <code>Random</code>, um gerador pseudoaleatório comum). Para sortear um inteiro de 0 a n − 1 sem viés, descartam-se os valores de 32 bits acima do maior múltiplo de n (amostragem por rejeição); assim cada dezena tem exatamente a mesma probabilidade 1/n.</li>
    <li><strong>Embaralhamento de Fisher–Yates:</strong> sorteia <em>p</em> elementos distintos trocando cada posição <em>i</em> com uma posição aleatória de <em>i</em> em diante; cada um dos A(n, p) resultados ordenados tem a mesma chance, 1/A(n, p), e portanto cada combinação tem chance 1/C(n, p) (painel 🎲 Números aleatórios, dezenas aleatórias e cartões aleatórios).</li>
    <li><strong>Amostragem com rejeição:</strong> quando C(n, k) é enorme, sorteiam-se cartões e descartam-se os repetidos (o contador “Rpt” do programa em Delphi). Pelo <em>paradoxo do aniversário</em>, repetições começam a aparecer quando o número de cartões se aproxima de √C(n, k).</li>
    <li><strong>Enumerar e sortear:</strong> quando C(n, k) ≤ 200.000, todas as combinações são listadas e o SSena sorteia entre elas — assim nunca falta cartão nem há repetição.</li>
    <li><strong>Aritmética exata com BigInt:</strong> C(n, p) é calculado pela forma multiplicativa r = r·(n − p + i)/i, sempre inteira a cada passo, sem perder precisão.</li>
    <li><strong>Conferência:</strong> para cada cartão conta-se a interseção com as dezenas sorteadas (|cartão ∩ sorteio|) e monta-se o histograma de acertos — o mesmo relatório “Encontrado N cartões com X dezena(s)” do Delphi.</li>
    <li><strong>Sorteio ponderado (roleta):</strong> no modo “ponderado pelo histórico”, cada dezena recebe um peso wᵢ; sorteia-se um número r entre 0 e Σw e escolhe-se a dezena em cuja faixa acumulada r cai; ela sai da lista e repete-se até completar o cartão (sem reposição).</li>
    <li><strong>Conferência no histórico com bits:</strong> cada cartão e cada concurso viram um conjunto de bits (uma palavra de 32 bits para cada 32 dezenas); os acertos são a contagem de bits 1 de (cartão AND concurso). Assim milhares de cartões são conferidos em milhares de concursos em instantes.</li>
    <li><strong>Leitura da planilha .xlsx:</strong> o arquivo do “Download de resultados” da CAIXA é um ZIP com XML; o SSena lê o índice do ZIP, descompacta com <code>DecompressionStream</code> do navegador e lê as linhas da planilha — sem nenhuma biblioteca.</li>
</ul>
`);

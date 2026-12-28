// SSena — gerador: abas Probabilidades (cálculos passo a passo) e Frequência (mapa de calor dos cartões).
// Recebe o contexto G montado em gerador.js e devolve as funções que os outros módulos usam.
(window.SSENA_GERADOR ||= {}).probabilidades = (G) => {
    "use strict";
    const { S, R, LIVRE, P, $, universo, total, faixas, isLetra, cmpTok, analisar, escapeHtml } = G;

    // ---------- Probabilidades (abas "Probabilidades", "Fórmula (1)" e "Fórmulas (2)" do Delphi) ----------
    /** n! por extenso curto: 6! = 6 × 5 × 4 × 3 × 2 × 1 */
    const fatorialTexto = (n) => (n <= 1 ? "1" : n <= 8 ? Array.from({ length: n }, (_, i) => n - i).join(" × ") : `${n} × ${n - 1} × … × 2 × 1`);
    /** C(n, p) = n·(n−1)·…·(n−p+1) / p! */
    const binomPasso = (n, p) => {
        const q = Math.min(p, n - p);
        if (q <= 0) return `C(${n}, ${p}) = 1`;
        const fatores = q <= 6 ? Array.from({ length: q }, (_, i) => n - i).join("·") : `${n}·${n - 1}·…·${n - q + 1}`;
        return `C(${n}, ${p}) = ${n}! / (${p}!·${n - p}!) = (${fatores}) / ${q}! = ${P.fmtInt(P.binom(n, p))}`;
    };
    let mostrarTodas = false;

    const renderProbabilidades = () => {
        const a = total(), b = S.b, k = S.k;
        const fx = faixas();
        const iMax = Math.min(k, b);
        const lista = mostrarTodas
            ? Array.from({ length: iMax + 1 }, (_, n) => iMax - n).map((i) => [i, (fx.find(([x]) => x === i) || [i, `${i} acerto(s)`])[1]])
            : fx;
        const pSimples = P.prob(a, b, b, Math.min(b, a));
        const linhas = lista.map(([i, nome]) => {
            const p = P.prob(a, b, k, i);
            return `<tr class="${fx.some(([x]) => x === i) ? "premio" : ""}"><td>${escapeHtml(nome)}</td><td>${i}</td><td>${P.fmtPct(p)}</td><td>${P.fmtUmEm(p)}</td>
                <td class="passo">C(${a - k}, ${b - i})·C(${k}, ${i}) / C(${a}, ${b}) = ${P.fmtInt(P.binom(a - k, b - i) * P.binom(k, i))} / ${P.fmtInt(P.binom(a, b))}</td></tr>`;
        }).join("");
        const somaPA = (n, a1, an) => (n * (a1 + an)) / 2;
        const nums = universo().filter((t) => !isLetra(t)).map(Number);
        const kn = Math.min(k, nums.length);
        const somaMin = somaPA(kn, nums[0], nums[kn - 1] ?? 0);
        const somaMax = somaPA(kn, nums[nums.length - kn] ?? 0, nums[nums.length - 1] ?? 0);
        const iTop = Math.min(k, b);
        const pTop = P.prob(a, b, k, iTop);
        const porSemana = R.porSemana || 2;
        const anos = pTop ? 1 / pTop / (porSemana * 52) : Infinity;

        $("probabilidades").innerHTML = `
            <div class="prob-head">
                <div class="valores">
                    <span><b>a</b> = ${a} <small>dezenas disponíveis</small></span>
                    <span><b>b</b> = ${b} <small>sorteadas</small></span>
                    <span><b>k</b> = ${k} <small>apostadas</small></span>
                </div>
                <div class="formula-mini" aria-label="p(A) = C(a−k, b−i) × C(k, i) ÷ C(a, b)">
                    p(A) = <span class="fr"><span>C(a − k, b − i) × C(k, i)</span><span>C(a, b)</span></span>
                </div>
            </div>
            <table class="tabela prob">
                <thead><tr><th>Faixa</th><th>i</th><th>Probabilidade (x)</th><th>(1/x)</th><th class="passo">Cálculo</th></tr></thead>
                <tbody>${linhas}</tbody>
            </table>
            <button type="button" class="link" id="btn-todas-faixas">${mostrarTodas ? "Mostrar só as faixas de prêmio" : "Mostrar todos os acertos (0 a " + iMax + ")"}</button>

            <h3>Números binomiais (combinações)</h3>
            <ul class="mat">
                <li><b>Total de resultados possíveis do sorteio:</b> ${binomPasso(a, b)}</li>
                ${k !== b ? `<li><b>Nº de combinações possíveis com ${k} dezenas:</b> ${binomPasso(a, k)}</li>` : ""}
                ${k > b ? `<li><b>Apostas simples dentro de um cartão de ${k} dezenas:</b> ${binomPasso(k, b)} — por isso ${k} dezenas valem por ${P.fmtInt(P.binom(k, b))} apostas de ${b}.</li>` : ""}
                <li><b>Fatorial:</b> n! = n·(n − 1)·(n − 2)·…·3·2·1 &nbsp;→&nbsp; ${b}! = ${fatorialTexto(b)} = ${P.fmtInt(P.fatorial(b))}</li>
                <li><b>Combinação × arranjo:</b> na loteria a ordem não importa. Arranjos A(${a}, ${b}) = ${a}!/(${a - b})! = ${P.fmtShort(P.arranjo(a, b))}; dividindo pelas ${P.fmtInt(P.fatorial(b))} ordens possíveis (${b}!) chega-se a C(${a}, ${b}) = ${P.fmtShort(P.binom(a, b))}.</li>
            </ul>

            <h3>Progressões aplicadas</h3>
            <ul class="mat">
                <li><b>PA — soma das dezenas de um cartão:</b> as ${kn} menores formam uma PA de razão 1: S = n(a₁ + aₙ)/2 = ${kn}·(${nums[0]} + ${nums[kn - 1]})/2 = <strong>${somaMin}</strong>; as ${kn} maiores: <strong>${somaMax}</strong>; a soma média é ${kn}·(${nums[0]} + ${nums[nums.length - 1]})/2 = <strong>${somaPA(kn, nums[0], nums[nums.length - 1])}</strong>. Use isso nos <em>Filtros → Soma</em>.</li>
                <li><b>PA — dezenas seguidas:</b> uma sequência como 07-08-09 é uma PA de razão 1; o filtro <em>Máx. de dezenas seguidas</em> limita o tamanho dessa PA no cartão. Para marcar dezenas em PA ou PG use <em>📐 PA/PG</em>.</li>
                <li><b>PG — jogar várias vezes:</b> a chance de <em>não</em> acertar ${escapeHtml((fx.find(([x]) => x === iTop) || [0, `${iTop} acertos`])[1].toLowerCase())} em n concursos é (1 − p)ⁿ, uma PG de razão q = 1 − p. A chance de acertar pelo menos uma vez é 1 − (1 − p)ⁿ:
                    ${[1, 52, 520, 5200].map((n) => `<span class="pg">n = ${P.fmtInt(n)} → ${P.fmtPct(1 - Math.pow(1 - pTop, n))}</span>`).join("")}
                    — em média é preciso 1/p = ${P.fmtUmEm(pTop).replace("1 em ", "")} concursos${Number.isFinite(anos) && anos >= 1 ? ` (≈ ${P.fmtShort(Math.round(anos))} anos com ${porSemana} concursos por semana)` : ""}.</li>
                <li><b>Comparação:</b> ${k > b ? `com ${k} dezenas a chance é ${(pTop / pSimples).toLocaleString("pt-BR", { maximumFractionDigits: 2 })} vezes a de uma aposta simples de ${b}, que é ${P.fmtUmEm(pSimples)}.` : `uma aposta simples de ${b} dezenas tem chance de ${P.fmtUmEm(pSimples)}.`}</li>
            </ul>
            <p class="dica">Para fazer outras contas (fatorial, Pascal, PA, PG) abra <strong>Calculadora</strong> no menu do SSena.</p>`;
        $("btn-todas-faixas").addEventListener("click", () => { mostrarTodas = !mostrarTodas; renderProbabilidades(); });
    };

    // ---------- Frequência das dezenas nos cartões ----------
    const contarFrequencia = (cartoes) => {
        const freq = new Map(universo().map((t) => [t, 0]));
        cartoes.forEach((c) => c.dz.forEach((t) => freq.set(t, (freq.get(t) || 0) + 1)));
        return freq;
    };
    const renderFrequencia = () => {
        const { cartoes } = G.lerCartoes();
        const box = $("frequencia");
        if (!cartoes.length) {
            box.innerHTML = `<p class="vazio">A frequência mostra quantas vezes cada dezena aparece nos cartões do editor.</p>`;
            return;
        }
        const freq = contarFrequencia(cartoes);
        const max = Math.max(1, ...freq.values());
        const somaTotal = [...freq.values()].reduce((s, v) => s + v, 0);
        const ordem = [...freq.entries()].sort((x, y) => y[1] - x[1] || cmpTok(x[0], y[0]));
        const usadas = ordem.filter(([, c]) => c > 0);
        const estat = cartoes.map((c) => analisar(c.dz));
        const media = (arr) => arr.reduce((s, v) => s + v, 0) / (arr.length || 1);
        box.innerHTML = `
            <p>${P.fmtInt(cartoes.length)} cartões · ${P.fmtInt(somaTotal)} dezenas apostadas · ${usadas.length} dezenas diferentes.
               Soma média dos cartões: <strong>${media(estat.map((e) => e.soma)).toLocaleString("pt-BR", { maximumFractionDigits: 1 })}</strong> ·
               pares por cartão: <strong>${media(estat.map((e) => e.pares)).toLocaleString("pt-BR", { maximumFractionDigits: 2 })}</strong></p>
            <div class="heat" style="--cols:${LIVRE ? 10 : R.colunas}">
                ${[...freq.entries()].map(([t, c]) => `<span class="hc" style="--h:${(c / max).toFixed(3)}" title="${t}: ${c} vez(es)"><b>${t}</b><small>${c}</small></span>`).join("")}
            </div>
            <p><strong>Mais usadas:</strong> ${usadas.slice(0, 10).map(([t, c]) => `${t} (${c})`).join(", ") || "—"}</p>
            <p><strong>Menos usadas:</strong> ${ordem.slice(-10).reverse().map(([t, c]) => `${t} (${c})`).join(", ")}</p>`;
    };

    return { renderProbabilidades, renderFrequencia, contarFrequencia };
};

// Calculadora da matemática da loteria (página "Calculadora" do SSena).
// Probabilidade, fatorial, binomial/arranjo, triângulo de Pascal, PA, PG e jogos repetidos,
// sempre com o passo a passo. A teoria está na página "Tutorial de Matemática".
(() => {
    const $ = (id) => document.getElementById(id);
    const P = window.SSENA_PROB;
    const games = window.SSENA_JOGOS || [];
    if (!$("page-calculadora")) return;

    const esc = (t) => String(t).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
    const int = (el, min = 0, max = Infinity) => Math.min(max, Math.max(min, Math.trunc(Number(el.value) || 0)));
    const real = (el) => (Number.isFinite(Number(el.value)) ? Number(el.value) : 0);
    const nf = (x, d = 6) => (Number.isInteger(x) && Math.abs(x) < 1e15 ? P.fmtInt(x) : Math.abs(x) >= 1e15 || (x !== 0 && Math.abs(x) < 1e-6)
        ? x.toExponential(4).replace(".", ",") : x.toLocaleString("pt-BR", { maximumFractionDigits: d }));
    const fat = (n) => { let r = 1n; for (let i = 2; i <= n; i++) r *= BigInt(i); return r; };
    const arr = (n, p) => { let r = 1n; for (let i = 0; i < p; i++) r *= BigInt(n - i); return r; };
    const bigTxt = (b) => {
        const s = b.toString();
        if (s.length <= 30) return P.fmtInt(b);
        return `${s[0]},${s.slice(1, 5)} × 10<sup>${s.length - 1}</sup> <small>(${s.length} algarismos)</small>`;
    };
    const opcoesJogos = (sel) => (sel.innerHTML = games.map((g) => `<option value="${g.id}">${esc(g.title)}</option>`).join(""));
    const on = (ids, fn) => ids.forEach((id) => $(id).addEventListener("input", fn));

    // ---------- 1. Probabilidade (hipergeométrica) ----------
    const c = { jogo: $("calc-jogo"), a: $("calc-a"), b: $("calc-b"), k: $("calc-k"), out: $("calc-out") };
    opcoesJogos(c.jogo);
    const jogoDe = (sel) => games.find((g) => g.id === sel.value) || games[0];
    const renderProb = () => {
        const g = jogoDe(c.jogo);
        const a = int(c.a, 1, 500), b = int(c.b, 1, 500), k = int(c.k, 1, 500);
        if (b > a || k > a) { c.out.innerHTML = `<p class="calc-err">Os valores precisam respeitar b ≤ a e k ≤ a.</p>`; return; }
        const r = g.regras;
        const oficial = !r.livre && r.ate - r.de + 1 === a && r.sorteadas === b;
        const iMax = Math.min(b, k);
        const faixas = oficial ? r.faixas.filter(([i]) => i <= iMax) : Array.from({ length: iMax + 1 }, (_, n) => [iMax - n, `${iMax - n} acerto(s)`]);
        const den = P.binom(a, b);
        let soma = 0;
        const todas = Array.from({ length: iMax + 1 }, (_, i) => P.prob(a, b, k, i));
        todas.forEach((p) => (soma += p));
        c.out.innerHTML = `
            <p>Resultados possíveis do sorteio: C(${a}, ${b}) = <strong>${P.fmtInt(den)}</strong> (${P.fmtShort(den)})</p>
            ${k > b ? `<p>Um cartão de ${k} dezenas contém C(${k}, ${b}) = <strong>${P.fmtInt(P.binom(k, b))}</strong> apostas simples de ${b}.</p>` : ""}
            <table class="prob-table">
                <thead><tr><th>Faixa</th><th>i</th><th>Casos favoráveis C(a−k, b−i)·C(k, i)</th><th>Probabilidade (x)</th><th>1/x</th></tr></thead>
                <tbody>${faixas.map(([i, nome]) => {
                    const fav = P.binom(a - k, b - i) * P.binom(k, i);
                    const p = P.prob(a, b, k, i);
                    return `<tr><td>${esc(nome)}</td><td>${i}</td><td>C(${a - k}, ${b - i})·C(${k}, ${i}) = ${P.fmtInt(fav)}</td><td>${P.fmtPct(p)}</td><td>${P.fmtUmEm(p)}</td></tr>`;
                }).join("")}</tbody>
            </table>
            <p class="calc-note">Conferência: somando as probabilidades de i = 0 até ${iMax} acertos dá ${nf(soma, 10)} (identidade de Vandermonde: Σ C(a−k, b−i)·C(k, i) = C(a, b)).</p>`;
    };
    c.jogo.addEventListener("change", () => {
        const r = jogoDe(c.jogo).regras;
        c.a.value = r.ate - r.de + 1; c.b.value = r.sorteadas; c.k.value = r.padrao;
        renderProb();
    });
    on(["calc-a", "calc-b", "calc-k"], renderProb);

    // ---------- 2. Fatorial ----------
    const renderFat = () => {
        const n = int($("fat-n"), 0, 1000);
        const f = fat(n);
        const passos = n <= 1 ? "1 (por definição, 0! = 1! = 1)" : n <= 12 ? Array.from({ length: n }, (_, i) => n - i).join(" × ") : `${n} × ${n - 1} × ${n - 2} × … × 2 × 1`;
        const stirling = n > 0 ? Math.sqrt(2 * Math.PI * n) * Math.pow(n / Math.E, n) : 1;
        $("fat-out").innerHTML = `
            <p>${n}! = ${passos} = <strong>${bigTxt(f)}</strong></p>
            <p class="calc-note">Recorrência: n! = n × (n − 1)! → ${n}! = ${n} × ${Math.max(0, n - 1)}!.
            ${n > 0 && n <= 170 ? `Aproximação de Stirling √(2πn)(n/e)ⁿ ≈ ${nf(stirling, 2)} (erro de ${nf(Math.abs(stirling - Number(f)) / Number(f) * 100, 3)}%).` : ""}</p>`;
    };
    on(["fat-n"], renderFat);

    // ---------- 3. Binomial e arranjo ----------
    const renderBin = () => {
        const n = int($("bin-n"), 0, 1000), p = int($("bin-p"), 0, 1000);
        const out = $("bin-out");
        if (p > n) { out.innerHTML = `<p class="calc-err">p não pode ser maior que n (C(n, p) = 0).</p>`; return; }
        const q = Math.min(p, n - p);
        const num = q === 0 ? "1" : q <= 6 ? Array.from({ length: q }, (_, i) => n - i).join(" × ") : `${n} × ${n - 1} × … × ${n - q + 1}`;
        const C = P.binom(n, p), A = arr(n, p);
        out.innerHTML = `
            <p><b>Combinação</b> (a ordem não importa): C(${n}, ${p}) = ${n}! / (${p}! · ${n - p}!)
               = (${num}) / ${q}! = <strong>${bigTxt(C)}</strong>${C >= 1000n ? ` <small>(${P.fmtShort(C)})</small>` : ""}</p>
            <p><b>Arranjo</b> (a ordem importa): A(${n}, ${p}) = ${n}! / ${n - p}! = <strong>${bigTxt(A)}</strong></p>
            <p class="calc-note">A(n, p) = C(n, p) × p! → ${bigTxt(A)} = ${bigTxt(C)} × ${P.fmtInt(fat(p))}.
            Simetria: C(${n}, ${p}) = C(${n}, ${n - p}).
            ${n >= 1 && p >= 1 ? `Relação de Stifel: C(${n}, ${p}) = C(${n - 1}, ${p - 1}) + C(${n - 1}, ${p}) = ${bigTxt(P.binom(n - 1, p - 1))} + ${bigTxt(P.binom(n - 1, p))}.` : ""}</p>`;
    };
    on(["bin-n", "bin-p"], renderBin);

    // ---------- 4. Triângulo de Pascal ----------
    const renderPascal = () => {
        const linhas = int($("pas-n"), 1, 20), hn = int($("pas-hn"), 0, 20), hp = int($("pas-hp"), 0, 20);
        let html = "";
        for (let n = 0; n < Math.max(linhas, hn + 1) && n <= 20; n++) {
            let row = "";
            for (let p = 0; p <= n; p++) {
                const cls = n === hn && p === hp ? "hl" : n === hn - 1 && (p === hp - 1 || p === hp) ? "hl2" : "";
                row += `<span class="${cls}" title="C(${n}, ${p})">${P.fmtInt(P.binom(n, p))}</span>`;
            }
            html += `<div class="pas-row"><em>n=${n}</em>${row}<small>Σ = 2<sup>${n}</sup> = ${P.fmtInt(2n ** BigInt(n))}</small></div>`;
        }
        $("pas-out").innerHTML = `<div class="pascal">${html}</div>
            <p class="calc-note">${hp <= hn
                ? `Em destaque C(${hn}, ${hp}) = ${P.fmtInt(P.binom(hn, hp))}${hn > 0 && hp > 0 ? `, a soma dos dois números de cima: ${P.fmtInt(P.binom(hn - 1, hp - 1))} + ${P.fmtInt(P.binom(hn - 1, hp))} (relação de Stifel)` : ""}.`
                : "p maior que n: fora do triângulo."}
            A linha n dá os coeficientes do binômio de Newton (x + y)ⁿ e soma 2ⁿ.</p>`;
    };
    on(["pas-n", "pas-hn", "pas-hp"], renderPascal);

    // ---------- 5. PA ----------
    const renderPA = () => {
        const a1 = real($("pa-a1")), r = real($("pa-r")), n = int($("pa-n"), 1, 10000);
        const an = a1 + (n - 1) * r;
        const sn = (n * (a1 + an)) / 2;
        const termos = Array.from({ length: Math.min(n, 30) }, (_, i) => nf(a1 + i * r));
        $("pa-out").innerHTML = `
            <p>Termos: ${termos.join("; ")}${n > 30 ? "; …" : ""}</p>
            <p>Termo geral: aₙ = a₁ + (n − 1)·r = ${nf(a1)} + (${n} − 1)·${nf(r)} = <strong>${nf(an)}</strong></p>
            <p>Soma: Sₙ = n·(a₁ + aₙ)/2 = ${n}·(${nf(a1)} + ${nf(an)})/2 = <strong>${nf(sn)}</strong></p>
            <p class="calc-note">No SSena: a soma das ${n} menores dezenas de um volante que começa em 1 é ${n}·(1 + ${n})/2 = ${nf((n * (n + 1)) / 2)} — o menor valor possível para o filtro <em>Soma</em> com cartões de ${n} dezenas.</p>`;
    };
    on(["pa-a1", "pa-r", "pa-n"], renderPA);

    // ---------- 6. PG ----------
    const renderPG = () => {
        const a1 = real($("pg-a1")), q = real($("pg-q")), n = int($("pg-n"), 1, 1000);
        const an = a1 * Math.pow(q, n - 1);
        const sn = q === 1 ? a1 * n : (a1 * (Math.pow(q, n) - 1)) / (q - 1);
        const termos = Array.from({ length: Math.min(n, 20) }, (_, i) => nf(a1 * Math.pow(q, i)));
        const inf = Math.abs(q) < 1 ? `<p>Como |q| &lt; 1, a soma infinita converge: S∞ = a₁/(1 − q) = ${nf(a1)}/(1 − ${nf(q)}) = <strong>${nf(a1 / (1 - q))}</strong></p>` : "";
        $("pg-out").innerHTML = `
            <p>Termos: ${termos.join("; ")}${n > 20 ? "; …" : ""}</p>
            <p>Termo geral: aₙ = a₁·qⁿ⁻¹ = ${nf(a1)}·${nf(q)}<sup>${n - 1}</sup> = <strong>${nf(an)}</strong></p>
            <p>Soma: Sₙ = ${q === 1 ? `n·a₁ = ${n}·${nf(a1)}` : `a₁·(qⁿ − 1)/(q − 1) = ${nf(a1)}·(${nf(q)}<sup>${n}</sup> − 1)/(${nf(q)} − 1)`} = <strong>${nf(sn)}</strong></p>
            ${inf}
            <p class="calc-note">No SSena: a chance de não ganhar em n concursos seguidos é (1 − p)ⁿ, os termos de uma PG de razão q = 1 − p (veja a ferramenta 7).</p>`;
    };
    on(["pg-a1", "pg-q", "pg-n"], renderPG);

    // ---------- 7. Repetições ----------
    const rj = $("rep-jogo");
    opcoesJogos(rj);
    const renderRep = () => {
        const g = jogoDe(rj);
        const r = g.regras;
        const a = r.ate - r.de + 1, b = r.sorteadas;
        const k = int($("rep-k"), 1, a), n = int($("rep-n"), 1, 1e8), sem = int($("rep-sem"), 1, 14);
        const iTop = Math.min(k, b);
        const p = P.prob(a, b, k, iTop);
        const nome = (r.faixas.find(([i]) => i === iTop) || [0, `${iTop} acertos`])[1];
        const naoGanha = Math.pow(1 - p, n);
        const metade = p > 0 ? Math.log(0.5) / Math.log(1 - p) : Infinity;
        $("rep-out").innerHTML = `
            <p>Chance de ${esc(nome.toLowerCase())} em um concurso com ${k} dezenas: p = ${P.fmtUmEm(p)} (${P.fmtPct(p)}).</p>
            <p>Não ganhar em nenhum dos ${P.fmtInt(n)} concursos: (1 − p)<sup>${P.fmtInt(n)}</sup> = ${P.fmtPct(naoGanha)}</p>
            <p>Ganhar pelo menos uma vez: 1 − (1 − p)<sup>n</sup> = <strong>${P.fmtPct(1 - naoGanha)}</strong> — ${P.fmtInt(n)} concursos são ≈ ${nf(n / sem / 52, 1)} anos com ${sem} concurso(s) por semana.</p>
            <p>Espera média até o 1º prêmio (distribuição geométrica): 1/p = <strong>${P.fmtUmEm(p).replace("1 em ", "")}</strong> concursos ≈ ${P.fmtShort(Math.round(1 / p / sem / 52))} anos.
            Para ter 50% de chance seriam precisos ln(0,5)/ln(1 − p) ≈ ${P.fmtShort(Math.ceil(metade))} concursos.</p>`;
    };
    rj.addEventListener("change", () => {
        const r = jogoDe(rj).regras;
        $("rep-k").value = r.padrao;
        $("rep-sem").value = r.porSemana || 2;
        renderRep();
    });
    on(["rep-k", "rep-n", "rep-sem"], renderRep);

    // Índices das páginas (Calculadora e Tutorial): rola até a seção sem mudar a rota do app.
    document.addEventListener("click", (e) => {
        const link = e.target.closest("[data-ir]");
        if (!link) return;
        e.preventDefault();
        $(link.dataset.ir)?.scrollIntoView({ behavior: "smooth", block: "start" });
    });

    renderProb(); renderFat(); renderBin(); renderPascal(); renderPA(); renderPG(); renderRep();
})();

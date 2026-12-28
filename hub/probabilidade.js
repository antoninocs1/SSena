// Cálculos de combinações e probabilidades do SSena (usado pelo hub e pelo gerador).
// Mesmas fórmulas do SSena em Delphi (Binomial, WinProbability e SNumeroBinomial),
// mas com BigInt: o número binomial sai exato mesmo para valores enormes.
(() => {
    /** Número binomial C(n, p) exato. */
    const binom = (n, p) => {
        n = Math.trunc(n); p = Math.trunc(p);
        if (p < 0 || n < 0 || p > n) return 0n;
        p = Math.min(p, n - p);
        let r = 1n;
        for (let i = 1; i <= p; i++) r = (r * BigInt(n - p + i)) / BigInt(i);
        return r;
    };

    /** n! exato. */
    const fatorial = (n) => { let r = 1n; for (let i = 2; i <= n; i++) r *= BigInt(i); return r; };

    /** Arranjo A(n, p) = n·(n−1)·…·(n−p+1) exato. */
    const arranjo = (n, p) => { let r = 1n; for (let i = 0; i < p; i++) r *= BigInt(n - i); return r; };

    /** Divisão de BigInts como número (funciona mesmo quando os dois passam de 2^53). */
    const ratio = (num, den) => {
        if (den === 0n) return 0;
        if (num === 0n) return 0;
        // Number aguenta até ~2^1023: só desloca quando os valores passam disso.
        const shift = BigInt(Math.max(0, Math.max(num.toString(2).length, den.toString(2).length) - 1000));
        return Number(num >> shift) / Number(den >> shift);
    };

    /**
     * p(A) = C(a−k, b−i) × C(k, i) / C(a, b)
     * a = dezenas disponíveis, b = sorteadas, k = apostadas, i = acertos.
     */
    const prob = (a, b, k, i) => ratio(binom(a - k, b - i) * binom(k, i), binom(a, b));

    const nf = new Intl.NumberFormat("pt-BR");
    const fmtInt = (big) => nf.format(typeof big === "bigint" ? big : Math.round(big)).replace(/ /g, " ");

    /** Valor por extenso abreviado, como o SNumeroBinomial do Delphi (ex.: "50,06 Milhões"). */
    const fmtShort = (big) => {
        const n = typeof big === "bigint" ? Number(big) : big;
        const units = [[1e15, "Quatrilhões"], [1e12, "Trilhões"], [1e9, "Bilhões"], [1e6, "Milhões"], [1e3, "Mil"]];
        for (const [v, name] of units) {
            if (n >= v) {
                if (n >= 1e18) return n.toExponential(2).replace(".", ",");
                return `${(n / v).toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ${name}`;
            }
        }
        return fmtInt(big);
    };

    /** "1 em 50.063.860" */
    const fmtUmEm = (p) => {
        if (!p) return "impossível";
        const x = 1 / p;
        if (x < 1.005) return "certeza";
        if (x >= 1e15) return `1 em ${x.toExponential(2).replace(".", ",")}`;
        if (x < 100) return `1 em ${x.toLocaleString("pt-BR", { maximumFractionDigits: 2 })}`;
        return `1 em ${nf.format(Math.round(x))}`;
    };

    /** Probabilidade em %. */
    const fmtPct = (p) => {
        if (!p) return "0%";
        const pct = p * 100;
        if (pct >= 0.01) return `${pct.toLocaleString("pt-BR", { maximumFractionDigits: 4 })}%`;
        if (pct >= 1e-9) return `${pct.toLocaleString("pt-BR", { maximumSignificantDigits: 4 })}%`;
        const [m, e] = pct.toExponential(3).split("e");
        return `${m.replace(".", ",")} × 10${String(Number(e)).replace("-", "⁻").replace(/\d/g, (d) => "⁰¹²³⁴⁵⁶⁷⁸⁹"[d])}%`;
    };

    window.SSENA_PROB = { binom, fatorial, arranjo, prob, ratio, fmtInt, fmtShort, fmtUmEm, fmtPct };
})();

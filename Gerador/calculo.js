// SSena — gerador: funções puras (sem tela): dezenas, leitura de cartões, sorteio e análise.
// São as que têm testes automáticos em testes/ (npm test).
(() => {
    "use strict";
    const LETRAS = ["A", "B", "C", "D", "E", "F", "G", "H", "I", "J"];

    // ---------- Dezenas ----------
    const fmt = (n) => String(n).padStart(2, "0");
    const isLetra = (t) => /^[A-J]$/.test(t);
    /** Ordem: números crescentes e depois as letras. */
    const cmpTok = (x, y) => {
        const lx = isLetra(x), ly = isLetra(y);
        if (lx !== ly) return lx ? 1 : -1;
        return lx ? x.localeCompare(y) : Number(x) - Number(y);
    };
    const cmpCartao = (x, y) => {
        for (let i = 0; i < Math.min(x.length, y.length); i++) {
            const c = cmpTok(x[i], y[i]);
            if (c) return c;
        }
        return x.length - y.length;
    };
    /** Lê dezenas de um texto ("1; 2, 03 - A"). */
    const lerDezenas = (texto) => {
        const out = [];
        (String(texto).toUpperCase().match(/\d+|\b[A-J]\b/g) || []).forEach((t) => {
            const tok = isLetra(t) ? t : fmt(Number(t));
            if (!out.includes(tok)) out.push(tok);
        });
        return out.sort(cmpTok);
    };

    /** Lê os cartões de um texto (ignora cabeçalhos "===" e a numeração "12);"). */
    const lerCartoesTexto = (texto) => {
        const cartoes = [];
        texto.split(/\r?\n/).forEach((linha, idx) => {
            if (!linha.trim() || linha.includes("===")) return;
            const semNum = linha.replace(/^\s*\d+\)\s*;?/, "");
            const dz = lerDezenas(semNum);
            if (dz.length) cartoes.push({ linha: idx + 1, num: (/^\s*(\d+)\)/.exec(linha) || [])[1], dz });
        });
        return cartoes;
    };

    // ---------- Sorteio ----------
    /**
     * Inteiro aleatório em [0, n) com o gerador criptográfico do navegador (crypto.getRandomValues),
     * sem viés: descarta os valores do fim da faixa que não completam um múltiplo de n.
     */
    const rndBuf = new Uint32Array(1024);
    let rndPos = rndBuf.length;
    const aleatorio = (n) => {
        if (!window.crypto?.getRandomValues) return Math.floor(Math.random() * n);
        const limite = Math.floor(0x100000000 / n) * n;
        for (;;) {
            if (rndPos >= rndBuf.length) { crypto.getRandomValues(rndBuf); rndPos = 0; }
            const v = rndBuf[rndPos++];
            if (v < limite) return v % n;
        }
    };

    /** Sorteia "qtd" dezenas distintas de uma lista (embaralhamento de Fisher–Yates parcial). */
    const amostra = (lista, qtd) => {
        const arr = lista.slice();
        for (let i = 0; i < qtd; i++) {
            const j = i + aleatorio(arr.length - i);
            [arr[i], arr[j]] = [arr[j], arr[i]];
        }
        return arr.slice(0, qtd);
    };

    /**
     * Sorteio ponderado sem reposição: cada dezena tem chance proporcional ao seu peso
     * (usado com os pesos do histórico de resultados). Mesmo gerador criptográfico.
     */
    const amostraPonderada = (lista, qtd, peso) => {
        const resto = lista.slice(), out = [];
        while (out.length < qtd && resto.length) {
            const pesos = resto.map((t) => Math.max(0, peso.get(t) ?? 1));
            const soma = pesos.reduce((s, w) => s + w, 0);
            let r = (aleatorio(0x40000000) / 0x40000000) * soma, i = 0;
            while (i < resto.length - 1 && r >= pesos[i]) r -= pesos[i++];
            out.push(resto.splice(i, 1)[0]);
        }
        return out;
    };

    // ---------- Análise e combinações ----------
    /** Estatísticas de um cartão: pares, soma e maior sequência de dezenas seguidas (uma PA de razão 1). */
    const analisar = (cartao) => {
        const nums = cartao.filter((t) => !isLetra(t)).map(Number);
        let pares = 0, soma = 0, seq = nums.length ? 1 : 0, run = 1;
        nums.forEach((n, i) => {
            if (n % 2 === 0) pares++;
            soma += n;
            if (i > 0) { run = n === nums[i - 1] + 1 ? run + 1 : 1; seq = Math.max(seq, run); }
        });
        return { pares, soma, seq };
    };
    const passa = (cartao, F) => {
        const { pares, soma, seq } = analisar(cartao);
        return !((F.parmin !== null && pares < F.parmin) || (F.parmax !== null && pares > F.parmax) ||
            (F.somamin !== null && soma < F.somamin) || (F.somamax !== null && soma > F.somamax) ||
            (F.seqmax !== null && seq > F.seqmax));
    };

    /** Percorre todas as combinações de p elementos da lista (ordem lexicográfica). */
    function* combinacoes(lista, p) {
        const n = lista.length;
        if (p > n) return;
        const idx = Array.from({ length: p }, (_, i) => i);
        while (true) {
            yield idx.map((i) => lista[i]);
            let i = p - 1;
            while (i >= 0 && idx[i] === n - p + i) i--;
            if (i < 0) return;
            idx[i]++;
            for (let j = i + 1; j < p; j++) idx[j] = idx[j - 1] + 1;
        }
    }

    /** Acertos de cada cartão em um ou dois sorteios. */
    const conferirCartoes = (cartoes, s1, s2) => cartoes.map((c) => {
        const a1 = c.dz.filter((t) => s1.has(t)).length;
        const a2 = s2 ? c.dz.filter((t) => s2.has(t)).length : null;
        return { a1, a2, melhor: s2 ? Math.max(a1, a2) : a1 };
    });

    window.SSENA_CALCULO = {
        LETRAS, fmt, isLetra, cmpTok, cmpCartao, lerDezenas, lerCartoesTexto,
        aleatorio, amostra, amostraPonderada, analisar, passa, combinacoes, conferirCartoes,
    };
})();

// Contas, leitura e conferência de cartões. Rode com: npm test
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

// Os arquivos do app são scripts de navegador: roda num "window" de mentira.
const janela = { crypto: globalThis.crypto };
janela.window = janela;
vm.createContext(janela);
["hub/jogos.js", "hub/probabilidade.js", "Gerador/calculo.js"].forEach((f) =>
    vm.runInContext(fs.readFileSync(path.join(__dirname, "..", f), "utf8"), janela, { filename: f }));
const { SSENA_PROB: P, SSENA_CALCULO: C, SSENA_JOGOS: JOGOS } = janela;
const puro = (x) => JSON.parse(JSON.stringify(x));   // tira o protótipo do outro contexto

test("binomial, fatorial e arranjo exatos", () => {
    assert.equal(P.binom(60, 6), 50063860n);
    assert.equal(P.binom(80, 5), 24040016n);
    assert.equal(P.binom(25, 15), 3268760n);
    assert.equal(P.binom(5, 6), 0n);
    assert.equal(P.fatorial(0), 1n);
    assert.equal(P.fatorial(6), 720n);
    assert.equal(P.arranjo(60, 6), 36045979200n);
});

test("probabilidades das faixas", () => {
    assert.equal(P.fmtUmEm(P.prob(60, 6, 6, 5)), "1 em 154.518");
    assert.equal(P.fmtUmEm(P.prob(60, 6, 6, 4)), "1 em 2.332");
    assert.equal(P.fmtUmEm(P.prob(100, 20, 50, 0)), "1 em 11.372.636");
});

test("em cada jogo as probabilidades de todos os acertos somam 1", () => {
    JOGOS.forEach(({ id, regras: r }) => {
        const a = r.ate - r.de + 1;
        let soma = 0;
        for (let i = 0; i <= Math.min(r.sorteadas, r.padrao); i++) soma += P.prob(a, r.sorteadas, r.padrao, i);
        assert.ok(Math.abs(soma - 1) < 1e-9, id);
    });
});

test("lê dezenas: separadores, zeros, letras e repetidas", () => {
    assert.deepEqual(puro(C.lerDezenas("5; 12, 3 - A 05")), ["03", "05", "12", "A"]);
    assert.deepEqual(puro(C.lerDezenas("00 100 99")), ["00", "99", "100"]);
});

test("lê cartões: ignora cabeçalho, linha vazia e numeração", () => {
    const c = C.lerCartoesTexto("====Cartões — 6 dezenas====\r\n1);01;02;03;\n\n04 05 06");
    assert.deepEqual(puro(c.map((x) => x.dz)), [["01", "02", "03"], ["04", "05", "06"]]);
    assert.equal(c[0].num, "1");
});

test("confere em um e em dois sorteios", () => {
    const cartoes = C.lerCartoesTexto("01;02;03;04;05;06;");
    const s1 = new Set(["01", "02", "50"]), s2 = new Set(["01", "02", "03", "04"]);
    assert.deepEqual(puro(C.conferirCartoes(cartoes, s1, null)), [{ a1: 2, a2: null, melhor: 2 }]);
    assert.deepEqual(puro(C.conferirCartoes(cartoes, s1, s2)), [{ a1: 2, a2: 4, melhor: 4 }]);
});

test("combinações: quantidade certa e sem repetir", () => {
    const todas = [...C.combinacoes(["01", "02", "03", "04", "05", "06", "07"], 3)].map((c) => c.join());
    assert.equal(todas.length, 35);
    assert.equal(new Set(todas).size, 35);
});

test("sorteios: dezenas distintas, da lista e na quantidade pedida", () => {
    const lista = Array.from({ length: 25 }, (_, i) => C.fmt(i + 1));
    for (let i = 0; i < 200; i++) {
        for (const s of [C.amostra(lista, 15), C.amostraPonderada(lista, 15, new Map([["01", 8]]))]) {
            assert.equal(new Set(s).size, 15);
            assert.ok(s.every((t) => lista.includes(t)));
        }
    }
});

test("análise e filtros: pares, soma e dezenas seguidas", () => {
    const cartao = ["07", "08", "09", "20"];
    assert.deepEqual(puro(C.analisar(cartao)), { pares: 2, soma: 44, seq: 3 });
    const livre = { parmin: null, parmax: null, somamin: null, somamax: null, seqmax: null };
    assert.equal(C.passa(cartao, livre), true);
    assert.equal(C.passa(cartao, { ...livre, seqmax: 2 }), false);
    assert.equal(C.passa(cartao, { ...livre, somamin: 45 }), false);
});

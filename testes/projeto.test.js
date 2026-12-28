// Organização do projeto: modo offline, versão e resultados. Rode com: npm test
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const RAIZ = path.join(__dirname, "..");
const ler = (f) => fs.readFileSync(path.join(RAIZ, f), "utf8");
const lista = /const APP_FILES = \[([\s\S]*?)\];/.exec(ler("sw.js"))[1];
const APP_FILES = [...lista.matchAll(/"([^"]+)"/g)].map((m) => m[1]);
const PAGINAS = ["index.html", "Gerador/index.html"];

test("modo offline: todos os arquivos da lista existem", () => {
    APP_FILES.forEach((f) => assert.ok(fs.existsSync(path.join(RAIZ, f)), f));
});

test("modo offline: todo .js e .css usado está na lista", () => {
    const usados = PAGINAS.flatMap((p) => [...ler(p).matchAll(/(?:src|href)="([^"?:]+\.(?:js|css))/g)]
        .map((m) => path.posix.join(path.posix.dirname(p), m[1])));
    const capitulos = fs.readdirSync(path.join(RAIZ, "tutorial")).map((f) => `tutorial/${f}`);
    [...usados, ...capitulos].forEach((f) => assert.ok(APP_FILES.includes(f), `falta em APP_FILES: ${f}`));
});

test("a versão é a mesma em todos os lugares", () => {
    const versao = /APP_VERSION = "([^"]+)"/.exec(ler("hub/hub.js"))[1];
    assert.ok(ler("sw.js").includes(`"ssena-v${versao}"`), "sw.js");
    assert.ok(ler("README.md").includes(`**Versão ${versao}**`), "README.md");
    const [maior, menor] = versao.split(".").map(Number);
    assert.equal(JSON.parse(ler("package.json")).version, `${maior}.${menor}.0`);
    PAGINAS.forEach((p) => [...ler(p).matchAll(/\?v=([\w.]+)"/g)].forEach((m) => assert.equal(m[1], versao, p)));
});

for (const [id, bolas, ate] of [["mega-sena", 6, 60], ["quina", 5, 80], ["lotofacil", 15, 25]]) {
    test(`dados/${id}.csv: concursos em sequência e dezenas válidas`, () => {
        ler(`dados/${id}.csv`).trim().split(/\r?\n/).slice(1).forEach((l, i) => {
            const c = l.split(";");
            assert.equal(Number(c[0]), i + 1);
            const dz = c.slice(2, 2 + bolas).map(Number);
            assert.ok(new Set(dz).size === bolas && dz.every((x) => x >= 1 && x <= ate), l);
        });
    });
}

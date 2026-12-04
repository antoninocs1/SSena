// Atualiza os arquivos dados/<jogo>.csv com os resultados oficiais da CAIXA.
// Baixa só os concursos que ainda não estão no arquivo.
//   npm run resultados                 (Mega-Sena, Quina e Lotofácil)
//   npm run resultados -- lotofacil    (só um jogo)
import { readFileSync, writeFileSync, existsSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), "..");
const API = "https://servicebus2.caixa.gov.br/portaldeloterias/api";
const JOGOS = {
    "mega-sena": { api: "megasena", bolas: 6 },
    "quina": { api: "quina", bolas: 5 },
    "lotofacil": { api: "lotofacil", bolas: 15 },
};
const PARALELO = 4;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const buscar = async (api, n = "") => {
    for (let t = 1; ; t++) {
        try {
            const r = await fetch(`${API}/${api}/${n}`, { headers: { "User-Agent": "Mozilla/5.0", Accept: "application/json" } });
            if (r.ok) return await r.json();
            if (r.status === 404) return null;
            throw new Error(`HTTP ${r.status}`);
        } catch (e) {
            if (t >= 6) throw new Error(`${api}/${n}: ${e.message}`);
            await sleep(1000 * t);
        }
    }
};

const linha = (d, bolas) => {
    const dz = (d.listaDezenas || []).map(Number).sort((a, b) => a - b);
    if (dz.length !== bolas) return null;
    const g = (d.listaRateioPremio || []).find((f) => f.faixa === 1)?.numeroDeGanhadores ?? "";
    return { n: d.numero, txt: `${d.numero};${d.dataApuracao};${dz.map((x) => String(x).padStart(2, "0")).join(";")};${g}` };
};

const atualizar = async (id) => {
    const { api, bolas } = JOGOS[id];
    const arq = join(RAIZ, "dados", `${id}.csv`);
    const cab = `concurso;data;${Array.from({ length: bolas }, (_, i) => `b${i + 1}`).join(";")};ganhadores`;
    const mapa = new Map();
    if (existsSync(arq)) {
        for (const l of readFileSync(arq, "utf8").split(/\r?\n/).slice(1)) {
            const n = parseInt(l, 10);
            if (n) mapa.set(n, l);
        }
    }
    const ultimo = await buscar(api);
    const total = ultimo.numero;
    const faltam = [];
    for (let n = 1; n <= total; n++) if (!mapa.has(n)) faltam.push(n);
    console.log(`${id}: ${mapa.size} no arquivo, último concurso ${total}, faltam ${faltam.length}`);
    let feitos = 0;
    const gravar = () => {
        mkdirSync(dirname(arq), { recursive: true });
        const linhas = [...mapa.entries()].sort((a, b) => a[0] - b[0]).map((e) => e[1]);
        writeFileSync(arq, `${cab}\n${linhas.join("\n")}\n`);
    };
    const trabalhador = async () => {
        while (faltam.length) {
            const n = faltam.shift();
            const d = n === total ? ultimo : await buscar(api, n);
            const l = d && linha(d, bolas);
            if (l) mapa.set(l.n, l.txt);
            if (++feitos % 200 === 0) { gravar(); console.log(`  ${id}: ${feitos} baixados…`); }
            await sleep(80);
        }
    };
    await Promise.all(Array.from({ length: PARALELO }, trabalhador));
    gravar();
    console.log(`${id}: ${mapa.size} concursos gravados em dados/${id}.csv`);
};

const pedidos = process.argv.slice(2).filter((a) => JOGOS[a]);
for (const id of pedidos.length ? pedidos : Object.keys(JOGOS)) await atualizar(id);

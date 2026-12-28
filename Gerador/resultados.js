// SSena — aba Resultados: histórico oficial dos concursos (Mega-Sena, Quina, Lotofácil…).
// Faz na web o que a planilha "Lotofácil.xlsm" fazia: carrega todos os concursos de um período,
// conta as dezenas que mais saíram e ajuda a escolher as dezenas do próximo jogo — com as contas:
// valor esperado, desvio padrão, teste qui-quadrado, atraso (progressão geométrica) e soma (PA).
//
// Dados: dados/<jogo>.csv (concurso;data;dezenas…;ganhadores) + concursos novos buscados na API de
// resultados da CAIXA (guardados no navegador) + arquivos CSV importados pelo usuário.
window.SSENA_RESULTADOS = (G) => {
    "use strict";
    const { S, JOGO, R, P, $, fmt, universo, escapeHtml, ask, alerta, toast, status, save,
        marcarNoVolante, lerCartoes, baixar, copiar, aplicarConferencia, faixas, gerar, amostraPonderada, definirUI, simples } = G;
    const H = JOGO.historico;
    if (!H || R.livre || R.sorteios === 2) return null;

    const API = "https://servicebus2.caixa.gov.br/portaldeloterias/api";
    const KEY = `ssena-resultados-${JOGO.id}`;
    const AUTO_MAX = 60;          // busca automática: até 60 concursos novos
    const MAX_PARES = 30e6;       // conferência no histórico: cartões × concursos
    const U = universo();         // dezenas do volante ("01".."60")
    const a = U.length, b = R.sorteadas, p = b / a;
    const IDX = new Map(U.map((t, i) => [t, i]));
    const box = $("resultados");
    const nf1 = (v, d = 1) => v.toLocaleString("pt-BR", { minimumFractionDigits: d, maximumFractionDigits: d });
    const pct = (v) => `${nf1(v * 100)}%`;
    const plural = (n, um, varios) => `${P.fmtInt(n)} ${n === 1 ? um : varios}`;

    S.res = { modo: "ano", de: null, ate: null, ultimos: 100, criterio: "mais", qtd: Math.max(R.apostaMin, S.k), ordem: "freq", ...(S.res || {}) };

    // ---------- Leitura das linhas (CSV do SSena, planilha ou texto colado) ----------
    const RX_DATA = /(\d{1,2})\/(\d{1,2})\/(\d{4})/;
    /** "3657;09/04/2026;01;02;…;3" → { n, data, ano, dz, g }. Aceita colunas antes (ex.: Ano) e depois (prêmios). */
    const lerLinha = (linha) => {
        const m = RX_DATA.exec(linha);
        if (!m) return null;
        const n = Number((linha.slice(0, m.index).match(/\d+/g) || []).at(-1));
        if (!n) return null;
        const depois = (linha.slice(m.index + m[0].length).match(/\d+/g) || []).map(Number);
        const dz = depois.slice(0, b);
        if (dz.length < b || new Set(dz).size !== b || dz.some((x) => x < R.de || x > R.ate)) return null;
        const g = depois[b];
        return {
            n, data: `${m[1].padStart(2, "0")}/${m[2].padStart(2, "0")}/${m[3]}`, ano: Number(m[3]),
            dz: dz.sort((x, y) => x - y).map(fmt), g: Number.isFinite(g) ? g : null,
        };
    };
    const paraLinha = (c) => `${c.n};${c.data};${c.dz.join(";")};${c.g ?? ""}`;
    const cabecalho = () => `concurso;data;${Array.from({ length: b }, (_, i) => `b${i + 1}`).join(";")};ganhadores`;

    // ---------- Carregar: arquivo do app + concursos guardados no navegador ----------
    let todos = [];               // concursos em ordem crescente
    let daBase = new Map();       // concursos que vieram do arquivo dados/<jogo>.csv
    let carregado = false, carregando = null, erroArquivo = false, verificado = false, baixando = false;
    let mostrar = 30;             // linhas da tabela de concursos
    let confHist = null;          // resultado de "conferir meus cartões no histórico"
    let matAberta = null;         // "A matemática por trás" aberta? (null = padrão do modo da tela)

    const carregar = () => {
        if (carregado) return Promise.resolve();
        carregando ||= (async () => {
            const mapa = new Map();
            if (H.arquivo) {
                try {
                    const r = await fetch(`../${H.arquivo}`, { cache: "no-cache" });
                    if (!r.ok) throw new Error(r.status);
                    (await r.text()).split(/\r?\n/).forEach((l) => { const c = lerLinha(l); if (c) mapa.set(c.n, c); });
                } catch { erroArquivo = true; }
            }
            daBase = new Map(mapa);
            let local = {};
            try { local = JSON.parse(localStorage.getItem(KEY) || "{}") || {}; } catch { /* inválido */ }
            (local.linhas || []).forEach((l) => { const c = lerLinha(l); if (c) mapa.set(c.n, c); });
            todos = [...mapa.values()].sort((x, y) => x.n - y.n);
            carregado = true;
        })();
        return carregando;
    };
    /** Guarda no navegador só o que não está no arquivo do app (concursos novos e importados). */
    const gravarLocal = () => {
        const linhas = todos.filter((c) => { const o = daBase.get(c.n); return !o || paraLinha(o) !== paraLinha(c); }).map(paraLinha);
        try {
            if (linhas.length) localStorage.setItem(KEY, JSON.stringify({ linhas }));
            else localStorage.removeItem(KEY);
        } catch { toast("Não foi possível guardar os resultados no navegador (armazenamento cheio)."); }
    };
    const juntar = (novos) => {
        const mapa = new Map(todos.map((c) => [c.n, c]));
        novos.forEach((c) => mapa.set(c.n, c));
        todos = [...mapa.values()].sort((x, y) => x.n - y.n);
        gravarLocal();
        confHist = null;
    };

    // ---------- Buscar concursos novos na CAIXA ----------
    const buscar = async (n = "") => {
        const r = await fetch(`${API}/${H.api}/${n}`, { cache: "no-store", headers: { Accept: "application/json" } });
        if (r.status === 404) return null;
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        return r.json();
    };
    const daApi = (d) => {
        if (!d?.numero || !d.listaDezenas?.length) return null;
        const g = (d.listaRateioPremio || []).find((f) => f.faixa === 1)?.numeroDeGanhadores ?? "";
        return lerLinha(`${d.numero};${d.dataApuracao};${d.listaDezenas.join(";")};${g}`);
    };
    const progresso = (t) => { const el = $("res-prog"); if (el) el.textContent = t; status(t); };

    const atualizar = async (auto = false) => {
        if (baixando) return;
        baixando = true;
        if (!auto) render();
        try {
            const ult = await buscar();
            const max = todos.at(-1)?.n || 0;
            const faltam = (ult?.numero || 0) - max;
            if (faltam <= 0) { if (!auto) toast("Os resultados já estão atualizados."); return; }
            if (auto && faltam > AUTO_MAX) return;
            let desde = max + 1;
            if (faltam > 150) {
                const r = await ask({
                    title: "Baixar resultados da CAIXA",
                    message: `Faltam ${P.fmtInt(faltam)} concursos (até o ${P.fmtInt(ult.numero)}). Cada concurso é uma consulta ao site da CAIXA.\nQuantos dos mais recentes baixar agora?`,
                    input1: { label: "Concursos (até 2.000)", value: String(Math.min(faltam, 300)), numeric: true },
                    ok: "Baixar",
                });
                if (!r) return;
                const q = Math.min(faltam, 2000, Math.max(1, Math.trunc(Number(String(r.v1).replace(/\D/g, ""))) || 0));
                if (!q) return;
                desde = ult.numero - q + 1;
            }
            const fila = [];
            for (let n = desde; n < ult.numero; n++) fila.push(n);
            const novos = [daApi(ult)];
            const total = fila.length + 1;
            let feitos = 1;
            const trabalhador = async () => {
                while (fila.length) {
                    const n = fila.shift();
                    let d = null;
                    for (let t = 1; t <= 3; t++) {
                        try { d = await buscar(n); break; } catch (e) { if (t === 3) throw e; await new Promise((ok) => setTimeout(ok, 800 * t)); }
                    }
                    novos.push(daApi(d));
                    progresso(`Baixando resultados… ${P.fmtInt(++feitos)} de ${P.fmtInt(total)}`);
                }
            };
            progresso(`Baixando resultados… 1 de ${P.fmtInt(total)}`);
            await Promise.all([1, 2, 3].map(trabalhador));
            const ok = novos.filter(Boolean);
            juntar(ok);
            toast(`${plural(ok.length, "concurso novo", "concursos novos")} da CAIXA (até o ${P.fmtInt(ult.numero)})`);
            status(`Resultados atualizados até o concurso ${P.fmtInt(ult.numero)} (${ult.dataApuracao}).`);
        } catch {
            if (!auto) alerta("Não foi possível buscar os resultados na CAIXA agora (sem internet ou site fora do ar).\nTente de novo mais tarde ou importe a planilha “Download de resultados” da CAIXA.", "Resultados");
        } finally {
            baixando = false;
            if (S.aba === "resultados") render();
        }
    };

    // ---------- Importar / exportar CSV ----------
    /**
     * Lê a planilha .xlsx do "Download de resultados" da CAIXA sem biblioteca: o .xlsx é um ZIP com XML;
     * o navegador descompacta com DecompressionStream("deflate-raw"). Devolve uma linha "a;b;c" por linha da planilha.
     */
    const lerXlsx = async (buf) => {
        const u8 = new Uint8Array(buf), dv = new DataView(buf);
        let fim = -1;
        for (let i = u8.length - 22; i >= Math.max(0, u8.length - 70000); i--) if (dv.getUint32(i, true) === 0x06054b50) { fim = i; break; }
        if (fim < 0) throw new Error("não é um arquivo .xlsx");
        const arquivos = new Map();
        let pos = dv.getUint32(fim + 16, true);
        for (let k = dv.getUint16(fim + 10, true); k > 0; k--) {
            if (dv.getUint32(pos, true) !== 0x02014b50) break;
            const metodo = dv.getUint16(pos + 10, true), tam = dv.getUint32(pos + 20, true);
            const nl = dv.getUint16(pos + 28, true), el = dv.getUint16(pos + 30, true), cl = dv.getUint16(pos + 32, true);
            const local = dv.getUint32(pos + 42, true);
            const nome = new TextDecoder().decode(u8.subarray(pos + 46, pos + 46 + nl));
            arquivos.set(nome, { metodo, tam, local });
            pos += 46 + nl + el + cl;
        }
        const texto = async (nome) => {
            const f = arquivos.get(nome);
            if (!f) return "";
            const ini = f.local + 30 + dv.getUint16(f.local + 26, true) + dv.getUint16(f.local + 28, true);
            const dados = u8.subarray(ini, ini + f.tam);
            if (f.metodo === 0) return new TextDecoder().decode(dados);
            return new Response(new Blob([dados]).stream().pipeThrough(new DecompressionStream("deflate-raw"))).text();
        };
        const xml = (t) => new DOMParser().parseFromString(t || "<x/>", "application/xml");
        const compartilhadas = [...xml(await texto("xl/sharedStrings.xml")).getElementsByTagNameNS("*", "si")].map((si) => si.textContent);
        const planilha = [...arquivos.keys()].filter((n) => /^xl\/worksheets\/sheet\d+\.xml$/.test(n)).sort()[0];
        if (!planilha) throw new Error("planilha não encontrada");
        const col = (ref) => [...ref.replace(/\d+/g, "")].reduce((s, ch) => s * 26 + ch.charCodeAt(0) - 64, 0) - 1;
        const dataExcel = (v) => { const d = new Date(Date.UTC(1899, 11, 30) + v * 864e5); return `${fmt(d.getUTCDate())}/${fmt(d.getUTCMonth() + 1)}/${d.getUTCFullYear()}`; };
        return [...xml(await texto(planilha)).getElementsByTagNameNS("*", "row")].map((row) => {
            const cel = [];
            let i = -1;
            [...row.getElementsByTagNameNS("*", "c")].forEach((c) => {
                const t = c.getAttribute("t"), v = c.getElementsByTagNameNS("*", "v")[0]?.textContent ?? "";
                let valor = t === "s" ? compartilhadas[Number(v)] ?? "" : t === "inlineStr" ? c.textContent : v;
                const ref = c.getAttribute("r");
                i = ref ? col(ref) : i + 1;   // sem "r" (planilha da CAIXA): a célula vem logo depois da anterior
                if (i === 1 && (!t || t === "n") && Number(v) > 20000) valor = dataExcel(Number(v));   // data guardada como número
                cel[i] = valor;
            });
            return Array.from(cel, (x) => x ?? "").join(";");
        });
    };
    const lerArquivo = async (file) => {
        const buf = await file.arrayBuffer();
        if (/\.xls[xm]$/i.test(file.name)) return lerXlsx(buf);
        let t;
        try { t = new TextDecoder("utf-8", { fatal: true }).decode(buf); } catch { t = new TextDecoder("windows-1252").decode(buf); }
        return t.split(/\r?\n/);
    };
    $("file-resultados").addEventListener("change", async (e) => {
        const file = e.target.files[0];
        e.target.value = "";
        if (!file) return;
        let lidos, linhasArq;
        try { linhasArq = await lerArquivo(file); lidos = linhasArq.map(lerLinha).filter(Boolean); } catch (err) {
            return alerta(`Não foi possível ler “${file.name}” (${err.message}).`, "Importar resultados");
        }
        // Planilha de outro jogo? Conta as colunas "Bola1…BolaN" (ou "b1…bN" no CSV do SSena) do cabeçalho.
        const cab = linhasArq.find((l) => /bola\s*1|(^|;)b1(;|$)/i.test(l));
        const nBolas = cab ? (cab.match(/bola\s*\d+|(?:^|;)b\d+(?=;|$)/gi) || []).length : 0;
        if (nBolas && nBolas !== b) {
            return alerta(`“${file.name}” tem ${nBolas} dezenas por concurso, mas a ${JOGO.title} sorteia ${b}.
Este arquivo parece ser de outro jogo: abra-o na tela do jogo certo.`, "Importar resultados");
        }
        if (!lidos.length) {
            return alerta(`Nenhum concurso encontrado em “${file.name}”.\n\nCada linha precisa ter: concurso; data (dd/mm/aaaa); as ${b} dezenas sorteadas — como na planilha “Download de resultados” da CAIXA (.xlsx) ou no arquivo de 💾 Baixar CSV.`, "Importar resultados");
        }
        const antes = todos.length;
        juntar(lidos);
        render();
        const ult = todos.at(-1);
        const novos = todos.length - antes;
        toast(`${file.name}: ${novos ? plural(novos, "concurso novo", "concursos novos") : "nenhum concurso novo"} · tabela até o concurso ${P.fmtInt(ult.n)} (${ult.data})`);
        status(`Planilha carregada: ${plural(lidos.length, "concurso lido", "concursos lidos")}, ${plural(novos, "novo", "novos")}. Tabela até o concurso ${P.fmtInt(ult.n)} de ${ult.data}.`);
    });
    const exportar = () => {
        if (!todos.length) return toast("Ainda não há resultados.");
        baixar(`${cabecalho()}\n${todos.map(paraLinha).join("\n")}\n`, `SSena-resultados-${JOGO.id}.csv`, "text/csv;charset=utf-8");
    };

    // ---------- Estatística ----------
    const anos = () => [...new Set(todos.map((c) => c.ano))];
    const periodo = () => {
        if (S.res.modo === "ultimos") return Number(S.res.ultimos) > 0 ? todos.slice(-Number(S.res.ultimos)) : todos;
        // "Calcular a partir de <ano>": do 1º concurso desse ano até o último concurso da tabela.
        const de = Number(S.res.de) || todos[0]?.ano || 0;
        return todos.filter((c) => c.ano >= de);
    };

    // Φ(z) pela aproximação de Abramowitz-Stegun da função erro (7.1.26).
    const erf = (x) => {
        const s = Math.sign(x); x = Math.abs(x);
        const t = 1 / (1 + 0.3275911 * x);
        const y = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-x * x);
        return s * y;
    };
    const phi = (z) => 0.5 * (1 + erf(z / Math.SQRT2));
    /** P(χ²_k ≥ x) pela aproximação de Wilson–Hilferty. */
    const pQui = (x, k) => {
        const m = 1 - 2 / (9 * k), s = Math.sqrt(2 / (9 * k));
        return 1 - phi((Math.cbrt(x / k) - m) / s);
    };

    const calcular = (L) => {
        const n = L.length;
        const freq = new Array(a).fill(0), ultimo = new Array(a).fill(-1), maxAtraso = new Array(a).fill(0);
        const somas = [], pares = [], repetidas = [];
        let anterior = null;
        L.forEach((c, j) => {
            let soma = 0, par = 0;
            c.dz.forEach((t) => {
                const i = IDX.get(t);
                freq[i]++;
                maxAtraso[i] = Math.max(maxAtraso[i], j - ultimo[i] - 1);
                ultimo[i] = j;
                soma += Number(t);
                if (Number(t) % 2 === 0) par++;
            });
            somas.push(soma); pares.push(par);
            if (anterior) repetidas.push(c.dz.filter((t) => anterior.has(t)).length);
            anterior = new Set(c.dz);
        });
        const E = n * p, sd = Math.sqrt(n * p * (1 - p));
        const dz = U.map((t, i) => {
            const atraso = ultimo[i] < 0 ? n : n - 1 - ultimo[i];
            return {
                t, i, f: freq[i], z: sd ? (freq[i] - E) / sd : 0, atraso,
                maxAtraso: Math.max(maxAtraso[i], atraso), ultimo: ultimo[i] < 0 ? null : L[ultimo[i]].n,
            };
        });
        // Qui-quadrado corrigido para sorteio sem reposição: Var(fᵢ) = n·p·(1−p) e Σfᵢ = n·b fixo → (a−1) graus de liberdade.
        const qui = n ? freq.reduce((s, f) => s + (f - E) ** 2, 0) * (a - 1) / (a * n * p * (1 - p)) : 0;
        const media = (arr) => arr.reduce((s, v) => s + v, 0) / (arr.length || 1);
        const nPares = U.filter((t) => Number(t) % 2 === 0).length;
        return {
            n, E, sd, dz, qui, gl: a - 1, pv: n ? pQui(qui, a - 1) : 1,
            soma: media(somas), somaE: b * (R.de + R.ate) / 2,
            somaSd: Math.sqrt(b * ((a * a - 1) / 12) * (a - b) / (a - 1)),
            pares: media(pares), paresE: b * nPares / a,
            rep: media(repetidas), repE: b * b / a,
        };
    };

    const ORDENS = {
        freq: (x, y) => y.f - x.f || x.atraso - y.atraso || x.i - y.i,
        menos: (x, y) => x.f - y.f || y.atraso - x.atraso || x.i - y.i,
        atraso: (x, y) => y.atraso - x.atraso || x.f - y.f || x.i - y.i,
        dezena: (x, y) => x.i - y.i,
    };
    const CRITERIOS = {
        mais: "Mais sorteadas (quentes)",
        menos: "Menos sorteadas (frias)",
        atraso: "Mais atrasadas",
        misto: "Equilibrado (metade quentes, metade frias)",
        "sorte-quentes": "🎲 Aleatório ponderado: quentes",
        "sorte-frias": "🎲 Aleatório ponderado: frias",
        "sorte-metade": "🎲 Metade quentes + metade aleatória",
    };
    const ALEATORIOS = new Set(["sorte-quentes", "sorte-frias", "sorte-metade"]);

    /**
     * Pesos do sorteio ponderado: w = 2^z (quentes) ou 2^−z (frias), z = (f − E)/σ.
     * Cada desvio padrão acima (ou abaixo) da média dobra a chance da dezena ser sorteada.
     */
    const pesosDe = (st, tipo) => new Map(st.dz.map((d) => [d.t, 2 ** (tipo === "frias" ? -d.z : d.z)]));
    let sugCache = null;   // os critérios aleatórios ficam fixos até "Sortear outra vez" ou mudar a escolha
    const sugerir = (st) => {
        const q = Math.min(a, Number(S.res.qtd) || R.apostaMin);
        const chave = JSON.stringify([S.res.criterio, q, S.res.modo, S.res.de, S.res.ate, S.res.ultimos, todos.length]);
        if (ALEATORIOS.has(S.res.criterio)) {
            if (sugCache?.chave === chave) return sugCache.lista;
            let lista;
            if (S.res.criterio === "sorte-metade") {
                const quentes = [...st.dz].sort(ORDENS.freq).slice(0, Math.ceil(q / 2)).map((d) => d.t);
                const resto = U.filter((t) => !quentes.includes(t));
                lista = [...quentes, ...amostraPonderada(resto, q - quentes.length, new Map())];
            } else {
                lista = amostraPonderada(U, q, pesosDe(st, S.res.criterio === "sorte-frias" ? "frias" : "quentes"));
            }
            lista.sort((x, y) => IDX.get(x) - IDX.get(y));
            sugCache = { chave, lista };
            return lista;
        }
        let lista;
        if (S.res.criterio === "misto") {
            const quentes = [...st.dz].sort(ORDENS.freq).slice(0, Math.ceil(q / 2));
            const ja = new Set(quentes.map((d) => d.t));
            lista = [...quentes, ...[...st.dz].sort(ORDENS.menos).filter((d) => !ja.has(d.t)).slice(0, q - quentes.length)];
        } else {
            lista = [...st.dz].sort(ORDENS[S.res.criterio === "menos" ? "menos" : S.res.criterio === "atraso" ? "atraso" : "freq"]).slice(0, q);
        }
        return lista.map((d) => d.t).sort((x, y) => IDX.get(x) - IDX.get(y));
    };

    // ---------- Conferir os cartões do editor em todos os concursos do período ----------
    const palavras = Math.ceil(a / 32);
    const bits = (dz) => {
        const w = new Uint32Array(palavras);
        dz.forEach((t) => { const i = IDX.get(t); if (i !== undefined) w[i >>> 5] |= 1 << (i & 31); });
        return w;
    };
    const pop = (v) => { v -= (v >>> 1) & 0x55555555; v = (v & 0x33333333) + ((v >>> 2) & 0x33333333); return (((v + (v >>> 4)) & 0x0f0f0f0f) * 0x01010101) >>> 24; };
    const conferirHistorico = async (L) => {
        const { cartoes } = lerCartoes();
        if (!cartoes.length) return alerta("Gere ou cole cartões na aba Cartões para conferir em todos os concursos do período.", "Resultados");
        if (cartoes.length * L.length > MAX_PARES) {
            return alerta(`São ${P.fmtInt(cartoes.length)} cartões × ${P.fmtInt(L.length)} concursos: é conta demais para o navegador. Escolha um período menor ou menos cartões.`, "Resultados");
        }
        const sorteios = L.map((c) => bits(c.dz));
        const hist = new Map();
        let melhores = [];
        const LISTAR = 30;
        /** Mantém só os melhores: mais acertos primeiro e, no empate, o concurso mais recente. */
        const podar = () => { melhores = melhores.sort((x, y) => y.k - x.k || y.n - x.n).slice(0, LISTAR); };
        const premiados = new Set();
        const nomes = new Map(faixas());
        cartoes.forEach((c, ci) => {
            const w = bits(c.dz);
            sorteios.forEach((s, si) => {
                let k = 0;
                for (let x = 0; x < palavras; x++) k += pop(w[x] & s[x]);
                hist.set(k, (hist.get(k) || 0) + 1);
                if (nomes.has(k)) {
                    premiados.add(ci);
                    melhores.push({ k, ci, n: L[si].n, data: L[si].data });
                    if (melhores.length >= 5000) podar();
                }
            });
        });
        podar();
        confHist = { cartoes: cartoes.length, concursos: L.length, hist, melhores, premiados: premiados.size, de: L[0]?.n, ate: L.at(-1)?.n };
        render();
        $("res-conf")?.scrollIntoView({ behavior: "smooth", block: "nearest" });
    };

    // ---------- Tela ----------
    const opcoes = (lista, atual) => lista.map(([v, t]) => `<option value="${v}"${String(v) === String(atual) ? " selected" : ""}>${escapeHtml(t)}</option>`).join("");
    const bolas = (dz, marcar = null) => dz.map((t) => `<span class="bola${marcar?.has(t) ? " cheia" : ""}">${t}</span>`).join("");
    const desvio = (z) => {
        const w = Math.min(100, Math.abs(z) / 3 * 100);
        return `<span class="zbar ${z >= 0 ? "pos" : "neg"}" title="${nf1(z, 2)} desvios padrão"><i style="--w:${w.toFixed(1)}%"></i></span><span class="zval">${z >= 0 ? "+" : "−"}${nf1(Math.abs(z), 2)}σ</span>`;
    };

    const render = () => {
        if (!carregado) {
            box.innerHTML = `<p class="vazio">Carregando os resultados…</p>`;
            carregar().then(render);
            return;
        }
        if (!verificado && navigator.onLine !== false) {
            verificado = true;
            atualizar(true);   // concursos novos desde a última vez (silencioso)
        }
        const acoes = `
            <div class="res-acoes">
                <button type="button" class="btn" data-acao="atualizar" ${baixando ? "disabled" : ""} title="Buscar os concursos novos no site da CAIXA">⟳ Atualizar (CAIXA)</button>
                <button type="button" class="btn" data-acao="importar" title="Carregar a planilha “Download de resultados” baixada do site da CAIXA (.xlsx) ou um CSV">📂 Carregar planilha da CAIXA</button>
                <button type="button" class="btn avancado" data-acao="exportar" title="Baixar todos os resultados em CSV (Excel)">💾 Baixar CSV</button>
            </div>`;
        const prog = `<p class="res-prog" id="res-prog">${baixando ? "Buscando resultados na CAIXA…" : ""}</p>`;
        // De onde vem a planilha: página do jogo no site da CAIXA → "Download de resultados" → 📂 Carregar planilha.
        const fonte = `
            <p class="res-como">${H.pagina
                ? `📥 Planilha nova: <a href="${H.pagina}" target="_blank" rel="noopener">${H.pagina}</a> → <strong>“Download de resultados”</strong> → <strong>📂 Carregar planilha da CAIXA</strong>.`
                : `📥 Para completar o histórico, carregue um CSV (concurso; data; dezenas) em <strong>📂 Carregar planilha da CAIXA</strong>.`}
                Os concursos novos também chegam sozinhos pela internet (⟳ Atualizar). Fonte: resultados oficiais da CAIXA; o SSena não tem ligação com a CAIXA.</p>`;
        if (!todos.length) {
            box.innerHTML = `
                <div class="res-head"><div><h3>Resultados da ${escapeHtml(JOGO.title)}</h3>
                <p class="dica">${erroArquivo ? "Não foi possível abrir o arquivo de resultados do app (sem internet?). " : ""}Ainda não há concursos guardados neste aparelho.</p></div>${acoes}</div>${prog}
                <p>Toque em <strong>⟳ Atualizar (CAIXA)</strong> para baixar os últimos concursos do site da CAIXA, ou em
                <strong>📂 Carregar planilha da CAIXA</strong> para abrir a planilha “Download de resultados” da CAIXA (.xlsx) ou um CSV (uma linha por concurso: concurso; data; dezenas).</p>
                ${fonte}`;
            return;
        }

        const L = periodo();
        const st = calcular(L);
        const listaAnos = anos();
        const ult = todos.at(-1);
        const sug = sugerir(st);
        const sugSet = new Set(sug);
        const qMin = R.apostaMin, qMax = Math.min(a, Math.max(R.apostaMax, 30));
        const qtds = []; for (let q = qMin; q <= qMax; q++) qtds.push([q, `${q} dezenas`]);
        const kCart = Math.min(S.k, sug.length);
        const combos = P.binom(sug.length, kCart);
        const ordenadas = [...st.dz].sort(ORDENS[S.res.ordem] || ORDENS.freq);
        const max = Math.max(1, ...st.dz.map((d) => d.f)), min = Math.min(...st.dz.map((d) => d.f));
        const fx = faixas();
        const ultSet = new Set(ult.dz);
        const pAtraso = (t) => (1 - p) ** t;

        // Um só seletor: "Calcular a partir de" um ano (até o último concurso) ou os últimos N concursos.
        const valPeriodo = S.res.modo === "ultimos" && Number(S.res.ultimos) > 0 ? `u:${S.res.ultimos}` : `a:${Number(S.res.de) || listaAnos[0]}`;
        const ultimosN = [10, 25, 50, 100, 200, 500, 1000].filter((q) => q < todos.length);
        const periodoHtml = `
            <div class="res-periodo">
                <label class="campo">Calcular a partir de
                    <select data-campo="periodo">
                        <optgroup label="Ano (até o último concurso)">${opcoes(listaAnos.map((y) => [`a:${y}`, y]), valPeriodo)}</optgroup>
                        <optgroup label="Últimos concursos">${opcoes(ultimosN.map((q) => [`u:${q}`, `Últimos ${P.fmtInt(q)}`]), valPeriodo)}</optgroup>
                    </select>
                </label>
                <p class="res-n"><strong>${plural(st.n, "concurso considerado", "concursos considerados")}</strong>${L.length ? ` · ${L[0].data} a ${L.at(-1).data}` : ""}</p>
            </div>`;

        box.innerHTML = `
            <div class="res-head">
                <div>
                    <h3>Resultados da ${escapeHtml(JOGO.title)}</h3>
                    ${todos.length < ult.n ? `<p class="dica">Faltam ${P.fmtInt(ult.n - todos.length)} concursos antigos: importe a planilha da CAIXA para completar.</p>` : ""}
                </div>
                ${acoes}
            </div>
            ${prog}
            ${fonte}

            <div class="res-ultimo">
                <div><small>Último concurso · nº ${P.fmtInt(ult.n)} · ${ult.data}${ult.g === 0 ? " · acumulou" : ult.g ? ` · ${plural(ult.g, "ganhador", "ganhadores")}` : ""}</small>
                <div class="bolas">${bolas(ult.dz)}</div></div>
                <button type="button" class="btn" data-conferir="${ult.n}" title="Conferir os cartões do editor com este resultado">🎯 Conferir meus cartões</button>
            </div>

            ${periodoHtml}
            ${!st.n ? `<p class="vazio">Nenhum concurso neste período.</p>` : `

            <section class="res-sug">
                <div class="res-sug-head">
                    <div>
                        <h4>🍀 Dezenas para jogar</h4>
                        <p class="dica">Escolhidas pelo histórico do período. Marque no volante e gere os cartões.</p>
                    </div>
                    <div class="res-sug-ctrl">
                        <label class="campo">Critério<select data-campo="criterio">${opcoes(Object.entries(CRITERIOS), S.res.criterio)}</select></label>
                        <label class="campo">Quantas<select data-campo="qtd">${opcoes(qtds, S.res.qtd)}</select></label>
                    </div>
                </div>
                <div class="bolas res-sug-bolas">${sug.map((t) => `<span class="bola cheia">${t}</span>`).join("")}</div>
                <div class="marcar-bar">
                    <button type="button" class="btn marcar-btn" data-acao="marcar">✔ Marcar estas ${sug.length} dezenas no volante</button>
                    <span>${sug.length > kCart ? `Com ${sug.length} dezenas e cartões de ${kCart}, dá para montar
                        C(${sug.length}, ${kCart}) = <strong>${P.fmtInt(combos)}</strong> cartões diferentes.` : `As ${sug.length} dezenas formam um cartão de ${kCart}.`}</span>
                    <span class="res-sug-mais">
                        ${ALEATORIOS.has(S.res.criterio) ? `<button type="button" class="btn mini" data-acao="resortear">🎲 Sortear outra vez</button>` : ""}
                        <button type="button" class="btn mini" data-acao="gerar-sug" title="Marca estas dezenas no volante e gera os cartões com a configuração atual">✨ Gerar cartões com elas</button>
                        <button type="button" class="btn mini" data-acao="copiar-sug">📋 Copiar</button>
                    </span>
                </div>
            </section>

            <h4 class="res-tit">Dezenas que mais saíram</h4>
            <div class="res-grid">
                <div>
                    <div class="heat" style="--cols:${R.colunas}">
                        ${st.dz.map((d) => `<span class="hc${sugSet.has(d.t) ? " sug" : ""}" style="--h:${(max === min ? 0.5 : (d.f - min) / (max - min)).toFixed(3)}" title="${d.t}: saiu ${d.f} vezes (${pct(d.f / st.n)} dos concursos) · atraso ${d.atraso}"><b>${d.t}</b><small>${d.f}</small></span>`).join("")}
                    </div>
                    <p class="dica">Cor mais forte = saiu mais vezes no período. Contorno = dezenas para jogar.</p>
                </div>
                <div class="res-tabela avancado">
                    <div class="seg res-ordem" role="group" aria-label="Ordenar">
                        ${[["freq", "Mais sorteadas"], ["menos", "Menos"], ["atraso", "Atraso"], ["dezena", "Dezena"]].map(([v, t]) => `<button type="button" class="seg-btn${S.res.ordem === v ? " on" : ""}" data-ordem="${v}">${t}</button>`).join("")}
                    </div>
                    <div class="res-scroll">
                        <table class="tabela">
                            <thead><tr><th>#</th><th>Dezena</th><th>Vezes</th><th>%</th><th title="Distância do valor esperado, em desvios padrão">Desvio</th><th title="Concursos desde a última vez que saiu">Atraso</th><th title="Maior atraso no período">Maior</th></tr></thead>
                            <tbody>${ordenadas.map((d, pos) => `<tr class="${sugSet.has(d.t) ? "sug" : ""}"><td>${pos + 1}</td><td><span class="bola mini${ultSet.has(d.t) ? " cheia" : ""}">${d.t}</span></td><td><strong>${P.fmtInt(d.f)}</strong></td><td>${pct(d.f / st.n)}</td><td class="z">${desvio(d.z)}</td><td>${d.atraso >= st.n ? `≥ ${P.fmtInt(d.atraso)}` : P.fmtInt(d.atraso)}</td><td>${P.fmtInt(d.maxAtraso)}</td></tr>`).join("")}</tbody>
                        </table>
                    </div>
                    <p class="dica">Dezena preenchida = saiu no último concurso.</p>
                </div>
            </div>

            <details class="res-math"${(matAberta ?? !simples()) ? " open" : ""}>
            <summary><span class="res-tit">📐 A matemática por trás</span> <small>valor esperado, desvio padrão, qui-quadrado, atraso (PG) e soma (PA)</small></summary>
            <ul class="mat res-mat">
                <li><strong>Valor esperado</strong> — cada dezena sai num concurso com probabilidade p = b/a = ${b}/${a} = ${nf1(p, 4)}.
                    Em n = ${P.fmtInt(st.n)} concursos, espera-se E = n·p = <strong>${nf1(st.E)}</strong> vezes para cada dezena
                    (observado: de ${P.fmtInt(min)} a ${P.fmtInt(max)}).</li>
                <li><strong>Desvio padrão</strong> (distribuição binomial) — σ = √(n·p·(1−p)) = <strong>${nf1(st.sd)}</strong>.
                    Cerca de 95% das dezenas devem ficar entre E ± 2σ = ${nf1(st.E - 2 * st.sd)} e ${nf1(st.E + 2 * st.sd)};
                    ${(() => { const fora = st.dz.filter((d) => Math.abs(d.z) > 2).length; return `${plural(fora, "dezena ficou", "dezenas ficaram")} fora (${pct(fora / a)}).`; })()}</li>
                <li><strong>Teste qui-quadrado</strong> — χ² = (a−1)/(a·n·p·(1−p)) · Σ(fᵢ − E)² = <strong>${nf1(st.qui, 2)}</strong> com ${st.gl} graus de liberdade
                    (o esperado num sorteio justo é ≈ ${st.gl}). Valor-p ${st.pv < 0.001 ? "< <strong>0,001</strong>" : `≈ <strong>${nf1(st.pv, 3)}</strong>`}:
                    ${st.pv >= 0.05
                        ? "as diferenças entre as dezenas são <strong>compatíveis com o acaso</strong> — nenhuma dezena se destaca de verdade."
                        : `as diferenças são <strong>maiores do que o acaso costuma produzir</strong> (valor-p < 0,05): pode ser variação natural ou alguma característica física do sorteio (bolas, globo). Mesmo assim o efeito é pequeno: a dezena que mais saiu apareceu em ${pct(max / st.n)} dos concursos e a que menos saiu em ${pct(min / st.n)}, contra ${pct(p)} esperados.`}</li>
                <li><strong>Atraso</strong> (progressão geométrica) — a chance de uma dezena ficar t concursos sem sair é (1−p)ᵗ:
                    ${[2, 5, 10].map((m) => Math.ceil(m / p)).map((t) => `<span class="pg">t = ${t}: ${P.fmtPct(pAtraso(t))}</span>`).join("")}
                    O atraso médio entre duas saídas é 1/p = ${nf1(1 / p)} concursos. Uma dezena atrasada <em>não</em> fica mais provável: a PG continua da mesma razão.</li>
                <li><strong>Soma das dezenas</strong> (soma da PA ${fmt(R.de)} + … + ${fmt(R.ate)}) — a soma média de um sorteio é b·(${R.de} + ${R.ate})/2 = <strong>${nf1(st.somaE)}</strong>
                    (σ ≈ ${nf1(st.somaSd)}); no período deu <strong>${nf1(st.soma)}</strong>.</li>
                <li><strong>Pares</strong> — esperado b·(pares do volante)/a = ${nf1(st.paresE, 2)} por concurso; no período: <strong>${nf1(st.pares, 2)}</strong>.</li>
                ${st.n > 1 ? `<li><strong>Repetidas do concurso anterior</strong> (média da hipergeométrica b·b/a) — esperado ${nf1(st.repE, 2)}; no período: <strong>${nf1(st.rep, 2)}</strong>.</li>` : ""}
            </ul>
            <p class="dica">A teoria completa está no <strong>Tutorial de Matemática</strong>, capítulo 13 (menu do SSena).</p>
            </details>
            <p class="res-aviso">⚠️ Cada sorteio é independente: o passado não muda a probabilidade do próximo concurso — todas as dezenas continuam com a mesma chance (${pct(p)})
                e todos os cartões com a mesma probabilidade. Use as estatísticas como <em>critério de escolha</em>, não como previsão.</p>

            <p class="so-simples dica res-mais">Tabela completa, conferência dos cartões em todos os concursos, lista de concursos e importação da planilha:
                <button type="button" class="link" data-acao="completo">abrir o modo Completo</button>.</p>
            <div class="avancado res-extra">
            <h4 class="res-tit" id="res-conf">🎯 Seus cartões no histórico</h4>
            <p>Confere os cartões do editor em todos os ${plural(st.n, "concurso", "concursos")} do período: quantas vezes cada faixa teria sido premiada.</p>
            <button type="button" class="btn" data-acao="conf-hist">🎯 Conferir meus cartões no período</button>
            ${confHist ? `
                <p class="dica">${plural(confHist.cartoes, "cartão", "cartões")} × ${plural(confHist.concursos, "concurso", "concursos")} (nº ${P.fmtInt(confHist.de)} a ${P.fmtInt(confHist.ate)})
                    = ${P.fmtInt(confHist.cartoes * confHist.concursos)} conferências · ${plural(confHist.premiados, "cartão premiado", "cartões premiados")} pelo menos uma vez.</p>
                <table class="tabela res-faixas"><thead><tr><th>Faixa</th><th>Acertos</th><th>Vezes</th><th>Esperado</th></tr></thead><tbody>
                    ${fx.map(([i, nome]) => {
                        const v = confHist.hist.get(i) || 0;
                        const esp = confHist.cartoes * confHist.concursos * P.prob(a, b, S.k, i);
                        return `<tr class="${v ? "tem" : ""}"><td>${escapeHtml(nome)}</td><td>${i}</td><td><strong>${P.fmtInt(v)}</strong></td><td>${esp >= 0.01 ? nf1(esp, 2) : esp ? "≈ 0" : "—"}</td></tr>`;
                    }).join("")}
                </tbody></table>
                <p class="dica">Esperado = cartões × concursos × P(acertos), com a probabilidade hipergeométrica de cartões de ${S.k} dezenas.</p>
                ${confHist.melhores.length ? `<ul class="premiados">${confHist.melhores.map((m) => `<li>Cartão ${m.ci + 1} → <strong>${m.k} acertos</strong> no concurso ${P.fmtInt(m.n)} (${m.data}) <em>${escapeHtml(new Map(fx).get(m.k) || "")}</em></li>`).join("")}</ul>` : `<p class="dica">Nenhum prêmio no período.</p>`}` : ""}

            <h4 class="res-tit">Concursos do período</h4>
            <div class="res-scroll">
                <table class="tabela res-concursos">
                    <thead><tr><th>Concurso</th><th>Data</th><th>Dezenas sorteadas</th><th>Ganhadores</th><th></th></tr></thead>
                    <tbody>${L.slice(-mostrar).reverse().map((c) => `<tr><td>${P.fmtInt(c.n)}</td><td>${c.data}</td><td><div class="bolas">${bolas(c.dz, sugSet)}</div></td><td>${c.g === 0 ? "Acumulou" : c.g ?? "—"}</td><td><button type="button" class="btn mini" data-conferir="${c.n}" title="Conferir os cartões do editor com este concurso">🎯</button></td></tr>`).join("")}</tbody>
                </table>
            </div>
            ${L.length > mostrar ? `<button type="button" class="btn" data-acao="mais">Mostrar mais 100 (de ${P.fmtInt(L.length)})</button>` : ""}
            <p class="dica">Nos concursos, as dezenas preenchidas são as “dezenas para jogar” escolhidas acima.</p>
            </div>`}`;
    };

    // ---------- Eventos (delegados: a aba é redesenhada a cada mudança) ----------
    box.addEventListener("toggle", (e) => { if (e.target.classList?.contains("res-math")) matAberta = e.target.open; }, true);
    box.addEventListener("change", (e) => {
        const campo = e.target.dataset.campo;
        if (!campo) return;
        if (campo === "periodo") {
            const [tipo, v] = e.target.value.split(":");
            S.res.modo = tipo === "u" ? "ultimos" : "ano";
            if (tipo === "u") S.res.ultimos = Number(v); else S.res.de = Number(v);
            sugCache = null;
            confHist = null;
        } else S.res[campo] = campo === "criterio" ? e.target.value : Number(e.target.value);
        mostrar = 30;
        save();
        render();
    });
    box.addEventListener("click", async (e) => {
        const el = e.target.closest("button");
        if (!el) return;
        if (el.dataset.ordem) { S.res.ordem = el.dataset.ordem; save(); render(); return; }
        if (el.dataset.conferir) {
            const c = todos.find((x) => x.n === Number(el.dataset.conferir));
            if (!c) return;
            if (!lerCartoes().cartoes.length) return alerta(`Concurso ${P.fmtInt(c.n)} (${c.data}): ${c.dz.join(";")}\n\nGere ou cole cartões na aba Cartões para conferir com este resultado.`, "Conferir");
            aplicarConferencia([...c.dz]);
            status(`Conferido com o concurso ${P.fmtInt(c.n)} de ${c.data}.`);
            return;
        }
        const st = () => calcular(periodo());
        switch (el.dataset.acao) {
            case "atualizar": atualizar(false); break;
            case "completo": definirUI("completo"); break;
            case "importar": $("file-resultados").click(); break;
            case "exportar": exportar(); break;
            case "mais": mostrar += 100; render(); break;
            case "conf-hist": conferirHistorico(periodo()); break;
            case "marcar": marcarNoVolante(sugerir(st()), `Dezenas para jogar (${CRITERIOS[S.res.criterio].toLowerCase()})`); break;
            case "resortear": sugCache = null; render(); break;
            case "gerar-sug": {
                const sug = sugerir(st());
                if (sug.length < S.k) return alerta(`Escolha pelo menos ${S.k} dezenas (os cartões têm ${S.k}).`, "Resultados");
                marcarNoVolante(sug, "Dezenas para jogar marcadas no volante");
                await gerar();
                break;
            }
            case "copiar-sug": {
                const ok = await copiar(`SSena — ${JOGO.title} — dezenas para jogar (${CRITERIOS[S.res.criterio]}): ${sugerir(st()).join(";")}`);
                toast(ok ? "Dezenas copiadas" : "Não foi possível copiar");
                break;
            }
        }
    });

    /** As q dezenas que mais saíram no período escolhido na aba (para o 🍀 Mesclar). */
    const maisSorteadas = async (q) => {
        await carregar();
        const L = periodo();
        if (!L.length) return null;
        const lista = [...calcular(L).dz].sort(ORDENS.freq).slice(0, q).map((d) => d.t);
        return { lista: lista.sort((x, y) => IDX.get(x) - IDX.get(y)), descricao: descricao() };
    };
    const descricao = () => {
        const L = periodo();
        return L.length ? `${plural(L.length, "concurso", "concursos")}, ${L[0].data} a ${L.at(-1).data}` : "sem concursos";
    };
    /** Pesos para o painel 🎲 Números aleatórios (origem "quentes" ou "frias"). */
    const pesos = async (tipo) => {
        await carregar();
        const L = periodo();
        return L.length ? pesosDe(calcular(L), tipo) : null;
    };

    return { render, pesos, descricao, maisSorteadas };
};

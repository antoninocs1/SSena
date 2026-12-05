// SSena — gerador de cartões (versão web do SSena em Delphi).
// Abre como Gerador/index.html?jogo=<id> (ids em hub/jogos.js).
(() => {
    "use strict";

    const $ = (id) => document.getElementById(id);
    const P = window.SSENA_PROB;
    const JOGOS = window.SSENA_JOGOS || [];
    const ICONS = window.SSENA_ICONS || {};
    const params = new URLSearchParams(location.search);
    const JOGO = JOGOS.find((j) => j.id === params.get("jogo")) || JOGOS[0];
    const R = JOGO.regras;
    const LIVRE = !!R.livre;
    const LETRAS = ["A", "B", "C", "D", "E", "F", "G", "H", "I", "J"];
    const MAX_CARTOES = 100000;
    const MAX_ENUMERAR = 200000;
    const VERSAO = new URLSearchParams(location.search).get("v") || "1.000";
    const KEY = `ssena-jogo-${JOGO.id}`;

    const escapeHtml = (t) => String(t).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

    // ---------- Tema (acompanha o menu do SSena) ----------
    const setTheme = (t) => document.documentElement.setAttribute("data-theme", t === "light" ? "light" : "dark");
    window.addEventListener("message", (e) => { if (e.data?.type === "ssena-tema") setTheme(e.data.theme); });
    window.addEventListener("storage", (e) => { if (e.key === "ssena-theme" && e.newValue) setTheme(e.newValue); });

    // ---------- Estado (salvo no navegador, por jogo — como o SSena.CNF e o SSena.TXT) ----------
    const padrao = () => ({
        k: R.padrao, b: R.sorteadas, de: R.de, ate: R.ate, qc: 1, qcV: 2,
        letras: false, cabecalho: true, numerar: true, substituir: false, modo: "aleatorio",
        filtros: { parmin: "", parmax: "", somamin: "", somamax: "", seqmax: "" },
        marcadas: [], fixas: [], editor: "", sorteio: [], sorteio2: [], conferido: false, aba: "cartoes", sorteQtd: 1, sorteOrigem: "volante",
        ultimos: [], ultimosRapido: false,
    });
    const load = () => {
        try {
            const s = JSON.parse(localStorage.getItem(KEY) || "null");
            if (s && typeof s === "object") {
                if (s.qcV !== 2) { s.qc = 1; s.qcV = 2; }   // novo padrão: 1 cartão (uma vez, depois vale a escolha do usuário)
                return { ...padrao(), ...s, filtros: { ...padrao().filtros, ...(s.filtros || {}) } };
            }
        } catch { /* dados inválidos: começa do zero */ }
        return padrao();
    };
    const S = load();
    if (!LIVRE) { S.b = R.sorteadas; S.de = R.de; S.ate = R.ate; S.letras = false; }
    let saveTimer = 0;
    const gravar = () => {
        clearTimeout(saveTimer);
        try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { /* cheio ou indisponível */ }
    };
    const save = () => {
        clearTimeout(saveTimer);
        saveTimer = setTimeout(gravar, 300);
    };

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
    /** Todas as dezenas do volante atual. */
    const universo = () => {
        const list = [];
        for (let n = S.de; n <= S.ate; n++) list.push(fmt(n));
        if (LIVRE && S.letras) list.push(...LETRAS);
        return list;
    };
    const total = () => universo().length; // a
    /** Lê dezenas de um texto ("1; 2, 03 - A"). */
    const lerDezenas = (texto) => {
        const out = [];
        (String(texto).toUpperCase().match(/\d+|\b[A-J]\b/g) || []).forEach((t) => {
            const tok = isLetra(t) ? t : fmt(Number(t));
            if (!out.includes(tok)) out.push(tok);
        });
        return out.sort(cmpTok);
    };

    const limites = () => {
        const a = total();
        if (LIVRE) return { kMin: 1, kMax: Math.max(1, Math.min(99, a)), bMax: Math.max(1, a) };
        return { kMin: R.apostaMin, kMax: R.apostaMax, bMax: R.sorteadas };
    };
    const clamp = (v, min, max) => Math.min(max, Math.max(min, Math.trunc(Number(v)) || min));

    const normalizar = () => {
        if (LIVRE) {
            S.de = clamp(S.de, 0, 100);
            S.ate = clamp(S.ate, 0, 100);
            if (S.ate < S.de) [S.de, S.ate] = [S.ate, S.de];
        }
        const L = limites();
        S.k = clamp(S.k, L.kMin, L.kMax);
        S.b = LIVRE ? clamp(S.b, 1, L.bMax) : R.sorteadas;
        S.qc = clamp(S.qc, 1, MAX_CARTOES);
        const u = new Set(universo());
        S.marcadas = S.marcadas.filter((t) => u.has(t)).sort(cmpTok);
        S.fixas = S.fixas.filter((t) => u.has(t)).sort(cmpTok);
        S.marcadas = S.marcadas.filter((t) => !S.fixas.includes(t));
    };

    /** Faixas de prêmio (no Personalizado: as 3 maiores quantidades de acertos). */
    const faixas = () => {
        if (!LIVRE) return R.faixas;
        return [S.b, S.b - 1, S.b - 2].filter((i) => i > 0).map((i) => [i, `${i} acerto${i > 1 ? "s" : ""}`]);
    };

    // ---------- Interface: referências ----------
    const ui = {
        app: $("app"), volante: $("volante"), marcadas: $("marcadas"), chips: $("chips"), resumo: $("resumo"),
        k: $("cfg-k"), qc: $("cfg-qc"), b: $("cfg-b"), de: $("cfg-de"), ate: $("cfg-ate"), modo: $("cfg-modo"),
        letras: $("cfg-letras"), cabecalho: $("cfg-cabecalho"), numerar: $("cfg-numerar"), substituir: $("cfg-substituir"),
        editor: $("editor"), status: $("status-hint"),
        f: { parmin: $("f-parmin"), parmax: $("f-parmax"), somamin: $("f-somamin"), somamax: $("f-somamax"), seqmax: $("f-seqmax") },
    };

    document.title = `${JOGO.title} · SSena`;
    $("jogo-titulo").textContent = JOGO.title.replace(/\s*\(.*\)$/, "");
    $("brand-icon").innerHTML = ICONS[JOGO.icon] || "🍀";
    if (JOGO.faixa) {
        // Faixa com o nome do jogo, a mesma imagem que o SSena em Delphi mostrava ao escolher o jogo.
        const img = $("jogo-faixa");
        img.src = `../${JOGO.faixa}`;
        img.alt = JOGO.title;
        img.hidden = false;
        $("jogo-titulo").classList.add("sr-only");
    }
    document.documentElement.style.setProperty("--jogo", JOGO.color);
    ui.app.classList.toggle("livre", LIVRE);
    $("status-ticker").textContent = `Programa SSena · Versão ${VERSAO} · Salvador-BA ·`;

    // ---------- Diálogos (InputQuery / MessageDlg do Delphi) ----------
    const dlg = $("dlg");
    const ask = ({ title = "SSena", message = "", html = false, input1, input2, ok = "OK", cancel = "Cancelar" }) => new Promise((resolve) => {
        $("dlg-title").textContent = title;
        $("dlg-msg")[html ? "innerHTML" : "textContent"] = message;
        [[input1, 1], [input2, 2]].forEach(([inp, n]) => {
            $(`dlg-field${n}`).hidden = !inp;
            if (inp) {
                $(`dlg-label${n}`).textContent = inp.label || "";
                $(`dlg-input${n}`).value = inp.value ?? "";
                $(`dlg-input${n}`).placeholder = inp.placeholder || "";
                $(`dlg-input${n}`).inputMode = inp.numeric ? "numeric" : "text";
            }
        });
        $("dlg-ok").textContent = ok;
        $("dlg-cancel").textContent = cancel;
        $("dlg-cancel").hidden = cancel === null;
        const done = (value) => {
            dlg.removeEventListener("close", onClose);
            $("dlg-cancel").onclick = null;
            resolve(value);
        };
        const onClose = () => done(dlg.returnValue === "ok"
            ? (input1 ? { v1: $("dlg-input1").value, v2: $("dlg-input2").value } : true)
            : null);
        dlg.returnValue = "";
        dlg.addEventListener("close", onClose);
        $("dlg-cancel").onclick = () => dlg.close("");
        $("dlg-x").onclick = () => dlg.close("");
        dlg.showModal();
        if (input1) { $("dlg-input1").focus(); $("dlg-input1").select(); }
    });
    const alerta = (message, title = "SSena") => ask({ title, message, cancel: null });

    let toastTimer = 0;
    const toast = (msg) => {
        const t = $("toast");
        t.textContent = msg;
        t.hidden = false;
        clearTimeout(toastTimer);
        toastTimer = setTimeout(() => (t.hidden = true), 2400);
    };
    const status = (msg) => { ui.status.textContent = msg; };

    // ---------- Volante ----------
    let modoToque = "marcar";
    let sorteioDestaque = new Set();

    const renderVolante = () => {
        const u = universo();
        const nums = u.filter((t) => !isLetra(t));
        const cols = LIVRE ? 10 : R.colunas;
        ui.volante.style.setProperty("--cols", cols);
        const marc = new Set(S.marcadas), fix = new Set(S.fixas);
        const cell = (t) => {
            const cls = ["dz"];
            if (marc.has(t)) cls.push("marcada");
            if (fix.has(t)) cls.push("fixa");
            if (sorteioDestaque.has(t)) cls.push("sorteada");
            if (isLetra(t)) cls.push("letra");
            const estado = fix.has(t) ? "fixa" : marc.has(t) ? "marcada" : "livre";
            return `<button type="button" class="${cls.join(" ")}" data-t="${t}" aria-pressed="${estado !== "livre"}" title="Dezena ${t}${estado !== "livre" ? ` (${estado})` : ""}">${t}</button>`;
        };
        let html = nums.map(cell).join("");
        if (LIVRE && S.letras) html += `<span class="quebra"></span>` + LETRAS.map(cell).join("");
        ui.volante.innerHTML = html;
        renderResumo();
    };

    const setEstado = (t, estado) => {
        S.marcadas = S.marcadas.filter((x) => x !== t);
        S.fixas = S.fixas.filter((x) => x !== t);
        if (estado === "marcada") S.marcadas.push(t);
        if (estado === "fixa") S.fixas.push(t);
    };
    const estadoDe = (t) => (S.fixas.includes(t) ? "fixa" : S.marcadas.includes(t) ? "marcada" : "livre");
    const proximoEstado = (t) => {
        const e = estadoDe(t);
        if (modoToque === "fixar") return e === "fixa" ? "marcada" : "fixa";
        return e === "livre" ? "marcada" : "livre";
    };
    const aplicar = (t, estado) => {
        if (estadoDe(t) === estado) return;
        setEstado(t, estado);
        const el = ui.volante.querySelector(`[data-t="${t}"]`);
        if (el) {
            el.classList.toggle("marcada", estado === "marcada");
            el.classList.toggle("fixa", estado === "fixa");
            el.setAttribute("aria-pressed", String(estado !== "livre"));
        }
    };
    const fimEdicao = () => {
        S.marcadas.sort(cmpTok);
        S.fixas.sort(cmpTok);
        renderResumo();
        save();
    };

    // Clique/toque marca; com o mouse dá para arrastar e marcar várias de uma vez.
    let arrasto = null;
    let tratadoNoPointer = false;
    ui.volante.addEventListener("pointerdown", (e) => {
        const el = e.target.closest(".dz");
        if (!el || e.button > 0) return;
        if (e.pointerType === "touch") return; // no toque, só o clique (deixa a página rolar)
        e.preventDefault();
        tratadoNoPointer = true;
        const estado = proximoEstado(el.dataset.t);
        arrasto = { estado };
        aplicar(el.dataset.t, estado);
        ui.volante.setPointerCapture(e.pointerId);
    });
    ui.volante.addEventListener("pointermove", (e) => {
        if (!arrasto) return;
        const el = document.elementFromPoint(e.clientX, e.clientY)?.closest?.(".dz");
        if (el && ui.volante.contains(el)) aplicar(el.dataset.t, arrasto.estado);
    });
    const fimArrasto = () => { if (arrasto) { arrasto = null; fimEdicao(); } };
    ui.volante.addEventListener("pointerup", fimArrasto);
    ui.volante.addEventListener("pointercancel", fimArrasto);
    ui.volante.addEventListener("click", (e) => {
        const el = e.target.closest(".dz");
        if (!el) return;
        // Mouse/caneta já tratados no pointerdown; aqui ficam toque e teclado.
        if (tratadoNoPointer) { tratadoNoPointer = false; return; }
        aplicar(el.dataset.t, proximoEstado(el.dataset.t));
        fimEdicao();
    });

    // Só os botões Marcar/Fixar do volante (há outros .seg-btn na tela: modo Simples/Completo, Resultados).
    const segToque = document.querySelectorAll(".volante-card .seg-btn[data-modo]");
    segToque.forEach((btn) => btn.addEventListener("click", () => {
        modoToque = btn.dataset.modo;
        segToque.forEach((b) => {
            b.classList.toggle("on", b === btn);
            b.setAttribute("aria-checked", String(b === btn));
        });
        ui.volante.classList.toggle("modo-fixar", modoToque === "fixar");
        $("lg-fixa").hidden = !S.fixas.length && modoToque !== "fixar";
        status(modoToque === "fixar" ? "Modo Fixar: as dezenas fixas entram em todos os cartões." : "Modo Marcar: toque nas dezenas para marcar ou desmarcar.");
    }));

    // ---------- Resumo (rótulos do SSena: dezenas marcadas, máximo de cartões, combinações, probabilidade) ----------
    const renderResumo = () => {
        const a = total(), k = S.k, b = S.b, f = S.fixas.length, n = S.marcadas.length;
        const precisa = k - f;
        const maxCartoes = precisa < 0 ? 0n : P.binom(n, precisa);
        const iTop = Math.min(k, b);
        const pTop = P.prob(a, b, k, iTop);
        const nomeTop = (faixas().find(([i]) => i === iTop) || [iTop, `${iTop} acertos`])[1];

        const todas = [...S.fixas, ...S.marcadas].sort(cmpTok);
        ui.marcadas.innerHTML = todas.length
            ? `<strong>Dezenas marcadas (${todas.length}):</strong> ${todas.map((t) => S.fixas.includes(t) ? `<b class="t-fixa">${t}</b>` : t).join(";")};`
            : `Toque nas dezenas do volante para escolher. Depois gere os cartões.`;

        ui.chips.innerHTML = [
            `<span class="chip"><small>Marcadas</small>${todas.length}</span>`,
            f ? `<span class="chip chip-fixa"><small>Fixas</small>${f}</span>` : "",
            `<span class="chip"><small>${escapeHtml(nomeTop)} com ${k}</small>${P.fmtUmEm(pTop)}</span>`,
        ].join("");

        const erros = [];
        if (f > k) erros.push(`Há ${f} dezenas fixas, mais que as ${k} de cada cartão.`);
        else if (n + f < k) erros.push(`Marque pelo menos ${k} dezenas (faltam ${k - n - f}) — ou use 🎲 Números aleatórios.`);
        ui.resumo.innerHTML = `
            <div><span>Nº de combinações possíveis C(a, k)</span><strong title="${P.fmtInt(P.binom(a, k))}">${P.fmtShort(P.binom(a, k))}</strong></div>
            <div><span>Probabilidade (x) de ${escapeHtml(nomeTop.toLowerCase())}</span><strong>${P.fmtPct(pTop)}</strong></div>
            <div><span>(1/x)</span><strong>${P.fmtUmEm(pTop)}</strong></div>
            <div><span>Nº máximo de cartões C(${n}, ${Math.max(0, precisa)})</span><strong title="${precisa < 0 ? "" : P.fmtInt(maxCartoes)}">${precisa < 0 ? "—" : P.fmtShort(maxCartoes)}</strong></div>
            ${erros.map((e) => `<p class="aviso">${escapeHtml(e)}</p>`).join("")}`;

        ajustarOrigem(todas.length);
        $("lg-fixa").hidden = !f && !(modoToque === "fixar");
        $("k-max").textContent = LIVRE ? `máx. ${limites().kMax}` : R.apostaMin === R.apostaMax ? "(fixo)" : `${R.apostaMin} a ${R.apostaMax}`;
        if (S.aba === "probabilidades") renderProbabilidades();
        renderPassos();
    };

    // ---------- Configuração ----------
    const syncForm = () => {
        const L = limites();
        ui.k.value = S.k; ui.k.min = L.kMin; ui.k.max = L.kMax;
        ui.k.disabled = L.kMin === L.kMax;
        ui.qc.value = S.qc; ui.qc.min = 1; ui.qc.max = MAX_CARTOES;
        ui.b.value = S.b; ui.b.max = L.bMax;
        ui.de.value = S.de; ui.ate.value = S.ate;
        ui.modo.value = S.modo;
        ui.letras.checked = S.letras; ui.cabecalho.checked = S.cabecalho; ui.numerar.checked = S.numerar; ui.substituir.checked = S.substituir;
        Object.entries(ui.f).forEach(([key, el]) => (el.value = S.filtros[key]));
        ui.qc.closest(".campo").classList.toggle("off", S.modo === "todas");
        renderFiltrosResumo();
        syncSorte();
    };

    const mudouConfig = (rerenderVolante = false) => {
        normalizar();
        syncForm();
        if (rerenderVolante) renderVolante(); else renderResumo();
        save();
    };

    ui.k.addEventListener("change", () => { S.k = ui.k.value; mudouConfig(); });
    ui.qc.addEventListener("change", () => { S.qc = ui.qc.value; mudouConfig(); });
    ui.b.addEventListener("change", () => { S.b = ui.b.value; mudouConfig(); });
    ui.de.addEventListener("change", () => { S.de = ui.de.value; mudouConfig(true); });
    ui.ate.addEventListener("change", () => { S.ate = ui.ate.value; mudouConfig(true); });
    ui.modo.addEventListener("change", () => { S.modo = ui.modo.value; mudouConfig(); });
    ui.letras.addEventListener("change", () => { S.letras = ui.letras.checked; mudouConfig(true); });
    ["cabecalho", "numerar", "substituir"].forEach((key) => ui[key].addEventListener("change", () => { S[key] = ui[key].checked; save(); }));
    document.querySelectorAll("[data-spin]").forEach((btn) => btn.addEventListener("click", () => {
        const key = btn.dataset.spin;
        S[key] = Number(S[key]) + Number(btn.dataset.d);
        mudouConfig();
    }));

    const renderFiltrosResumo = () => {
        const f = S.filtros;
        const partes = [];
        if (f.parmin !== "" || f.parmax !== "") partes.push(`pares ${f.parmin || 0}–${f.parmax !== "" ? f.parmax : "∞"}`);
        if (f.somamin !== "" || f.somamax !== "") partes.push(`soma ${f.somamin || 0}–${f.somamax !== "" ? f.somamax : "∞"}`);
        if (f.seqmax !== "") partes.push(`até ${f.seqmax} seguidas`);
        $("filtros-resumo").textContent = partes.length ? `(${partes.join(", ")})` : "(nenhum)";
    };
    Object.entries(ui.f).forEach(([key, el]) => el.addEventListener("change", () => {
        S.filtros[key] = el.value === "" ? "" : String(Math.max(0, Math.trunc(Number(el.value)) || 0));
        el.value = S.filtros[key];
        renderFiltrosResumo();
        save();
    }));
    $("btn-filtros-limpar").addEventListener("click", () => {
        Object.keys(S.filtros).forEach((k) => (S.filtros[k] = ""));
        syncForm();
        save();
    });

    // ---------- Botões do volante ----------
    $("btn-limpar").addEventListener("click", () => {
        S.marcadas = []; S.fixas = [];
        renderVolante(); save();
        status("Dezenas desmarcadas.");
    });
    $("btn-todas").addEventListener("click", () => {
        S.marcadas = universo().filter((t) => !S.fixas.includes(t));
        renderVolante(); save();
    });
    $("btn-inverter").addEventListener("click", () => {
        const marc = new Set([...S.marcadas, ...S.fixas]);
        S.marcadas = universo().filter((t) => !marc.has(t));
        S.fixas = [];
        renderVolante(); save();
    });

    const confirmarMarcar = async (lista, titulo) => {
        const linhas = [];
        for (let i = 0; i < lista.length; i += 20) linhas.push(lista.slice(i, i + 20).join(";") + ";");
        const ok = await ask({ title: titulo, message: `Deseja acrescentar as dezenas?\n\n${linhas.join("\n")}`, ok: "Acrescentar" });
        if (!ok) return;
        lista.forEach((t) => { if (estadoDe(t) === "livre") S.marcadas.push(t); });
        S.marcadas.sort(cmpTok);
        renderVolante(); save();
        status(`${lista.length} dezena(s) acrescentada(s).`);
    };

    $("btn-inserir").addEventListener("click", async () => {
        const r = await ask({ title: "Inserir dezenas", message: "Digite as dezenas que deseja inserir (separadas por ; , ou espaço).", input1: { value: "", placeholder: "ex.: 05;12;23;34" } });
        if (!r) return;
        const u = new Set(universo());
        const lidas = lerDezenas(r.v1);
        const fora = lidas.filter((t) => !u.has(t));
        const validas = lidas.filter((t) => u.has(t));
        if (fora.length) await alerta(`Fora do volante (ignoradas): ${fora.join(";")}`);
        if (validas.length) confirmarMarcar(validas, "Inserir dezenas");
    });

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

    $("btn-aleatorias").addEventListener("click", async () => {
        const u = universo().filter((t) => !isLetra(t));
        const r = await ask({ title: "Dezenas aleatórias", message: `Quantidade de dezenas aleatórias para gerar (1 a ${u.length}).`, input1: { value: String(S.k), numeric: true } });
        if (!r) return;
        const qtd = Math.trunc(Number(r.v1));
        if (!qtd || qtd < 1) return alerta("Digite somente valores numéricos.");
        if (qtd > u.length) return alerta("Excedida a quantidade de dezenas permitidas!");
        confirmarMarcar(amostra(u, qtd).sort(cmpTok), "Dezenas aleatórias");
    });

    $("btn-frequentes").addEventListener("click", async () => {
        const { cartoes } = lerCartoes();
        if (!cartoes.length) return alerta("Ainda não há cartões no editor para contar as dezenas.");
        const freq = contarFrequencia(cartoes);
        const ordem = [...freq.entries()].filter(([, c]) => c > 0).sort((x, y) => y[1] - x[1] || cmpTok(x[0], y[0]));
        const r = await ask({ title: "Dezenas mais usadas", message: `Quantas das dezenas que mais aparecem nos ${cartoes.length} cartões deseja marcar? (1 a ${ordem.length})`, input1: { value: String(Math.min(S.k, ordem.length)), numeric: true } });
        if (!r) return;
        const qtd = clamp(r.v1, 1, ordem.length);
        confirmarMarcar(ordem.slice(0, qtd).map(([t]) => t).sort(cmpTok), "Dezenas mais usadas");
    });

    // Progressões: marca dezenas em PA (aₙ = a₁ + (n−1)·r) ou PG (aₙ = a₁·qⁿ⁻¹)
    $("btn-progressao").addEventListener("click", async () => {
        const r = await ask({
            title: "Marcar dezenas em progressão",
            html: true,
            message: `<p>Use <strong>PA</strong> (soma a razão: a<sub>n</sub> = a<sub>1</sub> + (n − 1)·r) ou <strong>PG</strong> (multiplica: a<sub>n</sub> = a<sub>1</sub>·q<sup>n−1</sup>).</p>
                <p>Digite o tipo, o 1º termo e a razão. Ex.: <code>PA 3 7</code> → 03, 10, 17, 24… &nbsp; <code>PG 1 2</code> → 01, 02, 04, 08…</p>`,
            input1: { label: "Progressão (tipo, 1º termo, razão)", value: "PA 1 5" },
            input2: { label: "Quantidade de termos (vazio = até o fim do volante)", value: "", numeric: true },
        });
        if (!r) return;
        const m = /^\s*(PA|PG)\s*[;, ]\s*(-?\d+)\s*[;, ]\s*(-?\d+(?:[.,]\d+)?)\s*$/i.exec(r.v1);
        if (!m) return alerta("Formato: PA 1º-termo razão (ex.: PA 3 7) ou PG 1º-termo razão (ex.: PG 1 2).");
        const tipo = m[1].toUpperCase(), a1 = Number(m[2]), razao = Number(m[3].replace(",", "."));
        const limite = r.v2.trim() ? Math.max(1, Math.trunc(Number(r.v2)) || 1) : Infinity;
        if (tipo === "PA" && razao === 0) return alerta("Na PA a razão não pode ser zero (todos os termos seriam iguais).");
        if (tipo === "PG" && (razao === 0 || Math.abs(razao) === 1 || a1 === 0)) return alerta("Na PG use 1º termo diferente de zero e razão diferente de 0, 1 e −1.");
        const termos = [];
        let t = a1;
        for (let n = 1; n <= limite && n <= 200; n++) {
            t = tipo === "PA" ? a1 + (n - 1) * razao : a1 * Math.pow(razao, n - 1);
            if (!Number.isInteger(t) || t < S.de || t > S.ate) {
                if ((tipo === "PA" && ((razao > 0 && t > S.ate) || (razao < 0 && t < S.de))) || (tipo === "PG" && Math.abs(t) > S.ate)) break;
                continue;
            }
            termos.push(t);
        }
        if (!termos.length) return alerta("Nenhum termo dessa progressão cai dentro do volante.");
        const soma = termos.reduce((s, x) => s + x, 0);
        const formula = tipo === "PA"
            ? `Sₙ = n·(a₁ + aₙ)/2 = ${termos.length}·(${termos[0]} + ${termos[termos.length - 1]})/2 = ${soma}`
            : `Sₙ = a₁·(qⁿ − 1)/(q − 1) = ${soma}`;
        status(`${tipo}: ${termos.length} termos, ${formula}`);
        confirmarMarcar(termos.map(fmt), `${tipo} (a₁ = ${a1}, ${tipo === "PA" ? "r" : "q"} = ${razao}) · ${termos.length} termos · soma ${soma}`);
    });

    $("btn-ocultar-sorteio").addEventListener("click", () => {
        sorteioDestaque = new Set();
        $("lg-sorteada").hidden = true;
        renderVolante();
    });

    // ---------- Geração de cartões ----------
    const lerFiltros = () => {
        const f = S.filtros;
        const num = (v) => (v === "" ? null : Number(v));
        return { parmin: num(f.parmin), parmax: num(f.parmax), somamin: num(f.somamin), somamax: num(f.somamax), seqmax: num(f.seqmax) };
    };
    const temFiltro = (F) => Object.values(F).some((v) => v !== null);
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

    const dataHora = () => new Date().toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" });

    /**
     * Gera os cartões e acrescenta no editor.
     * opts.rapido = painel "🎲 Números aleatórios": sempre aleatório, com opts.qc cartões,
     * sorteando no volante inteiro (opts.origem = "volante") ou só nas dezenas marcadas.
     */
    const gerar = async (opts = {}) => {
        normalizar();
        const k = S.k, fixas = S.fixas.slice();
        let pool = S.marcadas.slice();
        // Modo Simples: sem filtros nem desdobramento (essas opções só aparecem no modo Completo).
        let modo = simples ? "aleatorio" : S.modo, qcPedido = S.qc;
        const doVolante = () => universo().filter((t) => !fixas.includes(t));
        let pesos = null;
        if (opts.rapido) {
            modo = "aleatorio";
            qcPedido = opts.qc;
            if (opts.origem === "volante") pool = doVolante();
            if (opts.origem === "quentes" || opts.origem === "frias") {
                // 🎲 + histórico: sorteio no volante inteiro, com mais chance para as dezenas quentes (ou frias).
                pesos = await RESULTADOS?.pesos(opts.origem);
                if (!pesos) return alerta("Não há resultados carregados para este jogo. Abra a aba 📈 Resultados e toque em ⟳ Atualizar.");
                pool = doVolante();
            }
        } else if (!pool.length && !fixas.length) {
            // Facilita: sem dezenas marcadas, oferece a "surpresinha" no volante inteiro.
            const ok = await ask({
                title: "Gerar cartões",
                message: `Nenhuma dezena marcada.\n\nSortear ${P.fmtInt(S.qc)} cartão(ões) de ${k} dezenas usando todo o volante (${total()} dezenas)?`,
                ok: "🎲 Sortear",
            });
            if (!ok) return;
            pool = doVolante();
            modo = "aleatorio";
        }
        const precisa = k - fixas.length;
        if (!pool.length && !fixas.length) return alerta("Marque as dezenas no volante antes de gerar os cartões.");
        if (precisa < 0) return alerta(`Há ${fixas.length} dezenas fixas, mais que as ${k} dezenas de cada cartão.`);
        if (pool.length < precisa) return alerta(`Para cartões de ${k} dezenas marque pelo menos ${k} (há ${pool.length + fixas.length}).`);

        const totalComb = P.binom(pool.length, precisa);
        const F = lerFiltros();
        const filtrar = !simples && temFiltro(F);
        const montar = (combo) => [...fixas, ...combo].sort(cmpTok);
        let cartoes = [];
        let repetidos = 0, rejeitados = 0;
        const t0 = performance.now();

        if (modo === "todas") {
            if (totalComb > BigInt(MAX_CARTOES) * (filtrar ? 20n : 1n)) {
                return alerta(`São ${P.fmtInt(totalComb)} combinações — o limite é ${P.fmtInt(MAX_CARTOES)} cartões por vez. Marque menos dezenas, fixe algumas ou use o modo aleatório.`);
            }
            for (const c of combinacoes(pool, precisa)) {
                const cartao = montar(c);
                if (filtrar && !passa(cartao, F)) { rejeitados++; continue; }
                cartoes.push(cartao);
                if (cartoes.length > MAX_CARTOES) return alerta(`Mesmo com os filtros passam de ${P.fmtInt(MAX_CARTOES)} cartões. Ajuste os filtros ou marque menos dezenas.`);
            }
        } else {
            let qc = qcPedido;
            if (!filtrar && BigInt(qc) > totalComb) {
                const ok = await ask({ title: "Gerar cartões", message: `Com ${pool.length} dezenas${fixas.length ? ` (+${fixas.length} fixas)` : ""} só existem ${P.fmtInt(totalComb)} cartões diferentes de ${k} dezenas — C(${pool.length}, ${precisa}).\n\nGerar todos os ${P.fmtInt(totalComb)}?`, ok: "Gerar" });
                if (!ok) return;
                qc = Number(totalComb);
            }
            if (totalComb <= BigInt(MAX_ENUMERAR) && !pesos) {
                // Poucas combinações: lista todas e sorteia entre elas (nunca repete).
                let todas = [];
                for (const c of combinacoes(pool, precisa)) {
                    const cartao = montar(c);
                    if (filtrar && !passa(cartao, F)) { rejeitados++; continue; }
                    todas.push(cartao);
                }
                cartoes = amostra(todas, Math.min(qc, todas.length));
                todas = null;
            } else {
                // Muitas combinações: sorteia e descarta repetidos (o "Rpt" do SSena em Delphi).
                const vistos = new Set();
                const limiteTentativas = qc * 60 + 20000;
                for (let tent = 0; tent < limiteTentativas && cartoes.length < qc; tent++) {
                    const cartao = montar(pesos ? amostraPonderada(pool, precisa, pesos) : amostra(pool, precisa));
                    const chave = cartao.join(";");
                    if (vistos.has(chave)) { repetidos++; continue; }
                    if (filtrar && !passa(cartao, F)) { rejeitados++; continue; }
                    vistos.add(chave);
                    cartoes.push(cartao);
                }
            }
            if (cartoes.length < qc) {
                await alerta(`Foram gerados ${P.fmtInt(cartoes.length)} de ${P.fmtInt(qc)} cartões: não há mais combinações diferentes${filtrar ? " que passem nos filtros" : ""}.`);
            }
        }
        if (!cartoes.length) return alerta("Nenhum cartão passou nos filtros. Afrouxe os filtros e tente de novo.");

        cartoes.sort(cmpCartao);
        const linhas = [];
        if (S.cabecalho) linhas.push(`====Cartões Gerados — ${JOGO.title} — ${k} dezenas — ${dataHora()}====`);
        cartoes.forEach((c, i) => linhas.push(`${S.numerar ? `${i + 1});` : ""}${c.join(";")};`));
        const texto = linhas.join("\n");
        const atual = S.substituir ? "" : ui.editor.value.replace(/\s+$/, "");
        ui.editor.value = atual ? `${atual}\n${texto}` : texto;
        S.editor = ui.editor.value;
        save();
        atualizarContagem();
        mostrarAba("cartoes");
        ui.editor.scrollTop = ui.editor.scrollHeight;
        const ms = Math.round(performance.now() - t0);
        const nCart = cartoes.length === 1 ? "1 cartão gerado" : `${P.fmtInt(cartoes.length)} cartões gerados`;
        status(`${nCart} em ${ms} ms` + (pesos ? ` · ponderado pelo histórico (${opts.origem === "frias" ? "frias" : "quentes"}: ${RESULTADOS.descricao()})` : "") +
            (repetidos ? ` · ${P.fmtInt(repetidos)} repetidos descartados` : "") +
            (rejeitados ? ` · ${P.fmtInt(rejeitados)} barrados pelos filtros` : "") + ".");
        toast(nCart);
        // Guarda os últimos números gerados para mostrar de novo ao voltar a este jogo.
        S.ultimos = cartoes.slice(0, MOSTRAR);
        S.ultimosTotal = cartoes.length;
        S.ultimosRapido = !!opts.rapido;
        save();
        mostrarSorteados(cartoes, opts.rapido);
    };
    $("btn-gerar").addEventListener("click", () => gerar());

    // ---------- Painel "🎲 Números aleatórios" (Surpresinha) ----------
    const sorte = { qtd: $("sorte-qtd"), k: $("sorte-k"), origem: $("sorte-origem"), res: $("sorte-res") };
    const syncSorte = () => {
        const L = limites();
        const opcoes = [];
        for (let k = L.kMin; k <= Math.min(L.kMax, L.kMin + 40); k++) opcoes.push(k);
        sorte.k.innerHTML = opcoes.map((k) => `<option value="${k}"${k === S.k ? " selected" : ""}>${k}</option>`).join("");
        sorte.k.disabled = opcoes.length === 1;
        // Uma só quantidade de cartões para os dois geradores (painel 🎲 e Configuração).
        if (![...sorte.qtd.options].some((o) => o.value === String(S.qc))) {
            [...sorte.qtd.querySelectorAll(".extra")].forEach((o) => o.remove());
            const o = new Option(P.fmtInt(S.qc), String(S.qc));
            o.className = "extra";
            const depois = [...sorte.qtd.options].find((x) => Number(x.value) > S.qc);
            sorte.qtd.add(o, depois || null);
        }
        sorte.qtd.value = String(S.qc);
        sorte.origem.value = S.sorteOrigem || "volante";
    };
    sorte.k.addEventListener("change", () => { S.k = Number(sorte.k.value); mudouConfig(); });
    sorte.qtd.addEventListener("change", () => { S.qc = Number(sorte.qtd.value); mudouConfig(); });
    sorte.origem.addEventListener("change", () => { S.sorteOrigem = sorte.origem.value; save(); });

    /**
     * Um gerador só: ao marcar dezenas suficientes no volante, o painel 🎲 passa a sortear entre as marcadas;
     * ao limpar o volante, volta para o volante inteiro. Só muda na passagem (respeita a escolha do usuário).
     */
    let marcadasAntes = null;
    const ajustarOrigem = (m) => {
        const antes = marcadasAntes;
        marcadasAntes = m;
        if (antes === null) return;
        let nova = null;
        if (antes < S.k && m >= S.k && S.sorteOrigem === "volante") nova = "marcadas";
        if (antes > 0 && m === 0 && S.sorteOrigem === "marcadas") nova = "volante";
        if (!nova) return;
        S.sorteOrigem = nova;
        sorte.origem.value = nova;
        sorte.origem.classList.remove("piscar");
        void sorte.origem.offsetWidth;
        sorte.origem.classList.add("piscar");
    };
    $("btn-sorte").addEventListener("click", () => {
        if (sorte.origem.value === "marcadas" && !S.marcadas.length && !S.fixas.length) {
            return alerta("Não há dezenas marcadas. Escolha “Todo o volante” ou marque as dezenas primeiro.");
        }
        gerar({ rapido: true, qc: S.qc, origem: sorte.origem.value });
    });

    /** Mostra em destaque os cartões que acabaram de ser gerados. */
    const MOSTRAR = 30;
    const mostrarSorteados = (cartoes, rapido, total = cartoes.length, rolar = true) => {
        const fix = new Set(S.fixas);
        cartoes = cartoes.slice(0, MOSTRAR);
        const lista = cartoes.map((c, i) => `
            <li style="--i:${Math.min(i, 12)}"><span class="n">${i + 1}</span>${c.map((t) => `<span class="num${fix.has(t) ? " fixa" : ""}">${t}</span>`).join("")}${cartoes.length > 1 ? `<button type="button" class="btn mini" data-marcar="${i}" title="Marcar só as dezenas do cartão ${i + 1} no volante">✔ Marcar este</button>` : ""}</li>`).join("");
        sorte.res.innerHTML = `
            <div class="marcar-bar">
                <button type="button" class="btn marcar-btn" id="sorte-marcar" title="Marca no volante (a matriz do jogo) as dezenas ${cartoes.length === 1 ? "do cartão gerado" : `dos ${P.fmtInt(cartoes.length)} cartões gerados`}">
                    ✔ Marcar ${cartoes.length === 1 ? "estes números" : "os números"} no volante
                </button>
                <span>Leva as dezenas sorteadas para a matriz do jogo — depois é só ajustar ou gerar mais cartões com elas.</span>
            </div>
            <ol class="sorteados">${lista}</ol>
            <div class="sorte-acoes">
                <span>${total > cartoes.length ? `Mostrando ${cartoes.length} de ${P.fmtInt(total)} cartões. ` : ""}Também estão na aba <strong>Cartões</strong>.</span>
                <button type="button" class="btn" id="sorte-copiar">📋 Copiar</button>
                <button type="button" class="btn" id="sorte-compartilhar">📤 Compartilhar</button>
                ${rapido ? `<button type="button" class="btn" id="sorte-denovo">🎲 Gerar de novo</button>` : ""}
            </div>`;
        const texto = cartoes.map((c) => c.join(" - ")).join("\n");
        $("sorte-copiar").addEventListener("click", async () => toast((await copiar(texto)) ? "Copiado!" : "Não foi possível copiar."));
        $("sorte-compartilhar").addEventListener("click", async () => {
            const t = `SSena — ${JOGO.title}\n${texto}`;
            if (navigator.share) { try { await navigator.share({ title: `SSena — ${JOGO.title}`, text: t }); } catch { /* cancelado */ } }
            else window.open(`https://wa.me/?text=${encodeURIComponent(t.slice(0, 6000))}`, "_blank", "noopener");
        });
        $("sorte-denovo")?.addEventListener("click", () => $("btn-sorte").click());
        $("sorte-marcar").addEventListener("click", () => marcarNoVolante(cartoes.flat(),
            cartoes.length === 1 ? "Dezenas do cartão marcadas no volante" : `Dezenas dos ${P.fmtInt(cartoes.length)} cartões marcadas no volante`));
        sorte.res.querySelectorAll("[data-marcar]").forEach((btn) => btn.addEventListener("click", () =>
            marcarNoVolante(cartoes[Number(btn.dataset.marcar)], `Cartão ${Number(btn.dataset.marcar) + 1} marcado no volante`)));
        if (rolar) $("sorte-card").scrollIntoView({ behavior: "smooth", block: "nearest" });
    };

    /**
     * Marca no volante (a matriz do jogo) as dezenas geradas, no lugar das marcadas antes.
     * As dezenas fixas continuam fixas.
     */
    const marcarNoVolante = (dezenas, msg) => {
        const u = new Set(universo());
        const novas = [...new Set(dezenas)].filter((t) => u.has(t) && !S.fixas.includes(t)).sort(cmpTok);
        S.marcadas = novas;
        renderVolante();
        save();
        novas.forEach((t) => ui.volante.querySelector(`[data-t="${t}"]`)?.classList.add("piscar"));
        setTimeout(() => ui.volante.querySelectorAll(".piscar").forEach((el) => el.classList.remove("piscar")), 1400);
        ui.volante.scrollIntoView({ behavior: "smooth", block: "center" });
        status(`${msg}: ${novas.join(";")}${novas.length ? ";" : ""}`);
        toast(`${msg} (${novas.length + S.fixas.length} dezenas)`);
    };

    // ---------- Guia de passos ----------
    const renderPassos = () => {
        const marcadas = S.marcadas.length + S.fixas.length;
        const temCartoes = /\d/.test(ui.editor.value);
        const passo = S.conferido && temCartoes ? 5 : temCartoes ? 4 : marcadas >= S.k ? 3 : marcadas ? 2 : 1;
        document.querySelectorAll("#passos li").forEach((li) => {
            const n = Number(li.dataset.passo);
            li.classList.toggle("feito", n < passo);
            li.classList.toggle("atual", n === passo);
        });
    };
    document.querySelectorAll("#passos li").forEach((li) => li.addEventListener("click", () => {
        const n = Number(li.dataset.passo);
        if (n === 1) ui.volante.scrollIntoView({ behavior: "smooth", block: "center" });
        if (n === 2) { document.querySelector(".config-card").scrollIntoView({ behavior: "smooth", block: "center" }); ui.k.focus({ preventScroll: true }); }
        if (n === 3) { $("btn-gerar").scrollIntoView({ behavior: "smooth", block: "center" }); $("btn-gerar").focus({ preventScroll: true }); }
        if (n === 4) conferir();
    }));

    // ---------- Editor (aba Cartões) ----------
    /** Lê os cartões do editor (ignora cabeçalhos "===" e a numeração "12);"). */
    const lerCartoes = () => {
        const cartoes = [];
        ui.editor.value.split(/\r?\n/).forEach((linha, idx) => {
            if (!linha.trim() || linha.includes("===")) return;
            const semNum = linha.replace(/^\s*\d+\)\s*;?/, "");
            const dz = lerDezenas(semNum);
            if (dz.length) cartoes.push({ linha: idx + 1, num: (/^\s*(\d+)\)/.exec(linha) || [])[1], dz });
        });
        return { cartoes };
    };
    const atualizarContagem = () => {
        const n = lerCartoes().cartoes.length;
        $("n-cartoes").textContent = n ? P.fmtInt(n) : "";
        renderPassos();
    };
    let editorTimer = 0;
    ui.editor.addEventListener("input", () => {
        clearTimeout(editorTimer);
        editorTimer = setTimeout(() => { S.editor = ui.editor.value; save(); atualizarContagem(); }, 400);
    });

    const textoAtivo = () => (S.aba === "conferencia" ? relatorio : ui.editor.value);
    const nomeArquivo = (ext) => `SSena-${JOGO.id}${S.aba === "conferencia" ? "-conferencia" : ""}.${ext}`;
    const baixar = (conteudo, nome, tipo) => {
        const url = URL.createObjectURL(new Blob([conteudo], { type: tipo }));
        const a = Object.assign(document.createElement("a"), { href: url, download: nome });
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
    };
    const copiar = async (texto) => {
        try { await navigator.clipboard.writeText(texto); return true; } catch {
            const ta = Object.assign(document.createElement("textarea"), { value: texto });
            document.body.appendChild(ta); ta.select();
            const ok = document.execCommand("copy"); ta.remove(); return ok;
        }
    };

    $("tb-limpar").addEventListener("click", async () => {
        if (S.aba === "conferencia") { relatorio = ""; S.conferido = false; renderConferencia(); save(); return; }
        if (!ui.editor.value.trim()) return;
        if (!(await ask({ title: "Limpar editor", message: "Apagar todos os cartões do editor?", ok: "Apagar" }))) return;
        ui.editor.value = ""; S.editor = ""; save(); atualizarContagem();
    });
    $("tb-copiar").addEventListener("click", async () => {
        const t = textoAtivo();
        if (!t.trim()) return toast("Nada para copiar.");
        toast((await copiar(t)) ? "Copiado!" : "Não foi possível copiar.");
    });
    $("tb-compartilhar").addEventListener("click", async () => {
        const t = textoAtivo();
        if (!t.trim()) return toast("Nada para compartilhar.");
        const texto = `SSena — ${JOGO.title}\n${t}`;
        if (navigator.share) {
            try { await navigator.share({ title: `SSena — ${JOGO.title}`, text: texto }); } catch { /* cancelado */ }
        } else {
            window.open(`https://wa.me/?text=${encodeURIComponent(texto.slice(0, 6000))}`, "_blank", "noopener");
        }
    });
    $("tb-baixar").addEventListener("click", () => {
        const t = textoAtivo();
        if (!t.trim()) return toast("Nada para salvar.");
        baixar(t.replace(/\n/g, "\r\n"), nomeArquivo("txt"), "text/plain;charset=utf-8");
    });
    $("tb-abrir").addEventListener("click", () => $("file-abrir").click());
    $("file-abrir").addEventListener("change", async (e) => {
        const file = e.target.files?.[0];
        e.target.value = "";
        if (!file) return;
        const buf = await file.arrayBuffer();
        // Arquivos do SSena em Delphi estão em Windows-1252: se não for UTF-8 válido, lê assim.
        let txt;
        try { txt = new TextDecoder("utf-8", { fatal: true }).decode(buf); } catch { txt = new TextDecoder("windows-1252").decode(buf); }
        txt = txt.replace(/\r\n?/g, "\n").replace(/^﻿/, "");
        const substituir = !ui.editor.value.trim() || await ask({ title: `Abrir ${file.name}`, message: "Substituir o conteúdo do editor? (Cancelar acrescenta no fim)", ok: "Substituir", cancel: "Acrescentar" });
        ui.editor.value = substituir ? txt : `${ui.editor.value.replace(/\s+$/, "")}\n${txt}`;
        S.editor = ui.editor.value; save(); atualizarContagem(); mostrarAba("cartoes");
        toast(`${file.name} aberto`);
    });
    $("tb-csv").addEventListener("click", () => {
        const { cartoes } = lerCartoes();
        if (!cartoes.length) return toast("Não há cartões para exportar.");
        const maxDz = Math.max(...cartoes.map((c) => c.dz.length));
        const cab = ["Cartão", ...Array.from({ length: maxDz }, (_, i) => `D${i + 1}`)];
        if (S.conferido) cab.push("Acertos");
        const acertosPor = S.conferido ? conferirCartoes(cartoes, new Set(S.sorteio), S.sorteio2.length ? new Set(S.sorteio2) : null) : null;
        const linhas = [cab.join(";"), ...cartoes.map((c, i) => {
            const cols = [c.num || i + 1, ...c.dz.map((t) => (isLetra(t) ? t : `="${t}"`))];
            while (cols.length < maxDz + 1) cols.push("");
            if (acertosPor) cols.push(acertosPor[i].melhor);
            return cols.join(";");
        })];
        baixar("﻿" + linhas.join("\r\n"), `SSena-${JOGO.id}.csv`, "text/csv;charset=utf-8");
    });
    $("tb-imprimir").addEventListener("click", () => {
        const t = textoAtivo();
        if (!t.trim()) return toast("Nada para imprimir.");
        $("print-area").textContent = `SSena — ${JOGO.title} — ${dataHora()}\n\n${t}`;
        window.print();
    });
    $("tb-estatisticas").addEventListener("click", () => {
        const t = ui.editor.value;
        const linhas = t ? t.split("\n") : [];
        const sel = ui.editor.value.substring(ui.editor.selectionStart, ui.editor.selectionEnd);
        const { cartoes } = lerCartoes();
        const dzs = cartoes.reduce((s, c) => s + c.dz.length, 0);
        ask({
            title: "Estatísticas (Editor)",
            ok: "Fechar",
            cancel: null,
            message: [
                `Quantidade de caracteres (incluindo quebras de linha): ${P.fmtInt(t.length)}`,
                `Quantidade de caracteres (sem quebras): ${P.fmtInt(t.replace(/\n/g, "").length)}`,
                `Quantidade de linhas: ${P.fmtInt(linhas.length)}`,
                `Quantidade de cartões: ${P.fmtInt(cartoes.length)}`,
                `Dezenas apostadas no total: ${P.fmtInt(dzs)}`,
                `Caracteres selecionados: ${P.fmtInt(sel.length)}`,
            ].join("\n"),
        });
    });

    // Localizar / substituir (FindDialog e ReplaceDialog do Delphi)
    const findbar = $("findbar");
    const abrirLocalizar = () => {
        mostrarAba("cartoes");
        findbar.hidden = false;
        const sel = ui.editor.value.substring(ui.editor.selectionStart, ui.editor.selectionEnd);
        if (sel && !sel.includes("\n")) $("find-text").value = sel;
        $("find-text").focus();
        $("find-text").select();
    };
    const localizar = (avisar = true) => {
        const q = $("find-text").value;
        if (!q) return false;
        const t = ui.editor.value;
        let pos = t.indexOf(q, ui.editor.selectionEnd);
        if (pos < 0) pos = t.indexOf(q); // volta ao início
        if (pos < 0) { if (avisar) toast("Texto não encontrado!"); return false; }
        ui.editor.focus();
        ui.editor.setSelectionRange(pos, pos + q.length);
        const linha = t.slice(0, pos).split("\n").length;
        ui.editor.scrollTop = Math.max(0, (linha - 3) * parseFloat(getComputedStyle(ui.editor).lineHeight || "18"));
        return true;
    };
    $("tb-localizar").addEventListener("click", () => (findbar.hidden ? abrirLocalizar() : (findbar.hidden = true)));
    $("find-close").addEventListener("click", () => (findbar.hidden = true));
    $("find-next").addEventListener("click", () => localizar());
    $("find-text").addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); localizar(); } });
    $("find-replace").addEventListener("click", () => {
        const q = $("find-text").value;
        const sel = ui.editor.value.substring(ui.editor.selectionStart, ui.editor.selectionEnd);
        if (q && sel === q) {
            ui.editor.setRangeText($("find-repl").value, ui.editor.selectionStart, ui.editor.selectionEnd, "end");
            S.editor = ui.editor.value; save();
        }
        localizar();
    });
    $("find-all").addEventListener("click", () => {
        const q = $("find-text").value;
        if (!q) return;
        const partes = ui.editor.value.split(q);
        if (partes.length < 2) return toast("Texto não encontrado!");
        ui.editor.value = partes.join($("find-repl").value);
        S.editor = ui.editor.value; save(); atualizarContagem();
        toast(`${partes.length - 1} substituição(ões).`);
    });

    // ---------- Conferência ----------
    let relatorio = "";

    /** Acertos de cada cartão em um ou dois sorteios. */
    const conferirCartoes = (cartoes, s1, s2) => cartoes.map((c) => {
        const a1 = c.dz.filter((t) => s1.has(t)).length;
        const a2 = s2 ? c.dz.filter((t) => s2.has(t)).length : null;
        return { a1, a2, melhor: s2 ? Math.max(a1, a2) : a1 };
    });

    const conferir = async () => {
        const dupla = R.sorteios === 2;
        const r = await ask({
            title: "Conferir dezenas sorteadas",
            message: `Digite as ${S.b} dezenas sorteadas (separadas por ; , ou espaço).`,
            input1: { label: dupla ? "1º sorteio" : "Dezenas sorteadas", value: S.sorteio.join(";"), placeholder: "ex.: 04;15;23;31;42;58" },
            input2: dupla ? { label: "2º sorteio", value: S.sorteio2.join(";") } : undefined,
            ok: "Conferir",
        });
        if (!r) return;
        const u = new Set(universo());
        const s1 = lerDezenas(r.v1).filter((t) => u.has(t));
        const s2 = dupla ? lerDezenas(r.v2).filter((t) => u.has(t)) : [];
        if (!s1.length) return alerta("Digite as dezenas sorteadas.");
        const avisos = [];
        if (s1.length !== S.b) avisos.push(`Foram informadas ${s1.length} dezenas${dupla ? " no 1º sorteio" : ""}; o jogo sorteia ${S.b}.`);
        if (dupla && s2.length && s2.length !== S.b) avisos.push(`Foram informadas ${s2.length} dezenas no 2º sorteio; o jogo sorteia ${S.b}.`);
        if (avisos.length && !(await ask({ title: "Conferir", message: `${avisos.join("\n")}\n\nConferir assim mesmo?`, ok: "Conferir" }))) return;
        aplicarConferencia(s1, s2);
    };
    /** Confere os cartões do editor com estas dezenas sorteadas (também usado pela aba Resultados). */
    const aplicarConferencia = (s1, s2 = []) => {
        S.sorteio = s1; S.sorteio2 = s2; S.conferido = true;
        sorteioDestaque = new Set([...s1, ...s2]);
        $("lg-sorteada").hidden = false;
        renderVolante();
        renderConferencia();
        mostrarAba("conferencia");
        save();
    };
    $("tb-conferir").addEventListener("click", conferir);

    const renderConferencia = () => {
        const box = $("conferencia");
        if (!S.conferido || !S.sorteio.length) {
            relatorio = "";
            box.innerHTML = `<p class="vazio">Gere ou cole cartões na aba <strong>Cartões</strong> e toque em <strong>🎯 Conferir</strong> para digitar as dezenas sorteadas.</p>`;
            return;
        }
        const { cartoes } = lerCartoes();
        const s1 = new Set(S.sorteio), s2 = S.sorteio2.length ? new Set(S.sorteio2) : null;
        const res = conferirCartoes(cartoes, s1, s2);
        const fx = faixas();
        const nomeFaixa = (i) => (fx.find(([n]) => n === i) || [])[1];
        const txt = [];
        const html = [];

        const secao = (titulo, sorteio, campo) => {
            const hist = new Map();
            res.forEach((r) => hist.set(r[campo], (hist.get(r[campo]) || 0) + 1));
            txt.push(`====${titulo}===========================================`);
            txt.push(`Números Sorteados: ${sorteio.join(";")};`);
            txt.push(`Total de Cartões Analisados: ${cartoes.length}`);
            [...hist.keys()].sort((x, y) => y - x).forEach((i) => {
                if (i === 0 && !nomeFaixa(0)) return;
                const n = hist.get(i);
                txt.push(`Encontrado ${n} ${n === 1 ? "cartão" : "cartões"} com "${i}" dezena(s)${nomeFaixa(i) ? ` — ${nomeFaixa(i)}` : ""}`);
            });
            const premiados = res.map((r, idx) => ({ ...r, idx })).filter((r) => nomeFaixa(r[campo]) !== undefined)
                .sort((x, y) => y[campo] - x[campo] || x.idx - y.idx);
            if (premiados.length) {
                txt.push("Cartões premiados:");
                premiados.slice(0, 2000).forEach((r) => {
                    const c = cartoes[r.idx];
                    txt.push(`${c.num || r.idx + 1}) ${c.dz.join(";")}; → ${r[campo]} acertos (${nomeFaixa(r[campo])})`);
                });
            }
            txt.push("");

            const bolas = sorteio.map((t) => `<span class="bola">${t}</span>`).join("");
            const linhasFaixa = fx.map(([i, nome]) => {
                const n = hist.get(i) || 0;
                return `<tr class="${n ? "tem" : ""}"><td>${escapeHtml(nome)}</td><td>${i}</td><td><strong>${P.fmtInt(n)}</strong></td></tr>`;
            }).join("");
            const outros = [...hist.keys()].filter((i) => nomeFaixa(i) === undefined).sort((x, y) => y - x)
                .map((i) => `<span>${i} acerto(s): <strong>${P.fmtInt(hist.get(i))}</strong></span>`).join("");
            const lista = premiados.slice(0, 300).map((r) => {
                const c = cartoes[r.idx];
                return `<li><span class="n">${escapeHtml(c.num || r.idx + 1)})</span> ${c.dz.map((t) => (sorteio.includes(t) ? `<b>${t}</b>` : `<span>${t}</span>`)).join("")} <em>${r[campo]} · ${escapeHtml(nomeFaixa(r[campo]))}</em></li>`;
            }).join("");
            html.push(`
                <div class="conf-secao">
                    <h3>${escapeHtml(titulo)}</h3>
                    <div class="bolas">${bolas}</div>
                    <p>Total de cartões analisados: <strong>${P.fmtInt(cartoes.length)}</strong></p>
                    <table class="tabela"><thead><tr><th>Faixa</th><th>Acertos</th><th>Cartões</th></tr></thead><tbody>${linhasFaixa}</tbody></table>
                    ${outros ? `<p class="outros">${outros}</p>` : ""}
                    ${premiados.length
                        ? `<h4>🏆 Cartões premiados (${P.fmtInt(premiados.length)})</h4><ul class="premiados">${lista}</ul>${premiados.length > 300 ? `<p class="dica">Mostrando 300; o relatório completo sai em Copiar / Salvar .txt.</p>` : ""}`
                        : `<p class="dica">Nenhum cartão premiado desta vez.</p>`}
                </div>`);
        };

        if (!cartoes.length) {
            relatorio = "";
            box.innerHTML = `<p class="vazio">Não há cartões no editor para conferir.</p>`;
            return;
        }
        secao(s2 ? "Sorteio 1" : "Sorteio", S.sorteio, "a1");
        if (s2) secao("Sorteio 2", S.sorteio2, "a2");
        relatorio = txt.join("\n");
        box.innerHTML = html.join("") + `<details class="rel"><summary>Relatório em texto</summary><pre>${escapeHtml(relatorio)}</pre></details>`;
    };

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
                <li><b>Fatorial:</b> n! = n·(n − 1)·(n − 2)·…·3·2·1 &nbsp;→&nbsp; ${b}! = ${fatorialTexto(b)} = ${P.fmtInt(P.binom(b, 0) * fatorialBig(b))}</li>
                <li><b>Combinação × arranjo:</b> na loteria a ordem não importa. Arranjos A(${a}, ${b}) = ${a}!/(${a - b})! = ${P.fmtShort(arranjo(a, b))}; dividindo pelas ${P.fmtInt(fatorialBig(b))} ordens possíveis (${b}!) chega-se a C(${a}, ${b}) = ${P.fmtShort(P.binom(a, b))}.</li>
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
    const fatorialBig = (n) => { let r = 1n; for (let i = 2; i <= n; i++) r *= BigInt(i); return r; };
    const arranjo = (n, p) => { let r = 1n; for (let i = 0; i < p; i++) r *= BigInt(n - i); return r; };

    // ---------- Frequência das dezenas nos cartões ----------
    const contarFrequencia = (cartoes) => {
        const freq = new Map(universo().map((t) => [t, 0]));
        cartoes.forEach((c) => c.dz.forEach((t) => freq.set(t, (freq.get(t) || 0) + 1)));
        return freq;
    };
    const renderFrequencia = () => {
        const { cartoes } = lerCartoes();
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

    // ---------- Abas ----------
    const mostrarAba = (aba) => {
        S.aba = aba;
        document.querySelectorAll(".aba").forEach((b) => {
            const on = b.dataset.aba === aba;
            b.classList.toggle("on", on);
            b.setAttribute("aria-selected", String(on));
        });
        document.querySelectorAll(".painel").forEach((p) => (p.hidden = p.dataset.painel !== aba));
        // Ferramentas do editor valem para Cartões e Conferência (como no Delphi).
        $("toolbar").classList.toggle("so-conferir", aba === "probabilidades" || aba === "frequencia");
        $("toolbar").hidden = aba === "resultados";
        if (aba !== "cartoes") findbar.hidden = true;
        if (aba === "conferencia") renderConferencia();
        if (aba === "probabilidades") renderProbabilidades();
        if (aba === "frequencia") renderFrequencia();
        if (aba === "resultados") RESULTADOS?.render();
        save();
    };
    document.querySelectorAll(".aba").forEach((b) => b.addEventListener("click", () => mostrarAba(b.dataset.aba)));

    // ---------- Dicas na barra de status (o ShowHint do Delphi) ----------
    const hintPadrao = () => status("Pronto.");
    document.addEventListener("mouseover", (e) => {
        const el = e.target.closest("[title]");
        if (el && !el.classList.contains("dz")) status(el.title);
    });
    document.addEventListener("focusin", (e) => { if (e.target.title) status(e.target.title); });
    ui.volante.addEventListener("mouseleave", hintPadrao);

    // ---------- Atalhos ----------
    document.addEventListener("keydown", (e) => {
        if (dlg.open) return;
        if ((e.ctrlKey || e.metaKey) && e.key === "Enter") { e.preventDefault(); gerar(); }
        else if ((e.ctrlKey || e.metaKey) && (e.key === "f" || e.key === "h")) { e.preventDefault(); abrirLocalizar(); if (e.key === "h") $("find-repl").focus(); }
        else if (e.key === "Escape" && !findbar.hidden) findbar.hidden = true;
    });

    // ---------- Salva na hora ao sair ou trocar de jogo (nada se perde) ----------
    const salvarJa = () => {
        clearTimeout(editorTimer);
        S.editor = ui.editor.value;
        gravar();
    };
    window.addEventListener("pagehide", salvarJa);
    document.addEventListener("visibilitychange", () => { if (document.hidden) salvarJa(); });

    // ---------- Modo Simples / Completo (vale para todos os jogos) ----------
    const UI_KEY = "ssena-ui";
    let simples = (localStorage.getItem(UI_KEY) || "simples") !== "completo";
    const aplicarUI = () => {
        document.documentElement.classList.toggle("ui-simples", simples);
        document.querySelectorAll("[data-ui]").forEach((b) => {
            const on = (b.dataset.ui === "simples") === simples;
            b.classList.toggle("on", on);
            b.setAttribute("aria-checked", String(on));
        });
        if (simples && (S.aba === "probabilidades" || S.aba === "frequencia")) mostrarAba("cartoes");
        else if (S.aba === "resultados") RESULTADOS?.render();
    };
    const definirUI = (modo) => {
        simples = modo !== "completo";
        try { localStorage.setItem(UI_KEY, simples ? "simples" : "completo"); } catch { /* indisponível */ }
        aplicarUI();
        toast(simples ? "Modo Simples: só o essencial" : "Modo Completo: todas as ferramentas e cálculos");
    };
    document.querySelectorAll("[data-ui]").forEach((b) => b.addEventListener("click", () => definirUI(b.dataset.ui)));
    window.addEventListener("storage", (e) => { if (e.key === UI_KEY) { simples = e.newValue !== "completo"; aplicarUI(); } });

    // ---------- Aba Resultados (histórico de concursos, em resultados.js) ----------
    const RESULTADOS = window.SSENA_RESULTADOS?.({
        S, JOGO, R, P, $, fmt, universo, cmpTok, escapeHtml, ask, alerta, toast, status, save,
        marcarNoVolante, lerCartoes, baixar, copiar, mostrarAba, aplicarConferencia, faixas, dataHora,
        gerar, aleatorio, amostraPonderada, definirUI, simples: () => simples,
    }) || null;
    if (!RESULTADOS) {
        document.querySelector('.aba[data-aba="resultados"]')?.remove();
        $("sorte-origem").querySelectorAll(".so-hist").forEach((o) => o.remove());
        if (S.sorteOrigem === "quentes" || S.sorteOrigem === "frias") S.sorteOrigem = "volante";
    }
    if (S.aba === "resultados" && !RESULTADOS) S.aba = "cartoes";

    // ---------- 🍀 Mesclar: aleatórias + mais sorteadas do histórico (Mega-Sena, Quina, Lotofácil) ----------
    // Sorteia k dezenas, pega as k que mais saíram no período da aba Resultados e o usuário escolhe k entre as duas listas.
    const mixDlg = $("mix"), mixCorpo = $("mix-corpo");
    let mix = S.mix || null;   // { k, aleat, quentes, desc, esc }
    if (!(RESULTADOS && JOGO.historico?.arquivo)) $("btn-mix").remove();
    const novaMescla = async () => {
        const k = S.k;
        const h = await RESULTADOS.maisSorteadas(k);
        if (!h) { alerta("Não há resultados carregados para este jogo. Abra a aba 📈 Resultados e toque em ⟳ Atualizar."); return false; }
        const aleat = amostra(universo(), k).sort(cmpTok);
        // As que estão nas duas listas já vêm escolhidas.
        mix = { k, aleat, quentes: h.lista, desc: h.descricao, esc: aleat.filter((t) => h.lista.includes(t)) };
        S.mix = mix;
        save();
        return true;
    };
    const renderMix = () => {
        const { k, aleat, quentes, esc } = mix;
        const uniao = [...new Set([...aleat, ...quentes])].sort(cmpTok);
        const ambos = new Set(aleat.filter((t) => quentes.includes(t)));
        const escSet = new Set(esc);
        const pronto = esc.length === k;
        const jogo = [...esc].sort(cmpTok);
        const lista = (l) => l.map((t) => `<span class="bola${ambos.has(t) ? " ambos" : ""}">${t}</span>`).join("");
        mixCorpo.innerHTML = `
            <p class="dica">${k} dezenas sorteadas agora (🎲) + as ${k} que mais saíram (🔥 ${escapeHtml(mix.desc)}). Escolha ${k} para o seu jogo.</p>
            <div class="mix-linha"><small>🎲 Aleatórias</small><div class="bolas">${lista(aleat)}</div></div>
            <div class="mix-linha"><small>🔥 Mais sorteadas</small><div class="bolas">${lista(quentes)}</div></div>
            <div class="mix-linha mix-esc">
                <small>Toque para escolher ${k} entre estas ${uniao.length} dezenas${ambos.size ? ` · ★ = nas duas listas (${ambos.size}, já escolhidas)` : ""}</small>
                <div class="bolas">${uniao.map((t) => `<button type="button" class="bola mix-dz${escSet.has(t) ? " cheia" : ""}${ambos.has(t) ? " ambos" : ""}" data-t="${t}" aria-pressed="${escSet.has(t)}">${t}</button>`).join("")}</div>
            </div>
            <p class="mix-cont${pronto ? " ok" : ""}">${pronto ? `✔ Seu jogo: <strong>${jogo.join(" ")}</strong>` : `<strong>${esc.length}</strong> de ${k} escolhidas`}</p>
            <div class="mix-acoes">
                <button type="button" class="btn marcar-btn" data-mix="marcar"${pronto ? "" : " disabled"}>✔ Marcar no volante</button>
                <button type="button" class="btn" data-mix="gerar"${pronto ? "" : " disabled"} title="Marca no volante e já coloca o cartão na aba Cartões">✨ Gerar o cartão</button>
                <button type="button" class="btn mini" data-mix="completar"${pronto ? " disabled" : ""}>🎲 Completar ao acaso</button>
                <button type="button" class="btn mini" data-mix="limpar"${esc.length ? "" : " disabled"}>Limpar escolha</button>
                <button type="button" class="btn mini" data-mix="novo">🎲 Novas aleatórias</button>
                <button type="button" class="btn mini" data-mix="copiar"${pronto ? "" : " disabled"}>📋 Copiar</button>
            </div>
            <p class="dica">Qualquer escolha tem a mesma chance de ganhar: 1 em ${P.fmtInt(P.binom(total(), S.b))} por cartão de ${S.b} dezenas.
                Cada combinação de ${k} dezenas é igualmente provável — o histórico só ajuda a escolher.</p>`;
    };
    $("btn-mix")?.addEventListener("click", async () => {
        if ((!mix || mix.k !== S.k) && !(await novaMescla())) return;
        renderMix();
        mixDlg.showModal();
    });
    $("mix-x").addEventListener("click", () => mixDlg.close());
    mixCorpo.addEventListener("click", async (e) => {
        const dz = e.target.closest(".mix-dz");
        if (dz) {
            const t = dz.dataset.t;
            if (mix.esc.includes(t)) mix.esc = mix.esc.filter((x) => x !== t);
            else if (mix.esc.length < mix.k) mix.esc.push(t);
            else { toast(`Já há ${mix.k} escolhidas: toque numa delas para trocar.`); return; }
            save();
            renderMix();
            return;
        }
        const acao = e.target.closest("[data-mix]")?.dataset.mix;
        const jogo = () => [...mix.esc].sort(cmpTok);
        if (acao === "completar") {
            const resto = [...new Set([...mix.aleat, ...mix.quentes])].filter((t) => !mix.esc.includes(t));
            mix.esc.push(...amostra(resto, mix.k - mix.esc.length));
        } else if (acao === "limpar") mix.esc = [];
        else if (acao === "novo") { if (!(await novaMescla())) return; }
        else if (acao === "copiar") {
            const ok = await copiar(`SSena — ${JOGO.title} — jogo mesclado: ${jogo().join(";")}`);
            toast(ok ? "Jogo copiado" : "Não foi possível copiar");
            return;
        } else if (acao === "marcar" || acao === "gerar") {
            mixDlg.close();
            marcarNoVolante(jogo(), "Jogo mesclado marcado no volante");
            if (acao === "gerar") await gerar({ rapido: true, qc: 1, origem: "marcadas" });
            return;
        } else return;
        save();
        renderMix();
    });

    // ---------- Início ----------
    normalizar();
    ui.editor.value = S.editor || "";
    if (S.conferido) {
        sorteioDestaque = new Set([...S.sorteio, ...S.sorteio2]);
        $("lg-sorteada").hidden = !sorteioDestaque.size;
    }
    syncForm();
    renderVolante();
    atualizarContagem();
    mostrarAba(S.aba || "cartoes");
    aplicarUI();
    if (S.ultimos?.length) mostrarSorteados(S.ultimos, S.ultimosRapido, S.ultimosTotal || S.ultimos.length, false);
})();

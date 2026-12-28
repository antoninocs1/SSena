// SSena — gerador de cartões (versão web do SSena em Delphi).
// Abre como Gerador/index.html?jogo=<id> (ids em hub/jogos.js).
//
// Este arquivo é o núcleo: estado salvo, configuração, resumo, abas e início. O resto fica em módulos,
// que recebem o contexto G (montado em "Módulos", no fim): calculo.js (funções puras), armazem.js,
// volante.js, geracao.js, editor.js, conferencia.js, probabilidades.js, resultados.js e mesclar.js.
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
    const CALC = window.SSENA_CALCULO;
    const { LETRAS, fmt, isLetra, cmpTok } = CALC;
    const ARMAZEM = window.SSENA_ARMAZEM;
    const MAX_CARTOES = 100000;
    const MAX_ENUMERAR = 200000;
    const VERSAO = new URLSearchParams(location.search).get("v") || "1.000";
    const KEY = `ssena-jogo-${JOGO.id}`;
    const LIMITE_LOCAL = 300000;   // editor maior que isto (caracteres) vai para o IndexedDB (armazem.js)

    const { escapeHtml } = window.SSENA_UTIL;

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
    let pronto = false;            // só grava depois de carregar tudo (iniciar)
    let falhaLeitura = false;      // o editor grande não pôde ser lido: não apagar o que está guardado
    let editorGuardado = null;     // último texto enviado ao IndexedDB
    let avisouCheio = false;
    const avisarCheio = () => {
        if (avisouCheio) return;
        avisouCheio = true;
        alerta("O navegador não conseguiu guardar os cartões (armazenamento cheio ou bloqueado).\nEles continuam na tela, mas se perdem ao fechar: use 💾 Salvar .txt (modo Completo) ou 📋 Copiar.");
    };
    /**
     * Guarda o estado no localStorage. Editor muito grande vai para o IndexedDB: o localStorage tem cerca de 5 MB,
     * divididos com os outros apps do mesmo endereço.
     */
    const gravar = () => {
        clearTimeout(saveTimer);
        if (!pronto) return;
        const local = (dados) => { try { localStorage.setItem(KEY, JSON.stringify(dados)); return true; } catch { return false; } };
        const eraGrande = S.editorGrande;
        if (S.editor.length <= LIMITE_LOCAL) {
            S.editorGrande = falhaLeitura && !S.editor;
            if (local(S)) {
                if (eraGrande && !S.editorGrande) { editorGuardado = null; ARMAZEM.apagar(KEY).catch(() => {}); }
                return;
            }
        }
        S.editorGrande = true;
        if (S.editor !== editorGuardado) {
            const texto = S.editor;
            editorGuardado = texto;
            ARMAZEM.gravar(KEY, texto).then(() => { avisouCheio = false; }, () => {
                if (editorGuardado === texto) editorGuardado = null;
                avisarCheio();
            });
        }
        if (!local({ ...S, editor: "" })) avisarCheio();
    };
    const save = () => {
        clearTimeout(saveTimer);
        saveTimer = setTimeout(gravar, 300);
    };

    /** Todas as dezenas do volante atual. */
    const universo = () => {
        const list = [];
        for (let n = S.de; n <= S.ate; n++) list.push(fmt(n));
        if (LIVRE && S.letras) list.push(...LETRAS);
        return list;
    };
    const total = () => universo().length; // a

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
    const ask = ({ title = "SSena", message = "", html = false, input1, input2, ok = "OK", cancel = "Cancelar", valorCancelar = null }) => new Promise((resolve) => {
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
            : dlg.returnValue === "cancelar" ? valorCancelar : null);
        dlg.returnValue = "";
        dlg.addEventListener("close", onClose);
        $("dlg-cancel").onclick = () => dlg.close("cancelar");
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

        G.ajustarOrigem(todas.length);
        $("lg-fixa").hidden = !f && !G.modoFixar();
        $("k-max").textContent = LIVRE ? `máx. ${limites().kMax}` : R.apostaMin === R.apostaMax ? "(fixo)" : `${R.apostaMin} a ${R.apostaMax}`;
        if (S.aba === "probabilidades") G.renderProbabilidades();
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
        G.syncSorte();
    };

    const mudouConfig = (rerenderVolante = false) => {
        normalizar();
        syncForm();
        if (rerenderVolante) G.renderVolante(); else renderResumo();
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

    const dataHora = () => new Date().toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" });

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
        if (n === 4) G.conferir();
    }));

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
        if (aba !== "cartoes") $("findbar").hidden = true;
        if (aba === "conferencia") G.renderConferencia();
        if (aba === "probabilidades") G.renderProbabilidades();
        if (aba === "frequencia") G.renderFrequencia();
        if (aba === "resultados") G.RESULTADOS?.render();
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
        const findbar = $("findbar");
        if (!pronto || dlg.open) return;
        if ((e.ctrlKey || e.metaKey) && e.key === "Enter") { e.preventDefault(); G.gerar(); }
        else if ((e.ctrlKey || e.metaKey) && (e.key === "f" || e.key === "h")) { e.preventDefault(); G.abrirLocalizar(); if (e.key === "h") $("find-repl").focus(); }
        else if (e.key === "Escape" && !findbar.hidden) findbar.hidden = true;
    });

    // ---------- Salva na hora ao sair ou trocar de jogo (nada se perde) ----------
    const salvarJa = () => {
        if (!pronto) return;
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
        else if (S.aba === "resultados") G.RESULTADOS?.render();
    };
    const definirUI = (modo) => {
        simples = modo !== "completo";
        try { localStorage.setItem(UI_KEY, simples ? "simples" : "completo"); } catch { /* indisponível */ }
        aplicarUI();
        toast(simples ? "Modo Simples: só o essencial" : "Modo Completo: todas as ferramentas e cálculos");
    };
    document.querySelectorAll("[data-ui]").forEach((b) => b.addEventListener("click", () => definirUI(b.dataset.ui)));
    window.addEventListener("storage", (e) => { if (e.key === UI_KEY) { simples = e.newValue !== "completo"; aplicarUI(); } });

    // ---------- Módulos ----------
    const G = {
        ...CALC, S, JOGO, R, LIVRE, P, MAX_CARTOES, MAX_ENUMERAR, $, ui, escapeHtml,
        universo, total, limites, clamp, normalizar, faixas, dataHora,
        ask, alerta, toast, status, save, renderResumo, renderPassos, mudouConfig, mostrarAba,
        definirUI, simples: () => simples, RESULTADOS: null,
    };
    const M = window.SSENA_GERADOR;
    ["volante", "geracao", "editor", "conferencia", "probabilidades"].forEach((nome) => Object.assign(G, M[nome](G)));
    // Aba Resultados: não existe na Dupla-Sena nem no Personalizado (RESULTADOS fica null).
    G.RESULTADOS = window.SSENA_RESULTADOS?.(G) || null;
    if (!G.RESULTADOS) {
        document.querySelector('.aba[data-aba="resultados"]')?.remove();
        $("sorte-origem").querySelectorAll(".so-hist").forEach((o) => o.remove());
        if (S.sorteOrigem === "quentes" || S.sorteOrigem === "frias") S.sorteOrigem = "volante";
    }
    if (S.aba === "resultados" && !G.RESULTADOS) S.aba = "cartoes";

    M.mesclar(G);

    // ---------- Início ----------
    const iniciar = async () => {
        if (S.editorGrande) {
            // Muitos cartões: o texto está no IndexedDB. A tela só libera depois de carregar.
            ui.app.inert = true;
            status("Carregando os cartões…");
            try {
                const texto = await ARMAZEM.ler(KEY);
                if (typeof texto !== "string") throw new Error("vazio");
                S.editor = editorGuardado = texto;
            } catch {
                falhaLeitura = true;
                alerta("Não foi possível carregar os cartões guardados deste jogo. Recarregue a página para tentar de novo.");
            }
            ui.app.inert = false;
        }
        pronto = true;
        normalizar();
        ui.editor.value = S.editor || "";
        if (S.conferido) G.destacarSorteio([...S.sorteio, ...S.sorteio2]);
        syncForm();
        G.renderVolante();
        G.atualizarContagem();
        mostrarAba(S.aba || "cartoes");
        aplicarUI();
        if (S.ultimos?.length) G.mostrarSorteados(S.ultimos, S.ultimosRapido, S.ultimosTotal || S.ultimos.length, false);
        status("Pronto.");
    };
    iniciar();
})();

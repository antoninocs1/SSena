// SSena — gerador: geração de cartões, filtros e o painel "🎲 Números aleatórios".
// Recebe o contexto G montado em gerador.js e devolve as funções que os outros módulos usam.
(window.SSENA_GERADOR ||= {}).geracao = (G) => {
    "use strict";
    const { S, JOGO, P, MAX_CARTOES, MAX_ENUMERAR, ui, $, universo, total, limites, normalizar, mudouConfig, dataHora,
        cmpTok, cmpCartao, amostra, amostraPonderada, passa, combinacoes, save, status, toast, ask, alerta, mostrarAba } = G;

    // ---------- Geração de cartões ----------
    const lerFiltros = () => {
        const f = S.filtros;
        const num = (v) => (v === "" ? null : Number(v));
        return { parmin: num(f.parmin), parmax: num(f.parmax), somamin: num(f.somamin), somamax: num(f.somamax), seqmax: num(f.seqmax) };
    };
    const temFiltro = (F) => Object.values(F).some((v) => v !== null);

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
        let modo = G.simples() ? "aleatorio" : S.modo, qcPedido = S.qc;
        const doVolante = () => universo().filter((t) => !fixas.includes(t));
        let pesos = null;
        if (opts.rapido) {
            modo = "aleatorio";
            qcPedido = opts.qc;
            if (opts.origem === "volante") pool = doVolante();
            if (opts.origem === "quentes" || opts.origem === "frias") {
                // 🎲 + histórico: sorteio no volante inteiro, com mais chance para as dezenas quentes (ou frias).
                pesos = await G.RESULTADOS?.pesos(opts.origem);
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
        const filtrar = !G.simples() && temFiltro(F);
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
        G.atualizarContagem();
        mostrarAba("cartoes");
        ui.editor.scrollTop = ui.editor.scrollHeight;
        const ms = Math.round(performance.now() - t0);
        const nCart = cartoes.length === 1 ? "1 cartão gerado" : `${P.fmtInt(cartoes.length)} cartões gerados`;
        status(`${nCart} em ${ms} ms` + (pesos ? ` · ponderado pelo histórico (${opts.origem === "frias" ? "frias" : "quentes"}: ${G.RESULTADOS.descricao()})` : "") +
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
        $("sorte-copiar").addEventListener("click", async () => toast((await G.copiar(texto)) ? "Copiado!" : "Não foi possível copiar."));
        $("sorte-compartilhar").addEventListener("click", async () => {
            const t = `SSena — ${JOGO.title}\n${texto}`;
            if (navigator.share) { try { await navigator.share({ title: `SSena — ${JOGO.title}`, text: t }); } catch { /* cancelado */ } }
            else window.open(`https://wa.me/?text=${encodeURIComponent(t.slice(0, 6000))}`, "_blank", "noopener");
        });
        $("sorte-denovo")?.addEventListener("click", () => $("btn-sorte").click());
        $("sorte-marcar").addEventListener("click", () => G.marcarNoVolante(cartoes.flat(),
            cartoes.length === 1 ? "Dezenas do cartão marcadas no volante" : `Dezenas dos ${P.fmtInt(cartoes.length)} cartões marcadas no volante`));
        sorte.res.querySelectorAll("[data-marcar]").forEach((btn) => btn.addEventListener("click", () =>
            G.marcarNoVolante(cartoes[Number(btn.dataset.marcar)], `Cartão ${Number(btn.dataset.marcar) + 1} marcado no volante`)));
        if (rolar) $("sorte-card").scrollIntoView({ behavior: "smooth", block: "nearest" });
    };

    return { gerar, syncSorte, ajustarOrigem, mostrarSorteados };
};

// SSena — gerador: o volante (matriz de dezenas), os botões de marcar e a progressão PA/PG.
// Recebe o contexto G montado em gerador.js e devolve as funções que os outros módulos usam.
(window.SSENA_GERADOR ||= {}).volante = (G) => {
    "use strict";
    const { S, R, LIVRE, LETRAS, ui, $, universo, cmpTok, isLetra, fmt, clamp, lerDezenas, amostra,
        renderResumo, save, status, toast, ask, alerta } = G;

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
        tratadoNoPointer = false;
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
        // Mouse/caneta já tratados no pointerdown; aqui ficam toque e teclado (no teclado, detail = 0).
        // Com a captura do ponteiro o clique do mouse chega no volante, e não na dezena: por isso o teste vem antes.
        const doPonteiro = tratadoNoPointer && e.detail !== 0;
        tratadoNoPointer = false;
        if (doPonteiro) return;
        const el = e.target.closest(".dz");
        if (!el) return;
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
        const { cartoes } = G.lerCartoes();
        if (!cartoes.length) return alerta("Ainda não há cartões no editor para contar as dezenas.");
        const freq = G.contarFrequencia(cartoes);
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
        destacarSorteio([]);
        renderVolante();
    });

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

    /** Dezenas sorteadas em destaque no volante (vazio = sem destaque). Quem chama redesenha o volante. */
    const destacarSorteio = (dezenas) => {
        sorteioDestaque = new Set(dezenas);
        $("lg-sorteada").hidden = !sorteioDestaque.size;
    };

    return { renderVolante, marcarNoVolante, destacarSorteio, modoFixar: () => modoToque === "fixar" };
};

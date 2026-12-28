// SSena — gerador: aba Cartões (editor de texto): ler, copiar, salvar, abrir, exportar, localizar e substituir.
// Recebe o contexto G montado em gerador.js e devolve as funções que os outros módulos usam.
(window.SSENA_GERADOR ||= {}).editor = (G) => {
    "use strict";
    const { S, JOGO, P, ui, $, isLetra, lerCartoesTexto, conferirCartoes, dataHora,
        save, toast, ask, mostrarAba, renderPassos } = G;

    // ---------- Editor (aba Cartões) ----------
    const lerCartoes = () => ({ cartoes: lerCartoesTexto(ui.editor.value) });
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

    const textoAtivo = () => (S.aba === "conferencia" ? G.relatorio() : ui.editor.value);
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
        if (S.aba === "conferencia") { S.conferido = false; G.renderConferencia(); save(); return; }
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
        // true = substituir, "acrescentar" = juntar no fim, null = fechou o diálogo (✕ ou Esc): não abre.
        const escolha = !ui.editor.value.trim() || await ask({ title: `Abrir ${file.name}`, message: "Substituir os cartões do editor ou acrescentar no fim?", ok: "Substituir", cancel: "Acrescentar", valorCancelar: "acrescentar" });
        if (!escolha) return;
        ui.editor.value = escolha === true ? txt : `${ui.editor.value.replace(/\s+$/, "")}\n${txt}`;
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

    return { lerCartoes, atualizarContagem, baixar, copiar, abrirLocalizar };
};

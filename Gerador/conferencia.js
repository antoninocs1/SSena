// SSena — gerador: conferência dos cartões com as dezenas sorteadas e o relatório.
// Recebe o contexto G montado em gerador.js e devolve as funções que os outros módulos usam.
(window.SSENA_GERADOR ||= {}).conferencia = (G) => {
    "use strict";
    const { S, R, P, $, universo, lerDezenas, conferirCartoes, faixas, escapeHtml, save, ask, alerta, mostrarAba } = G;

    // ---------- Conferência ----------
    let relatorio = "";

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
        G.destacarSorteio([...s1, ...s2]);
        G.renderVolante();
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
        const { cartoes } = G.lerCartoes();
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

    return { conferir, aplicarConferencia, renderConferencia, relatorio: () => relatorio };
};

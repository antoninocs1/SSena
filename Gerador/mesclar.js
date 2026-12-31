// SSena — gerador: 🍀 Mesclar: aleatórias + mais sorteadas do histórico (Mega-Sena, Quina, Lotofácil).
// Recebe o contexto G montado em gerador.js.
(window.SSENA_GERADOR ||= {}).mesclar = (G) => {
    "use strict";
    const { S, JOGO, P, $, universo, total, cmpTok, amostra, escapeHtml, save, toast, alerta,
        RESULTADOS, marcarNoVolante, gerar, copiar } = G;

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
            <div class="mix-linha"><div class="mix-rot"><small>🎲 Aleatórias</small><button type="button" class="btn mini" data-mix="novo" title="Sorteia outras ${k} dezenas aleatórias (recomeça a escolha)">🔄 Outras</button></div><div class="bolas">${lista(aleat)}</div></div>
            <div class="mix-linha"><small>🔥 Mais sorteadas</small><div class="bolas">${lista(quentes)}</div></div>
            <div class="mix-linha mix-esc">
                <div class="mix-topo">
                    <small>Toque para escolher ${k} entre estas ${uniao.length} dezenas${ambos.size ? ` · ★ = nas duas listas (${ambos.size}${[...ambos].every((t) => escSet.has(t)) ? ", já escolhidas" : ""})` : ""}</small>
                    <button type="button" class="btn mini sorte-btn" data-mix="sortear" title="Sorteia ${k} entre estas ${uniao.length} dezenas (troca a escolha atual)"><span class="sorte-ico" aria-hidden="true">🍀</span> Escolher ${k} na sorte</button>
                </div>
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
        } else if (acao === "sortear") mix.esc = amostra([...new Set([...mix.aleat, ...mix.quentes])], mix.k);
        else if (acao === "limpar") mix.esc = [];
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
};

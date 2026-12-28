(() => {
    const games = window.SSENA_JOGOS || [];
    const icons = window.SSENA_ICONS || {};
    const P = window.SSENA_PROB;

    const $ = (id) => document.getElementById(id);
    const root = document.documentElement;
    const app = document.querySelector(".app");
    const backdrop = $("backdrop");
    const gameList = $("game-list");
    const cards = $("cards");
    const player = $("player");
    // Uma janela (iframe) para cada jogo aberto: ao trocar de jogo a anterior só fica escondida,
    // então nada da tela se perde (números gerados, aba, rolagem, conferência…).
    const frames = new Map();
    let frame = null;
    const loading = $("loading");
    const info = $("info");
    const gameWindow = $("game-window");
    const title = $("topbar-title");
    const actions = $("topbar-actions");
    const divider = $("topbar-divider");
    const menuToggle = $("menu-toggle");
    const themeMeta = document.querySelector('meta[name="theme-color"]');

    const PAGES = {
        home: { el: $("home"), title: "Início" },
        sobre: { el: $("page-sobre"), title: "Sobre" },
        apoie: { el: $("page-apoie"), title: "Nos apoie" },
        calculadora: { el: $("page-calculadora"), title: "Calculadora" },
        tutorial: { el: $("page-tutorial"), title: "Tutorial de Matemática" },
    };

    // Versão do app (mostrada no rodapé do menu). Para publicar uma nova versão rode
    // "npm run versao": ele atualiza este número, o cache do sw.js e os ?v= dos arquivos.
    const APP_VERSION = "1.006";
    // Abre os jogos com ?v= para o navegador não usar arquivos de uma versão antiga.
    const withVersion = (path) => `${path}${path.includes("?") ? "&" : "?"}v=${APP_VERSION}`;
    $("app-version").innerHTML = `<span class="app-version-label">Versão </span>${APP_VERSION}`;

    const COLLAPSED_KEY = "ssena-sidebar-collapsed";
    const THEME_KEY = "ssena-theme";
    const GLOW_KEY = "ssena-glow";
    const PIX_KEY = "71988177989";
    const mobileQuery = window.matchMedia("(max-width: 860px)");

    let currentGame = null;
    const gamePath = (game) => `Gerador/index.html?jogo=${encodeURIComponent(game.id)}`;

    const storage = {
        get(key) {
            try { return localStorage.getItem(key); } catch { return null; }
        },
        set(key, value) {
            try { localStorage.setItem(key, value); } catch { /* indisponível */ }
        },
    };

    const escapeHtml = (text) =>
        String(text).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

    // ---------- Ícones ----------

    const renderIcons = (scope = document) => {
        scope.querySelectorAll("[data-icon]").forEach((el) => {
            const icon = icons[el.dataset.icon];
            if (icon && !el.firstElementChild) el.innerHTML = icon;
        });
        scope.querySelectorAll("[data-logo]").forEach((el) => {
            if (!el.firstElementChild) el.innerHTML = window.SSENA_LOGO || "";
        });
    };

    // ---------- Construção do menu e dos cartões ----------

    // Ícone SVG do jogo (cai para o texto do campo "icon" se não existir um SVG com esse nome).
    const gameIcon = (game) => icons[game.icon] || escapeHtml(game.icon);

    // Menu lateral: "Nome (complemento)" vira o nome com o complemento embaixo, em letra menor
    // (o menu não quebra linha e o nome comprido ficava cortado).
    const menuTitle = (title) => {
        const m = /^(.+?)\s*\((.+)\)$/.exec(title);
        return m ? `${escapeHtml(m[1])}<small>${escapeHtml(m[2])}</small>` : escapeHtml(title);
    };

    /** Jogos separados em grupos (window.SSENA_GRUPOS); os que não estão em nenhum vão para "Outros". */
    const gameGroups = () => {
        const byId = new Map(games.map((g) => [g.id, g]));
        const used = new Set();
        const groups = (window.SSENA_GRUPOS || []).map((grp) => ({
            ...grp,
            list: grp.jogos.map((id) => byId.get(id)).filter((g) => g && !used.has(g.id) && used.add(g.id)),
        })).filter((grp) => grp.list.length);
        const rest = games.filter((g) => !used.has(g.id));
        if (rest.length) groups.push({ id: "outros", title: "Outros", list: rest });
        return groups;
    };

    const renderMenu = () => {
        const groups = gameGroups();
        gameList.innerHTML = groups.map((grp) => `
            <p class="game-group" role="presentation"><span>${escapeHtml(grp.title)}</span></p>
            ${grp.list.map((game) => `
            <a class="game-link" href="#${game.id}" data-id="${game.id}" style="--accent:${game.color}" title="${escapeHtml(game.title)}">
                <span class="game-link-icon game-icon" aria-hidden="true">${gameIcon(game)}</span>
                <span class="game-link-title">${menuTitle(game.title)}</span>
            </a>`).join("")}
        `).join("");

        cards.innerHTML = groups.map((grp) => `
            <h3 class="cards-group">${escapeHtml(grp.title)} <small>${grp.list.length}</small></h3>
            ${grp.list.map((game) => `
            <a class="card" href="#${game.id}" style="--accent:${game.color}">
                <span class="card-icon game-icon" aria-hidden="true">${gameIcon(game)}</span>
                <span class="card-title">${escapeHtml(game.title)}</span>
                <span class="card-desc">${escapeHtml(game.description)}</span>
                <span class="card-play">Abrir ▶</span>
            </a>`).join("")}
        `).join("");

        $("stat-games").textContent = String(games.length);
    };

    const pad = (n) => String(n).padStart(2, "0");

    const renderInfo = (game) => {
        const r = game.regras;
        const a = r.ate - r.de + 1;
        const total = P.binom(a, r.sorteadas);
        const regras = r.livre
            ? `<div><dt>Faixa</dt><dd>Você escolhe (00 a 100 e letras A–J)</dd></div>
               <div><dt>Sorteadas</dt><dd>Você escolhe</dd></div>`
            : `<div><dt>Dezenas</dt><dd>${pad(r.de)} a ${pad(r.ate)} (a = ${a})</dd></div>
               <div><dt>Sorteadas</dt><dd>${r.sorteadas}${r.sorteios === 2 ? " (2 sorteios)" : ""} (b)</dd></div>
               <div><dt>Aposta</dt><dd>${r.apostaMin === r.apostaMax ? r.apostaMin : `${r.apostaMin} a ${r.apostaMax}`} dezenas (k)</dd></div>
               <div><dt>Combinações</dt><dd>${P.fmtInt(total)}</dd></div>
               <div><dt>Prêmios</dt><dd>${r.faixas.map(([i, nome]) => nome).join(", ")}</dd></div>`;
        info.innerHTML = `
            <h2><span class="info-icon game-icon" style="--accent:${game.color}" aria-hidden="true">${gameIcon(game)}</span> ${escapeHtml(game.title)}</h2>
            <p>${escapeHtml(game.description)}</p>
            <h3>Regras</h3>
            <dl class="rules">${regras}</dl>
            <h3>Como usar</h3>
            <ol class="howto">
                <li>Toque em <strong>🎲 Gerar números</strong>: o jogo sai pronto.</li>
                <li>Quer escolher? Marque as dezenas no volante — o sorteio passa a usar só as marcadas.</li>
                ${game.historico ? `<li>Em <strong>📈 Resultados</strong>, veja as dezenas que mais saíram e leve-as para o volante com <strong>✔ Marcar</strong>.</li>` : ""}
                ${game.historico?.arquivo ? `<li><strong>🍀 Mesclar</strong> (ao lado de “Dezenas escolhidas”): junta dezenas aleatórias com as que mais saíram e você escolhe as do seu jogo.</li>` : ""}
                <li>Depois do sorteio, toque em <strong>🎯 Conferir</strong>.</li>
                <li>Fixas, filtros, desdobramento, PA/PG e todos os cálculos: modo <strong>Completo</strong>, no alto da tela.</li>
            </ol>
            <p class="hint">Tudo fica salvo neste navegador, separado por jogo.</p>
        `;
    };

    // ---------- Navegação ----------

    const focusGame = () => {
        if (!frame) return;
        try {
            frame.focus();
            frame.contentWindow?.focus();
        } catch { /* origem diferente: ignora */ }
    };

    const setGameUi = (visible) => {
        actions.hidden = !visible;
        divider.hidden = !visible;
        player.hidden = !visible;
    };

    const showPage = (name) => {
        Object.entries(PAGES).forEach(([key, page]) => {
            page.el.hidden = key !== name;
        });
    };

    const frameDe = (game) => {
        let f = frames.get(game.id);
        if (f) return f;
        f = document.createElement("iframe");
        f.title = game.title;
        f.allow = "fullscreen; clipboard-write";
        f.dataset.id = game.id;
        f.hidden = true;
        f.addEventListener("load", () => {
            f.dataset.loaded = "1";
            if (f === frame) { loading.hidden = true; focusGame(); }
        });
        // O mouse sobre o jogo não gera eventos no hub: apaga a lanterna.
        f.addEventListener("mouseenter", () => hideGlow());
        f.src = withVersion(gamePath(game));
        gameWindow.appendChild(f);
        frames.set(game.id, f);
        return f;
    };

    const openGame = (game) => {
        if (currentGame?.id === game.id) {
            focusGame();
            return;
        }

        currentGame = game;
        document.title = `${game.title} · SSena`;
        title.textContent = game.title;
        showPage(null);
        setGameUi(true);
        player.style.setProperty("--accent", game.color);
        renderInfo(game);
        $("btn-inicio").hidden = false;

        frames.forEach((f) => (f.hidden = true));
        frame = frameDe(game);
        frame.hidden = false;
        loading.hidden = frame.dataset.loaded === "1";
        if (!loading.hidden) return;
        focusGame();
    };

    const openPage = (name) => {
        // Os jogos abertos continuam carregados (só escondidos) para voltar como estavam.
        currentGame = null;
        setGameUi(false);
        showPage(name);
        title.textContent = PAGES[name].title;
        document.title = name === "home" ? "SSena" : `${PAGES[name].title} · SSena`;
        PAGES[name].el.scrollTop = 0;
        // Botão da casinha no topo: só fora da tela inicial.
        $("btn-inicio").hidden = name === "home";
    };

    const updateActiveLinks = (activeKey) => {
        document.querySelectorAll(".sidebar .game-link").forEach((link) => {
            const key = link.dataset.id || link.dataset.page;
            const active = key === activeKey;
            link.classList.toggle("active", active);
            if (active) link.setAttribute("aria-current", "page");
            else link.removeAttribute("aria-current");
        });
    };

    const route = () => {
        const id = decodeURIComponent(location.hash.slice(1));
        const game = games.find((g) => g.id === id);

        if (game) {
            openGame(game);
            updateActiveLinks(game.id);
        } else {
            const page = PAGES[id] ? id : "home";
            openPage(page);
            updateActiveLinks(page);
        }
        closeMobileMenu();
    };


    // ---------- Menu lateral ----------

    const setCollapsed = (collapsed) => {
        app.classList.toggle("collapsed", collapsed);
        storage.set(COLLAPSED_KEY, collapsed ? "1" : "0");
    };

    const openMobileMenu = () => {
        app.classList.add("menu-open");
        backdrop.hidden = false;
        menuToggle.setAttribute("aria-expanded", "true");
    };

    const closeMobileMenu = () => {
        app.classList.remove("menu-open");
        backdrop.hidden = true;
        menuToggle.setAttribute("aria-expanded", "false");
    };

    $("sidebar-collapse").addEventListener("click", () => setCollapsed(!app.classList.contains("collapsed")));
    menuToggle.addEventListener("click", () => {
        if (mobileQuery.matches) {
            app.classList.contains("menu-open") ? closeMobileMenu() : openMobileMenu();
        } else {
            setCollapsed(!app.classList.contains("collapsed"));
        }
    });
    backdrop.addEventListener("click", closeMobileMenu);
    mobileQuery.addEventListener("change", closeMobileMenu);

    document.querySelectorAll("[data-home]").forEach((link) =>
        link.addEventListener("click", (event) => {
            event.preventDefault();
            history.pushState(null, "", location.pathname);
            route();
        })
    );

    // ---------- Tema claro/escuro ----------

    const applyTheme = (theme) => {
        root.setAttribute("data-theme", theme);
        themeMeta?.setAttribute("content", theme === "light" ? "#f4f6fb" : "#0f1117");
        const btn = $("btn-theme");
        const label = theme === "light" ? "Mudar para tema escuro" : "Mudar para tema claro";
        btn.title = label;
        btn.setAttribute("aria-label", label);
        // O gerador (no quadro) acompanha o tema do app.
        frames.forEach((f) => {
            try { f.contentWindow?.postMessage({ type: "ssena-tema", theme }, "*"); } catch { /* sem jogo */ }
        });
    };

    $("btn-theme").addEventListener("click", () => {
        const next = root.getAttribute("data-theme") === "light" ? "dark" : "light";
        storage.set(THEME_KEY, next);
        applyTheme(next);
    });

    // Sem preferência salva, acompanha a mudança de tema do sistema.
    window.matchMedia("(prefers-color-scheme: light)").addEventListener("change", (event) => {
        if (!storage.get(THEME_KEY)) applyTheme(event.matches ? "light" : "dark");
    });

    // ---------- Efeito lanterna ----------

    const glowBtn = $("btn-glow");

    const getLight = () => {
        let light = $("ssena-luz");
        if (!light) {
            light = document.createElement("div");
            light.id = "ssena-luz";
            light.className = "ssena-luz";
            light.setAttribute("aria-hidden", "true");
            document.body.appendChild(light);
        }
        return light;
    };

    const onGlowMove = (event) => {
        const light = getLight();
        light.style.setProperty("--glow-x", `${event.clientX}px`);
        light.style.setProperty("--glow-y", `${event.clientY}px`);
        light.style.opacity = "1";
    };

    const hideGlow = () => {
        const light = $("ssena-luz");
        if (light) light.style.opacity = "0";
    };

    const setGlow = (enabled) => {
        glowBtn.setAttribute("aria-pressed", String(enabled));
        glowBtn.title = enabled ? "Desativar efeito lanterna" : "Ativar efeito lanterna";
        storage.set(GLOW_KEY, enabled ? "1" : "0");

        if (enabled) {
            document.addEventListener("mousemove", onGlowMove, { passive: true });
            root.addEventListener("mouseleave", hideGlow);
            // O mouse sobre o jogo não gera eventos no hub: apaga a luz para não ficar parada.
        } else {
            document.removeEventListener("mousemove", onGlowMove);
            root.removeEventListener("mouseleave", hideGlow);
            $("ssena-luz")?.remove();
        }
    };

    glowBtn.addEventListener("click", () => setGlow(glowBtn.getAttribute("aria-pressed") !== "true"));

    // ---------- Nos apoie ----------

    $("support-copy-pix").addEventListener("click", async () => {
        const feedback = $("support-copy-feedback");
        try {
            await navigator.clipboard.writeText(PIX_KEY);
            feedback.textContent = "Chave PIX copiada. Obrigado pelo seu apoio!";
        } catch {
            feedback.textContent = `Chave PIX: ${PIX_KEY}`;
        }
        feedback.classList.add("show");
    });

    // ---------- Ações do jogo ----------

    $("btn-reload").addEventListener("click", () => {
        if (!currentGame) return;
        loading.hidden = false;
        frame.dataset.loaded = "";
        frame.src = withVersion(gamePath(currentGame));
    });

    // ---------- PWA: modo offline e instalação ----------

    // ---------- Limpar cookies/cache e carregar a versão atual (igual ao PCF) ----------
    const clearCacheAndReload = async () => {
        if (!confirm("Limpar cookies/cache deste navegador e recarregar a versão atual?")) return;
        try {
            document.cookie.split(";").forEach((cookie) => {
                const name = cookie.split("=")[0].trim();
                if (name) document.cookie = `${name}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/`;
            });
            if (window.caches) {
                const keys = await caches.keys();
                await Promise.all(keys.map((key) => caches.delete(key)));
            }
            if ("serviceWorker" in navigator) {
                const regs = await navigator.serviceWorker.getRegistrations();
                await Promise.all(regs.map((reg) => reg.unregister()));
            }
        } catch (err) {
            console.warn("[SSena] Falha ao limpar cache/cookies:", err);
        } finally {
            const url = new URL(window.location.href);
            url.searchParams.set("refresh", Date.now().toString());
            window.location.replace(url.toString());
        }
    };
    $("btn-refresh-cache").addEventListener("click", clearCacheAndReload);

    // Tira o ?refresh= da barra de endereço depois de recarregar.
    if (new URLSearchParams(location.search).has("refresh")) {
        const url = new URL(location.href);
        url.searchParams.delete("refresh");
        history.replaceState(history.state, "", url.pathname + url.search + url.hash);
    }

    // ---------- Aviso de nova versão ----------
    // Quando uma versão nova do service worker assume o controle, oferece recarregar.
    const updateToast = $("update-toast");
    $("btn-update").addEventListener("click", () => window.location.reload());

    if ("serviceWorker" in navigator && location.protocol !== "file:") {
        const hadController = !!navigator.serviceWorker.controller;
        navigator.serviceWorker.addEventListener("controllerchange", () => {
            if (hadController) updateToast.hidden = false;
        });
        window.addEventListener("load", () => {
            navigator.serviceWorker.register("sw.js").then((reg) => {
                // Procura atualização ao voltar para o app (útil quando ele fica aberto muito tempo).
                document.addEventListener("visibilitychange", () => {
                    if (!document.hidden) reg.update().catch(() => {});
                });
            }).catch(() => { /* sem modo offline */ });
        });
    }

    // ---------- Instalar como app (mesmo modelo do PCF) ----------
    // Os botões ficam visíveis enquanto o SSena não estiver rodando instalado.
    // Com o pedido de instalação do navegador (Chrome/Edge/Android) instala direto;
    // sem ele (iPhone, Firefox…) mostra as instruções.
    const installBtns = [$("btn-install"), $("home-install")];
    const installBox = $("install-box");
    const installModal = $("install-modal");
    let installPrompt = null;

    const isIos = /iphone|ipad|ipod/i.test(navigator.userAgent) ||
        (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
    const isAndroid = /android/i.test(navigator.userAgent);
    const appUrl = location.origin + location.pathname;
    const isStandalone = () => window.matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;

    const syncInstall = () => {
        // Aberto direto do arquivo (file://) o navegador não instala: os botões ficam ocultos.
        const hide = isStandalone() || location.protocol === "file:";
        installBtns.forEach((btn) => (btn.hidden = hide));
        installBox.hidden = hide;
    };

    const showInstallSteps = () => {
        $("install-steps").innerHTML = isIos
            ? `<li>Toque no botão <strong>Compartilhar</strong> <span aria-hidden="true">⎋</span> do Safari.</li>
               <li>Escolha <strong>Adicionar à Tela de Início</strong>.</li>
               <li>Confirme em <strong>Adicionar</strong>.</li>`
            : isAndroid
            ? `<li>Toque em <strong>Abrir no Chrome</strong>, aqui embaixo.</li>
               <li>No Chrome, toque de novo em <strong>Instalar</strong> ou no menu <strong>⋮</strong> → <strong>Adicionar à tela inicial</strong>.</li>
               <li>Confirme em <strong>Instalar</strong>.</li>`
            : `<li>Abra o menu do navegador (<strong>⋮</strong> ou <strong>…</strong>).</li>
               <li>Escolha <strong>Instalar aplicativo</strong> ou <strong>Adicionar à tela inicial</strong>.</li>
               <li>Confirme a instalação.</li>`;
        $("install-note").textContent = isIos ? "" : isAndroid
            ? "Se há um ✕ no canto de cima, o SSena está aberto dentro de outro app (WhatsApp, por exemplo), e ali o Android não deixa instalar. Se o botão não funcionar, copie o link e cole no Chrome."
            : "Se a opção não aparecer, use o Chrome, Edge ou Samsung Internet com o site aberto em HTTPS.";
        // Android: abre este mesmo endereço no Chrome, saindo da janela de dentro de outro app.
        const chrome = $("install-chrome");
        chrome.hidden = $("install-copy").hidden = !isAndroid;
        $("install-copy").textContent = "Copiar o link";
        $("install-ok").className = isAndroid ? "btn-ghost" : "btn-primary";
        if (isAndroid) chrome.href = `intent://${appUrl.replace(/^https?:\/\//, "")}#Intent;scheme=${location.protocol.slice(0, -1)};package=com.android.chrome;end`;
        installModal.hidden = false;
        (isAndroid ? chrome : $("install-ok")).focus();
    };
    $("install-copy").addEventListener("click", async () => {
        try {
            await navigator.clipboard.writeText(appUrl);
            $("install-copy").textContent = "Link copiado";
        } catch {
            $("install-copy").textContent = "Não foi possível copiar";
        }
    });
    const closeInstallSteps = () => (installModal.hidden = true);
    $("install-ok").addEventListener("click", closeInstallSteps);
    installModal.addEventListener("click", (event) => event.target === installModal && closeInstallSteps());
    document.addEventListener("keydown", (event) => event.key === "Escape" && !installModal.hidden && closeInstallSteps());

    const install = async () => {
        if (!installPrompt) {
            showInstallSteps();
            return;
        }
        const prompt = installPrompt;
        installPrompt = null;
        prompt.prompt();
        await prompt.userChoice.catch(() => null);
        syncInstall();
    };

    window.addEventListener("beforeinstallprompt", (event) => {
        event.preventDefault();
        installPrompt = event;
        syncInstall();
    });
    window.addEventListener("appinstalled", () => {
        installPrompt = null;
        syncInstall();
    });
    installBtns.forEach((btn) => btn.addEventListener("click", install));
    window.matchMedia("(display-mode: standalone)").addEventListener?.("change", syncInstall);
    syncInstall();

    // ---------- Contador de acessos ----------
    // Usa o Abacus (abacus.jasoncameron.dev), um contador gratuito sem cadastro:
    // cada abertura do SSena soma 1 e devolve o total. Sem internet ou com o
    // serviço fora do ar, a linha do contador fica oculta e o resto funciona normal.
    // Só no site publicado: abrir no computador (arquivo ou localhost) não conta visita.
    const isPublished = location.protocol !== "file:" && !["localhost", "127.0.0.1"].includes(location.hostname);
    const countVisit = async () => {
        if (!isPublished) return;
        try {
            const res = await fetch("https://abacus.jasoncameron.dev/hit/ssena-app/visits", { cache: "no-store" });
            if (!res.ok) throw new Error(`HTTP ${res.status}`);
            const count = Number((await res.json()).value) || 1;
            $("visit-count-label").textContent = count === 1 ? "1 acesso registrado" : `${count.toLocaleString("pt-BR")} acessos registrados`;
            $("visit-counter").hidden = false;
            $("visitas").hidden = false;
        } catch (err) {
            console.warn("[SSena] Contador de acessos indisponível:", err.message);
        }
    };

    // ---------- Flag Counter (visitantes por país) ----------
    // Servidor e código do contador do SSena, criado em flagcounter.com. Estão no endereço
    // que o site fornece: https://s05.flagcounter.com/count2/yG2r/... -> "s05/yG2r".
    // Não repita o do EvangLar, MathAcs, DinoGames ou PCF: os visitantes dos sites se misturariam.
    // Vazio, o quadro não aparece.
    const FLAG_COUNTER = "s05/yG2r";
    const flagCounter = () => {
        if (!FLAG_COUNTER || !isPublished) return;
        const [server, code] = FLAG_COUNTER.split("/");
        const base = `https://${server}.flagcounter.com`;
        const box = $("flag-counter");
        const img = box.querySelector("img");
        box.querySelectorAll("a").forEach((a) => (a.href = `https://info.flagcounter.com/${code}`));
        // Só aparece quando a imagem chega (sem internet, continua oculto).
        img.addEventListener("load", () => {
            box.hidden = false;
            $("visitas").hidden = false;
        }, { once: true });
        img.src = `${base}/count2/${code}/bg_FFFFFF/txt_000000/border_CCCCCC/columns_2/maxflags_10/viewers_0/labels_1/pageviews_1/flags_0/percent_0/`;
    };

    // ---------- Letreiro (como o PaintBox do SSena em Delphi) ----------
    $("ticker-text").textContent = `Programa SSena · Versão ${APP_VERSION} · Salvador-BA · Boa sorte! ·`;

    // ---------- Inicialização ----------

    renderMenu();
    renderIcons();
    applyTheme(root.getAttribute("data-theme") || "dark");
    setGlow(storage.get(GLOW_KEY) === "1");
    setCollapsed(storage.get(COLLAPSED_KEY) === "1");
    window.addEventListener("hashchange", route);
    window.addEventListener("popstate", route);
    route();
    countVisit();
    flagCounter();
})();

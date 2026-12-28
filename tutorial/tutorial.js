// Tutorial de Matemática: um arquivo por capítulo, carregados só quando a página é aberta.
// Capítulo novo: crie o arquivo, acrescente o nome em CAPITULOS (na ordem da tela) e em APP_FILES (sw.js).
window.SSENA_TUTORIAL = (() => {
    "use strict";
    const CAPITULOS = [
        "01-contagem",
        "02-fatorial",
        "03-arranjo",
        "04-combinacao",
        "05-pascal",
        "06-probabilidade",
        "07-hiper",
        "08-multipla",
        "09-pa",
        "10-pg",
        "11-esperanca",
        "12-algoritmos",
        "13-estatistica",
        "14-exercicios",
    ];
    // Mesma pasta e mesma versão (?v=) deste arquivo.
    const origem = new URL(document.currentScript.src);
    const prontos = new Map();   // id → { titulo, html }
    let carregando = null;

    /** Chamado por cada arquivo de capítulo. */
    const capitulo = (id, titulo, html) => prontos.set(id, { titulo, html });

    const carregarScript = (nome) => new Promise((ok, erro) => {
        const s = document.createElement("script");
        s.src = new URL(`${nome}.js${origem.search}`, origem).href;
        s.onload = ok;
        s.onerror = () => { s.remove(); erro(new Error(nome)); };
        document.head.appendChild(s);
    });

    /** Carrega os capítulos (uma vez) e monta o índice e o texto. Devolve true se deu certo. */
    const abrir = () => (carregando ||= (async () => {
        const corpo = document.getElementById("tut-corpo");
        corpo.innerHTML = "<p>Carregando o tutorial…</p>";
        try {
            await Promise.all(CAPITULOS.map(carregarScript));
        } catch {
            carregando = null;   // tenta de novo na próxima vez que abrir a página
            corpo.innerHTML = "<p>Não foi possível carregar o tutorial. Verifique a internet e abra a página de novo.</p>";
            return false;
        }
        const lista = CAPITULOS.map((nome) => nome.replace(/^\d+-/, "")).map((id) => ({ id, ...prontos.get(id) }));
        document.getElementById("tut-indice").innerHTML = lista.map((c) => `<a href="#tutorial" data-ir="tut-${c.id}">${c.titulo}</a>`).join("");
        corpo.innerHTML = lista.map((c) => `<article class="tut" id="tut-${c.id}">${c.html}</article>`).join("");
        return true;
    })());

    return { capitulo, abrir };
})();

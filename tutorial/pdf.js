// Botão "Salvar em PDF" do tutorial: usa a impressão do próprio navegador (destino "Salvar como PDF").
// O visual da folha está em hub/impressao.css. Ctrl+P com o tutorial aberto dá o mesmo resultado.
(() => {
    "use strict";
    const raiz = document.documentElement;
    const pagina = document.getElementById("page-tutorial");

    document.getElementById("btn-pdf").addEventListener("click", async () => {
        if (!(await window.SSENA_TUTORIAL.abrir())) return;   // sem os capítulos não há o que salvar
        if (typeof window.print === "function") window.print();
        else alert("Este navegador não gera PDF. Abra o SSena no Chrome, Edge, Firefox ou Safari.");
    });

    // Na folha: tema claro e todas as respostas dos exercícios abertas. Depois volta tudo como estava.
    let desfazer = null;
    window.addEventListener("beforeprint", () => {
        if (pagina.hidden || desfazer) return;
        const tema = raiz.getAttribute("data-theme");
        const fechados = [...pagina.querySelectorAll("details:not([open])")];
        raiz.setAttribute("data-theme", "light");
        fechados.forEach((d) => d.setAttribute("open", ""));
        desfazer = () => {
            raiz.setAttribute("data-theme", tema);
            fechados.forEach((d) => d.removeAttribute("open"));
        };
    });
    window.addEventListener("afterprint", () => {
        desfazer?.();
        desfazer = null;
    });
})();

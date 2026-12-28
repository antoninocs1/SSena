// Funções pequenas usadas pelo hub, pela calculadora e pelo gerador.
window.SSENA_UTIL = {
    /** Texto seguro para colocar dentro de HTML. */
    escapeHtml: (t) => String(t).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c])),
};

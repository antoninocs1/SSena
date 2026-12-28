// SSena — gerador: textos grandes no IndexedDB (o localStorage tem só cerca de 5 MB por endereço).
window.SSENA_ARMAZEM = (() => {
    "use strict";
    let banco = null;
    const abrir = () => (banco ||= new Promise((ok, erro) => {
        const pedido = indexedDB.open("ssena", 1);
        pedido.onupgradeneeded = () => pedido.result.createObjectStore("textos");
        pedido.onsuccess = () => ok(pedido.result);
        pedido.onerror = () => erro(pedido.error);
    }).catch((e) => { banco = null; throw e; }));

    /** Executa uma operação e só confirma quando a transação termina de gravar. */
    const executar = async (modo, acao) => {
        const db = await abrir();
        return new Promise((ok, erro) => {
            const tx = db.transaction("textos", modo);
            const pedido = acao(tx.objectStore("textos"));
            tx.oncomplete = () => ok(pedido.result);
            tx.onerror = tx.onabort = () => erro(tx.error);
        });
    };
    return {
        ler: (chave) => executar("readonly", (t) => t.get(chave)),
        gravar: (chave, texto) => executar("readwrite", (t) => t.put(texto, chave)),
        apagar: (chave) => executar("readwrite", (t) => t.delete(chave)),
    };
})();

// Service worker do SSena: deixa o app disponível offline e permite instalar como app.
// "npm run versao" aumenta CACHE_VERSION para que os usuários recebam a atualização.
const CACHE_VERSION = "ssena-v1.007";

const APP_FILES = [
    "./",
    "index.html",
    "manifest.webmanifest",
    "hub/hub.css",
    "hub/ssena.css",
    "hub/impressao.css",
    "hub/util.js",
    "hub/hub.js",
    "hub/icons.js",
    "hub/jogos.js",
    "hub/probabilidade.js",
    "hub/matematica.js",
    "assets/ssena.svg",
    "assets/dino.svg",
    "assets/mathacs.svg",
    "assets/logo-pcf.png",
    "assets/evanglar.svg",
    "assets/icons/icon-192.png",
    "assets/icons/icon-512.png",
    "assets/icons/icon-maskable-512.png",
    "assets/icons/apple-touch-icon.png",
    "assets/jogos/mega-sena.png",
    "assets/jogos/quina.png",
    "assets/jogos/dupla-sena.png",
    "assets/jogos/lotofacil.png",
    "assets/jogos/lotomania.png",
    "Gerador/index.html",
    "Gerador/style.css",
    "Gerador/calculo.js",
    "Gerador/armazem.js",
    "Gerador/volante.js",
    "Gerador/geracao.js",
    "Gerador/editor.js",
    "Gerador/conferencia.js",
    "Gerador/probabilidades.js",
    "Gerador/resultados.js",
    "Gerador/mesclar.js",
    "Gerador/gerador.js",
    "tutorial/tutorial.js",
    "tutorial/pdf.js",
    "tutorial/01-contagem.js",
    "tutorial/02-fatorial.js",
    "tutorial/03-arranjo.js",
    "tutorial/04-combinacao.js",
    "tutorial/05-pascal.js",
    "tutorial/06-probabilidade.js",
    "tutorial/07-hiper.js",
    "tutorial/08-multipla.js",
    "tutorial/09-pa.js",
    "tutorial/10-pg.js",
    "tutorial/11-esperanca.js",
    "tutorial/12-algoritmos.js",
    "tutorial/13-estatistica.js",
    "tutorial/14-exercicios.js",
    "dados/mega-sena.csv",
    "dados/quina.csv",
    "dados/lotofacil.csv",
];

self.addEventListener("install", (event) => {
    event.waitUntil(
        caches.open(CACHE_VERSION)
            .then((cache) => cache.addAll(APP_FILES))
            .then(() => self.skipWaiting())
    );
});

// Apaga só as versões antigas do SSena: os outros apps (PCF, DinoGames, MathAcs, EvangLar) ficam no mesmo
// endereço e dividem este armazenamento.
self.addEventListener("activate", (event) => {
    event.waitUntil(
        caches.keys()
            .then((keys) => Promise.all(keys.filter((key) => key.startsWith("ssena-") && key !== CACHE_VERSION).map((key) => caches.delete(key))))
            .then(() => self.clients.claim())
    );
});

// Rede primeiro (sempre a versão mais nova quando online); sem conexão, usa o cache.
self.addEventListener("fetch", (event) => {
    const { request } = event;
    if (request.method !== "GET" || new URL(request.url).origin !== self.location.origin) return;

    event.respondWith(
        caches.open(CACHE_VERSION).then(async (cache) => {
            try {
                const response = await fetch(request);
                if (response.ok) cache.put(request, response.clone());
                return response;
            } catch {
                const cached = await cache.match(request, { ignoreSearch: true });
                if (cached) return cached;
                if (request.mode === "navigate") return cache.match("index.html");
                throw new Error("offline");
            }
        })
    );
});

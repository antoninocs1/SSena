// Ícones SVG embutidos (estilo Lucide) usados no hub do SSena.
(() => {
    const svg = (body, { fill = "none" } = {}) =>
        `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="${fill}" stroke="${fill === "none" ? "currentColor" : "none"}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;

    // Trevo de 4 folhas em dois tons — o símbolo de cada jogo no SSena em Delphi (assets/jogos/).
    const FOLHA = "M0 0 C-3 -4 -21 -14 -21 -28 C-21 -40 -6 -43 0 -32 C6 -43 21 -40 21 -28 C21 -14 3 -4 0 0 Z";
    const trevo = (escuro, claro) =>
        `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" aria-hidden="true"><g transform="translate(50 50)">${
            [[-45, claro], [45, escuro], [135, claro], [-135, escuro]].map(([r, c]) => `<path transform="rotate(${r})" fill="${c}" d="${FOLHA}"/>`).join("")
        }</g></svg>`;

    window.SSENA_ICONS = {
        "trevo-mega-sena": trevo("#209869", "#8fd6b4"),
        "trevo-quina": trevo("#3b1fa8", "#a99be3"),
        "trevo-dupla-sena": trevo("#a61324", "#eb9aa4"),
        "trevo-lotofacil": trevo("#930089", "#dc9bd7"),
        "trevo-lotomania": trevo("#f78100", "#fcc78f"),
        "trevo-timemania": trevo("#00a650", "#f9d71c"),
        "trevo-dia-de-sorte": trevo("#b8741f", "#f1d19e"),
        "trevo-personalizado": trevo("#0284c7", "#93d7f5"),
        book: svg('<path d="M12 7v14"/><path d="M3 18a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h5a4 4 0 0 1 4 4 4 4 0 0 1 4-4h5a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1h-6a3 3 0 0 0-3 3 3 3 0 0 0-3-3z"/>'),
        ajustes: svg('<path d="M4 21v-7"/><path d="M4 10V3"/><path d="M12 21v-9"/><path d="M12 8V3"/><path d="M20 21v-5"/><path d="M20 12V3"/><path d="M2 14h4"/><path d="M10 8h4"/><path d="M18 16h4"/>'),
        calc: svg('<rect width="16" height="20" x="4" y="2" rx="2"/><path d="M8 6h8"/><path d="M16 14v4"/><path d="M16 10h.01"/><path d="M12 10h.01"/><path d="M8 10h.01"/><path d="M12 14h.01"/><path d="M8 14h.01"/><path d="M12 18h.01"/><path d="M8 18h.01"/>'),
        trevo: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="8" cy="8" r="4.6"/><circle cx="16" cy="8" r="4.6"/><circle cx="8" cy="16" r="4.6"/><circle cx="16" cy="16" r="4.6"/></svg>',
        dino: '<img src="assets/dino.svg" alt="" width="22" height="22">',
        pcf: svg('<path d="M3 3v16a2 2 0 0 0 2 2h16"/><path d="m19 9-5 5-4-4-3 3"/>'),
        external: svg('<path d="M15 3h6v6"/><path d="M10 14 21 3"/><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>'),
        eye: svg('<path d="M2.06 12.35a1 1 0 0 1 0-.7 10.75 10.75 0 0 1 19.88 0 1 1 0 0 1 0 .7 10.75 10.75 0 0 1-19.88 0"/><circle cx="12" cy="12" r="3"/>'),
        download: svg('<path d="M12 15V3"/><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m7 10 5 5 5-5"/>'),
        sun: svg('<circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/>'),
        moon: svg('<path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/>'),
        flashlight: svg('<path d="M18 6c0 2-2 2-2 4v10a2 2 0 0 1-2 2h-4a2 2 0 0 1-2-2V10c0-2-2-2-2-4V2h12z"/><line x1="6" x2="18" y1="6" y2="6"/><line x1="12" x2="12" y1="12" y2="12"/>'),
        refresh: svg('<path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/><path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16"/><path d="M8 16H3v5"/>'),
        home: svg('<path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><path d="M9 22V12h6v10"/>'),
        info: svg('<circle cx="12" cy="12" r="10"/><path d="M12 16v-4"/><path d="M12 8h.01"/>'),
        heart: svg('<path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/>'),
        globe: svg('<circle cx="12" cy="12" r="10"/><path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20"/><path d="M2 12h20"/>'),
        mail: svg('<rect width="20" height="16" x="2" y="4" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/>'),
        copy: svg('<rect width="14" height="14" x="8" y="8" rx="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/>'),
        github: svg('<path d="M15 22v-4a4.8 4.8 0 0 0-1-3.5c3 0 6-2 6-5.5.08-1.25-.27-2.48-1-3.5.28-1.15.28-2.35 0-3.5 0 0-1 0-3 1.5-2.64-.5-5.36-.5-8 0C6 2 5 2 5 2c-.3 1.15-.3 2.35 0 3.5A5.403 5.403 0 0 0 4 9c0 3.5 3 5.5 6 5.5-.39.49-.68 1.05-.85 1.65-.17.6-.22 1.23-.15 1.85v4"/><path d="M9 18c-4.51 2-5-2-7-2"/>'),
        instagram: svg('<path d="M7.75 2h8.5A5.75 5.75 0 0 1 22 7.75v8.5A5.75 5.75 0 0 1 16.25 22h-8.5A5.75 5.75 0 0 1 2 16.25v-8.5A5.75 5.75 0 0 1 7.75 2zm0 1.8A3.95 3.95 0 0 0 3.8 7.75v8.5a3.95 3.95 0 0 0 3.95 3.95h8.5a3.95 3.95 0 0 0 3.95-3.95v-8.5a3.95 3.95 0 0 0-3.95-3.95h-8.5zm8.93 1.35a1.07 1.07 0 1 1 0 2.14 1.07 1.07 0 0 1 0-2.14zM12 7a5 5 0 1 1 0 10 5 5 0 0 1 0-10zm0 1.8A3.2 3.2 0 1 0 12 15.2 3.2 3.2 0 0 0 12 8.8z"/>', { fill: "currentColor" }),
    };

    // Trevo do SSena com o contorno controlado por CSS (--logo-line).
    // Mesmo desenho de assets/ssena.svg.
    window.SSENA_LOGO = `<svg class="ssena-logo" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" aria-hidden="true">
  <g transform="translate(50 50)" class="logo-line" stroke-width="3.2" stroke-linejoin="round">
    <path d="M4 4 Q16 22 30 44" fill="none" stroke-linecap="round" stroke-width="5"/>
    <path transform="rotate(-45)" fill="#facc15" d="M0 0 C-3 -4 -21 -14 -21 -28 C-21 -40 -6 -43 0 -32 C6 -43 21 -40 21 -28 C21 -14 3 -4 0 0 Z"/>
    <path transform="rotate(45)" fill="#22c55e" d="M0 0 C-3 -4 -21 -14 -21 -28 C-21 -40 -6 -43 0 -32 C6 -43 21 -40 21 -28 C21 -14 3 -4 0 0 Z"/>
    <path transform="rotate(135)" fill="#facc15" d="M0 0 C-3 -4 -21 -14 -21 -28 C-21 -40 -6 -43 0 -32 C6 -43 21 -40 21 -28 C21 -14 3 -4 0 0 Z"/>
    <path transform="rotate(-135)" fill="#22c55e" d="M0 0 C-3 -4 -21 -14 -21 -28 C-21 -40 -6 -43 0 -32 C6 -43 21 -40 21 -28 C21 -14 3 -4 0 0 Z"/>
  </g>
</svg>`;
})();

// Ilustraciones SVG propias (planas, sin imágenes externas). Usan clases de color que leen variables CSS,
// así cambian solas con el tema claro/oscuro y con el color de cada sección (--sec).
//   f1 = color de la sección · f2 = tono medio · f3 = tono suave · fw = superficie · fi = tinta · s = trazo

const svg = (body, label) =>
    `<svg class="art" viewBox="0 0 240 140" role="img" aria-label="${label}" xmlns="http://www.w3.org/2000/svg">${body}</svg>`;

const floor = '<ellipse cx="120" cy="128" rx="100" ry="8" class="f3"/>';

/** Persona simple (cabeza + torso) en (x, y). */
const person = (x, y, cls = 'f2') =>
    `<circle cx="${x}" cy="${y}" r="7" class="${cls}"/><path d="M${x - 11} ${y + 22}a11 11 0 0 1 22 0z" class="${cls}"/>`;

const ART = {
    // ---------------------------------------------------------------- salas
    MEETING_ROOM: () => svg(`${floor}
        <rect x="70" y="10" width="100" height="50" rx="6" class="fw sk"/>
        <rect x="78" y="18" width="84" height="34" rx="3" class="f3"/>
        <path d="M90 46v-8M100 46v-16M110 46v-11M120 46v-20" class="s s-accent"/>
        <circle cx="146" cy="34" r="9" class="f2"/><path d="M146 34V25a9 9 0 0 1 9 9z" class="f1"/>
        <g class="f2"><rect x="62" y="66" width="20" height="14" rx="6"/><rect x="92" y="66" width="20" height="14" rx="6"/>
        <rect x="128" y="66" width="20" height="14" rx="6"/><rect x="158" y="66" width="20" height="14" rx="6"/></g>
        <rect x="46" y="76" width="148" height="30" rx="15" class="f1"/>
        <rect x="70" y="84" width="22" height="13" rx="2" class="fw o9"/><rect x="146" y="84" width="22" height="13" rx="2" class="fw o9"/>
        <circle cx="120" cy="91" r="5" class="fw o9"/>
        <g class="f2"><rect x="62" y="102" width="20" height="14" rx="6"/><rect x="92" y="102" width="20" height="14" rx="6"/>
        <rect x="128" y="102" width="20" height="14" rx="6"/><rect x="158" y="102" width="20" height="14" rx="6"/></g>`, 'Sala de reuniones'),

    PRIVATE_OFFICE: () => svg(`${floor}
        <rect x="26" y="12" width="64" height="52" rx="4" class="fw sk"/>
        <path d="M58 12v52M26 38h64" class="s s-soft"/>
        <rect x="30" y="16" width="24" height="18" class="f3"/><rect x="62" y="16" width="24" height="18" class="f3"/>
        <rect x="160" y="18" width="40" height="96" rx="3" class="f3"/><circle cx="192" cy="68" r="3" class="f1"/>
        <rect x="70" y="76" width="96" height="10" rx="3" class="f1"/>
        <rect x="76" y="86" width="8" height="36" class="f1 o8"/><rect x="152" y="86" width="8" height="36" class="f1 o8"/>
        <rect x="100" y="48" width="42" height="28" rx="3" class="fi"/><rect x="104" y="52" width="34" height="20" rx="1" class="f2"/>
        <rect x="118" y="76" width="6" height="4" class="fi"/>
        <path d="M84 64c-6-14 4-22 8-22-2 8 2 14-2 22z" class="f1 o8"/><rect x="80" y="62" width="14" height="14" rx="2" class="f2"/>
        <rect x="110" y="96" width="26" height="18" rx="6" class="f2"/><rect x="121" y="114" width="4" height="10" class="fi o6"/>`, 'Oficina privada'),

    DESK: () => svg(`${floor}
        <rect x="56" y="74" width="128" height="9" rx="3" class="f1"/>
        <rect x="62" y="83" width="6" height="40" class="f1 o8"/><rect x="172" y="83" width="6" height="40" class="f1 o8"/>
        <rect x="96" y="34" width="52" height="34" rx="3" class="fi"/><rect x="100" y="38" width="44" height="26" rx="1" class="f3"/>
        <path d="M106 56l8-8 6 5 10-10" class="s s-accent"/>
        <rect x="118" y="68" width="8" height="6" class="fi"/>
        <path d="M70 74V50l14-10" class="s"/><path d="M78 36l12 6-6 8z" class="f1"/>
        <rect x="152" y="62" width="14" height="12" rx="2" class="f2"/><path d="M166 65h4v6h-4" class="s s-soft"/>
        <rect x="102" y="92" width="38" height="22" rx="8" class="f2"/><rect x="119" y="114" width="4" height="10" class="fi o6"/>`, 'Escritorio'),

    // ---------------------------------------------------------------- equipamiento
    proyector: () => svg(`${floor}
        <path d="M118 70 214 26v92z" class="f3"/>
        <rect x="190" y="22" width="8" height="100" rx="2" class="fw sk"/>
        <rect x="40" y="56" width="84" height="40" rx="10" class="f1"/>
        <circle cx="108" cy="76" r="13" class="fw"/><circle cx="108" cy="76" r="7" class="f2"/>
        <rect x="52" y="66" width="28" height="5" rx="2.5" class="fw o6"/><rect x="52" y="76" width="18" height="5" rx="2.5" class="fw o6"/>
        <rect x="52" y="96" width="8" height="10" class="fi o6"/><rect x="106" y="96" width="8" height="10" class="fi o6"/>`, 'Proyector'),

    pizarra: () => svg(`${floor}
        <path d="M70 120 92 36M170 120 148 36" class="s"/>
        <rect x="54" y="16" width="132" height="80" rx="5" class="fw sk"/>
        <path d="M72 40h44M72 54h60M72 68h30" class="s s-soft"/>
        <circle cx="154" cy="56" r="14" class="f3"/><path d="M146 56l6 6 10-12" class="s s-accent"/>
        <rect x="80" y="96" width="80" height="6" rx="2" class="f1"/>
        <rect x="88" y="90" width="18" height="6" rx="2" class="f2"/><rect x="112" y="90" width="12" height="6" rx="2" class="f1"/>`, 'Pizarra'),

    videoconferencia: () => svg(`${floor}
        <rect x="42" y="22" width="156" height="90" rx="7" class="fi"/>
        <rect x="48" y="28" width="144" height="78" rx="3" class="f3"/>
        <rect x="54" y="34" width="64" height="32" rx="3" class="fw"/><rect x="122" y="34" width="64" height="32" rx="3" class="fw"/>
        <rect x="54" y="70" width="64" height="30" rx="3" class="fw"/><rect x="122" y="70" width="64" height="30" rx="3" class="fw"/>
        ${person(86, 44, 'f1')}${person(154, 44, 'f2')}${person(86, 79, 'f2')}${person(154, 79, 'f1')}
        <rect x="108" y="12" width="24" height="12" rx="6" class="fi"/><circle cx="120" cy="18" r="3" class="f1"/>
        <rect x="112" y="112" width="16" height="10" class="fi"/>`, 'Sistema de videoconferencia'),

    monitor: () => svg(`${floor}
        <rect x="58" y="18" width="124" height="78" rx="6" class="fi"/>
        <rect x="64" y="24" width="112" height="66" rx="2" class="f3"/>
        <rect x="72" y="32" width="44" height="28" rx="2" class="fw"/><rect x="122" y="32" width="46" height="12" rx="2" class="f2"/>
        <rect x="122" y="48" width="46" height="12" rx="2" class="f2"/><rect x="72" y="66" width="96" height="16" rx="2" class="f1 o8"/>
        <path d="M112 96h16l6 22h-28z" class="fi"/><rect x="92" y="118" width="56" height="6" rx="3" class="fi"/>`, 'Monitor externo'),

    herramienta: () => svg(`${floor}
        <rect x="60" y="54" width="120" height="62" rx="8" class="f1"/>
        <path d="M96 54V42a6 6 0 0 1 6-6h36a6 6 0 0 1 6 6v12" class="s"/>
        <rect x="60" y="76" width="120" height="8" class="fw o6"/><rect x="112" y="72" width="16" height="16" rx="3" class="f2"/>`, 'Equipamiento'),

    // ---------------------------------------------------------------- servicios
    cafe: () => svg(`${floor}
        <path d="M100 30c-8-8 8-12 0-22M120 30c-8-8 8-12 0-22M140 30c-8-8 8-12 0-22" class="s s-soft"/>
        <ellipse cx="120" cy="118" rx="62" ry="10" class="f2"/>
        <path d="M76 40h88l-8 70a8 8 0 0 1-8 7h-56a8 8 0 0 1-8-7z" class="f1"/>
        <path d="M162 56h10a14 14 0 0 1 0 28h-14" class="s s-thick"/>
        <rect x="76" y="40" width="88" height="10" rx="3" class="fw o6"/>
        <path d="M104 72c6-10 26-10 32 0-6 10-26 10-32 0z" class="fw o8"/>`, 'Café'),

    refrigerio: () => svg(`${floor}
        <ellipse cx="120" cy="116" rx="84" ry="10" class="f2"/>
        <path d="M48 92c0-20 20-30 44-30s44 10 44 30z" class="f1"/>
        <rect x="46" y="92" width="92" height="9" rx="4" class="f3"/><rect x="48" y="101" width="88" height="10" rx="5" class="f1 o8"/>
        <path d="M60 80h64" class="s s-soft"/>
        <rect x="150" y="40" width="34" height="72" rx="6" class="fw sk"/>
        <rect x="150" y="66" width="34" height="46" rx="6" class="f3"/><path d="M174 40V22l10-6" class="s"/>
        <circle cx="200" cy="96" r="14" class="f1 o8"/><path d="M200 82c0-6 4-8 8-8" class="s"/>`, 'Refrigerio'),

    impresiones: () => svg(`${floor}
        <rect x="82" y="14" width="76" height="40" rx="2" class="fw sk"/>
        <path d="M92 26h44M92 36h56M92 46h30" class="s s-soft"/>
        <rect x="52" y="48" width="136" height="50" rx="10" class="f1"/>
        <circle cx="168" cy="62" r="4" class="fw o8"/><rect x="66" y="60" width="40" height="6" rx="3" class="fw o6"/>
        <rect x="76" y="86" width="88" height="34" rx="2" class="fw sk"/>
        <path d="M88 98h52M88 108h40" class="s s-accent"/>`, 'Impresiones'),

    servicio: () => svg(`${floor}
        <rect x="70" y="54" width="100" height="64" rx="6" class="f1"/>
        <rect x="62" y="40" width="116" height="20" rx="5" class="f2"/>
        <rect x="112" y="40" width="16" height="78" class="fw o8"/>
        <path d="M120 40c-10-22-34-14-22 0M120 40c10-22 34-14 22 0" class="s s-thick"/>`, 'Servicio adicional'),

    // ---------------------------------------------------------------- encabezados de sección
    sedes: () => svg(`${floor}
        <rect x="30" y="54" width="46" height="70" rx="3" class="f2"/>
        <rect x="80" y="26" width="60" height="98" rx="3" class="f1"/>
        <rect x="144" y="64" width="64" height="60" rx="3" class="f2"/>
        <g class="fw o8">${[0, 1, 2, 3, 4].map((r) => [0, 1, 2].map((c) => `<rect x="${88 + c * 17}" y="${36 + r * 16}" width="10" height="9" rx="1.5"/>`).join('')).join('')}
        ${[0, 1, 2].map((r) => `<rect x="38" y="${64 + r * 16}" width="10" height="9" rx="1.5"/><rect x="56" y="${64 + r * 16}" width="10" height="9" rx="1.5"/>`).join('')}
        ${[0, 1].map((r) => [0, 1, 2].map((c) => `<rect x="${154 + c * 18}" y="${74 + r * 16}" width="10" height="9" rx="1.5"/>`).join('')).join('')}</g>
        <rect x="102" y="106" width="16" height="18" rx="2" class="fi o6"/>
        <path d="M200 10c-10 0-16 8-16 15 0 11 16 25 16 25s16-14 16-25c0-7-6-15-16-15z" class="f1"/><circle cx="200" cy="25" r="5" class="fw"/>`, 'Sedes'),

    miembros: () => svg(`${floor}
        <circle cx="70" cy="56" r="15" class="f2"/><path d="M44 116a26 26 0 0 1 52 0z" class="f2"/>
        <circle cx="170" cy="56" r="15" class="f2"/><path d="M144 116a26 26 0 0 1 52 0z" class="f2"/>
        <circle cx="120" cy="46" r="19" class="f1"/><path d="M86 122a34 34 0 0 1 68 0z" class="f1"/>
        <rect x="104" y="92" width="32" height="20" rx="4" class="fw o9"/><path d="M110 99h20M110 105h12" class="s s-soft"/>
        <circle cx="196" cy="30" r="12" class="f3"/><path d="M190 30l4 4 8-9" class="s s-accent"/>`, 'Miembros'),

    reservas: () => svg(`${floor}
        <rect x="52" y="22" width="136" height="98" rx="10" class="fw sk"/>
        <path d="M52 34a10 10 0 0 1 10-10h116a10 10 0 0 1 10 10v12H52z" class="f1"/>
        <path d="M84 14v18M156 14v18" class="s s-thick"/>
        <g class="f3">${[0, 1, 2].map((r) => [0, 1, 2, 3, 4].map((c) => `<rect x="${66 + c * 23}" y="${56 + r * 19}" width="16" height="13" rx="3"/>`).join('')).join('')}</g>
        <rect x="112" y="75" width="16" height="13" rx="3" class="f1"/><rect x="66" y="94" width="16" height="13" rx="3" class="f2"/>
        <circle cx="186" cy="104" r="18" class="f1"/><path d="M177 104l6 6 12-13" class="s s-white"/>`, 'Reservas'),

    consumo: () => svg(`${floor}
        <path d="M50 110a70 70 0 0 1 140 0" class="s s-track"/>
        <path d="M50 110a70 70 0 0 1 112-56" class="s s-meter"/>
        <circle cx="120" cy="110" r="10" class="fi"/><path d="M120 110l30-34" class="s s-thick"/>
        <rect x="92" y="62" width="56" height="20" rx="10" class="fw sk"/><path d="M104 72h32" class="s s-accent"/>`, 'Consumo'),
};

/** Ilustración por nombre (sección, tipo de sala, equipamiento o servicio). */
export const art = (key) => (ART[key] || ART.herramienta)();

/** Elige la ilustración de un equipamiento por su nombre (los creados por el admin usan una genérica). */
export function equipmentArt(name) {
    const n = String(name).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
    if (n.includes('proyect')) return art('proyector');
    if (n.includes('pizarr') || n.includes('tablero')) return art('pizarra');
    if (n.includes('video') || n.includes('camara')) return art('videoconferencia');
    if (n.includes('monitor') || n.includes('pantalla') || n.includes('tv')) return art('monitor');
    return art('herramienta');
}

/** Elige la ilustración de un servicio adicional por su nombre. */
export function serviceArt(name) {
    const n = String(name).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
    if (n.includes('impres') || n.includes('copia')) return art('impresiones');
    if (n.includes('cafe') || n.includes('bebida') || /\bte\b/.test(n)) return art('cafe');
    if (n.includes('refrig') || n.includes('snack') || n.includes('almuerzo') || n.includes('comida')) return art('refrigerio');
    return art('servicio');
}

/** Color de cada tipo de sala, para que se distingan de un vistazo. */
export const ROOM_TONE = { MEETING_ROOM: 'teal', PRIVATE_OFFICE: 'blue', DESK: 'amber' };

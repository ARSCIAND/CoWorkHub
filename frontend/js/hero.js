// Encabezado ilustrado de cada sección: le da a cada parte de la app su color, su dibujo y un resumen,
// para que de un vistazo se sepa "aquí están las salas", "aquí los miembros", etc.
import { icon } from './icons.js';
import { art } from './illustrations.js';
import { esc } from './ui.js';

const SECTIONS = {
    salas: { art: 'MEETING_ROOM', eyebrow: 'Espacios', title: 'Encuentra el espacio ideal para tu equipo',
        text: 'Salas de reuniones, oficinas privadas y escritorios en cada sede, con su capacidad, equipamiento y tarifa.' },
    sedes: { art: 'sedes', eyebrow: 'Red de coworking', title: 'Nuestras sedes',
        text: 'Cada sede tiene su horario y sus salas. Mira cuáles están abiertas ahora y reserva en la que te quede mejor.' },
    equipamientos: { art: 'proyector', eyebrow: 'Recursos', title: 'Todo lo que necesitas para presentar',
        text: 'Equipos disponibles en las salas. Al buscar sala puedes pedir el que necesites y solo verás las que lo tienen.' },
    'servicios-adicionales': { art: 'cafe', eyebrow: 'Extras', title: 'Servicios para tu reserva',
        text: 'Agrégalos al reservar o mientras la reserva esté pendiente. Se cobran por unidad, aparte de la sala.' },
    miembros: { art: 'miembros', eyebrow: 'Comunidad', title: 'Las personas de tu coworking',
        text: 'Registra miembros con su usuario, cambia su plan, suspéndelos o reactívalos y mira su consumo.' },
    reservas: { art: 'reservas', eyebrow: 'Reservas', title: 'Todas las reservas de la red',
        memberTitle: 'Tus reservas en un solo lugar',
        text: 'Filtra por estado y abre el detalle para ver costos, agregar servicios, confirmar o cancelar.' },
    consumo: { art: 'consumo', eyebrow: 'Tu plan', title: 'Así va tu plan este mes',
        text: 'Horas incluidas, usadas, restantes y excedentes. Las horas extra se cobran con el descuento de tu plan.' },
};

/**
 * HTML del encabezado. {@code stats}: [{icon, value, label}] (se pueden actualizar luego con {@link setHeroStats}).
 */
export function sectionHero(key, { member = false, stats = [] } = {}) {
    const s = SECTIONS[key];
    if (!s) return '';
    return `
        <section class="hero-banner hero-banner--${key}" aria-label="${esc(s.eyebrow)}">
            <div class="hero-banner__text">
                <span class="hero-banner__eyebrow">${esc(s.eyebrow)}</span>
                <h3>${esc(member && s.memberTitle ? s.memberTitle : s.title)}</h3>
                <p>${esc(s.text)}</p>
                <ul class="hero-banner__stats" data-hero-stats>${statsHtml(stats)}</ul>
            </div>
            <div class="hero-banner__art" aria-hidden="true">${art(s.art)}</div>
        </section>`;
}

const statsHtml = (stats) => stats.map((st) =>
    `<li>${icon(st.icon, 15)}<b>${esc(String(st.value))}</b><span>${esc(st.label)}</span></li>`).join('');

/** Igual que {@link sectionHero}, pero como elemento del DOM listo para insertar. */
export function heroElement(key, options) {
    const tpl = document.createElement('template');
    tpl.innerHTML = sectionHero(key, options).trim();
    return tpl.content.firstElementChild || document.createComment('sin encabezado');
}

/** Actualiza las cifras del encabezado que está dentro de {@code root}. */
export function setHeroStats(root, stats) {
    const ul = root.querySelector('[data-hero-stats]');
    if (ul) ul.innerHTML = statsHtml(stats);
}

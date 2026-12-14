import { api } from '../api.js';
import { icon } from '../icons.js';
import { BOOKING_STATUSES, STATUS_LABELS, badge, countUp, esc, fmtMoney, fmtTime, emptyState } from '../ui.js';
import { showBookingDetail } from './bookings.js';
import { usageHtml } from './consumption.js';

const STAT_STYLE = {
    PENDING: { icon: 'clock', tone: 'tone-warning', label: 'Pendientes' },
    CONFIRMED: { icon: 'check', tone: 'tone-info', label: 'Confirmadas' },
    COMPLETED: { icon: 'star', tone: 'tone-success', label: 'Completadas' },
    CANCELLED: { icon: 'x', tone: 'tone-danger', label: 'Canceladas' },
};

const greeting = () => {
    const h = new Date().getHours();
    return h < 12 ? 'Buenos días' : h < 19 ? 'Buenas tardes' : 'Buenas noches';
};

/** Lista de próximas reservas con fecha destacada (más fácil de leer que una tabla). */
export function timelineHtml(bookings, staff) {
    if (!bookings.length) {
        return emptyState('No tienes reservas próximas', 'Cuando reserves una sala aparecerá aquí.', 'calendar');
    }
    return `<ul class="timeline">${bookings.map((b, i) => {
        const d = new Date(b.startTime);
        return `
        <li class="timeline__item" style="--i:${i}" data-detail="${b.id}" tabindex="0" role="button" aria-label="Ver reserva ${b.id}">
            <div class="timeline__date">
                <small>${esc(d.toLocaleDateString('es-CO', { month: 'short' }).replace('.', ''))}</small>
                <b>${d.getDate()}</b>
            </div>
            <div class="timeline__info">
                <strong>${esc(b.roomName)}</strong>
                <span>${icon('clock', 13)} ${fmtTime(b.startTime)} – ${fmtTime(b.endTime)} · ${esc(b.locationName)}${staff ? ` · ${esc(b.memberName)}` : ''}</span>
            </div>
            <div class="timeline__end">${badge(b.status)}<span class="muted" style="font-size:.8rem">${fmtMoney(b.totalCost)}</span></div>
        </li>`;
    }).join('')}</ul>`;
}

/** Abre el detalle al hacer clic o con Enter sobre un elemento con data-detail. */
export function bindDetailOpeners(root, session, onChange) {
    root.querySelectorAll('[data-detail]').forEach((el) => {
        const open = () => showBookingDetail(Number(el.dataset.detail), session, onChange);
        el.addEventListener('click', open);
        el.addEventListener('keydown', (e) => { if (e.key === 'Enter') open(); });
    });
}

/** Panel de inicio: resumen según el rol. */
export async function renderHome(ctx) {
    const { session } = ctx;
    const staff = session.role !== 'MEMBER';
    ctx.setTitle('Inicio');

    const [bookings, consumption] = await Promise.all([
        api.bookings(staff ? {} : { miembroId: session.memberId }),
        !staff && session.memberId ? api.consumption(session.memberId) : Promise.resolve(null),
    ]);
    const now = new Date();
    const upcoming = bookings
        .filter((b) => (b.status === 'PENDING' || b.status === 'CONFIRMED') && new Date(b.startTime) >= now)
        .sort((a, b) => a.startTime.localeCompare(b.startTime))
        .slice(0, 5);

    const count = (status) => bookings.filter((b) => b.status === status).length;
    const statCards = BOOKING_STATUSES.map((s) => `
        <a class="card card--interactive stat ${STAT_STYLE[s].tone}" href="#/reservas?estado=${s}" style="text-decoration:none;color:inherit"
           title="Ver reservas ${STATUS_LABELS[s].toLowerCase()}s">
            <span class="stat__icon">${icon(STAT_STYLE[s].icon, 20)}</span>
            <div><div class="stat__label">${STAT_STYLE[s].label}</div><div class="stat__value" data-count="${count(s)}">0</div></div>
        </a>`).join('');

    let billedCard = '';
    if (staff) {
        const billed = bookings.filter((b) => b.status !== 'CANCELLED' || Number(b.cancellationFee) > 0)
            .reduce((sum, b) => sum + Number(b.totalCost), 0);
        billedCard = `
            <div class="card stat tone-violet">
                <span class="stat__icon">${icon('money', 20)}</span>
                <div><div class="stat__label">Facturado</div><div class="stat__value" data-money="${billed}">$ 0</div></div>
            </div>`;
    }

    const nextOne = upcoming[0];
    const subtitle = nextOne
        ? `Tu próxima reserva es en ${esc(nextOne.roomName)}, ${esc(new Date(nextOne.startTime).toLocaleDateString('es-CO', { weekday: 'long', day: 'numeric', month: 'long' }))} a las ${fmtTime(nextOne.startTime)}.`
        : staff ? 'Desde aquí puedes ver el estado de la red y atender las reservas del día.' : 'Aún no tienes reservas próximas. ¡Busca una sala libre!';

    ctx.view.innerHTML = `
        <section class="welcome">
            <span class="blob blob--1"></span><span class="blob blob--2"></span>
            <div class="welcome__content">
                <h3>${greeting()}, ${esc(session.username)} 👋</h3>
                <p>${subtitle}</p>
            </div>
            <div class="quick-actions">
                <a class="btn btn--light" href="#/nueva-reserva">${icon('plus', 17)} Reservar una sala</a>
                <a class="btn" href="#/reservas">${icon('calendar', 17)} ${staff ? 'Ver reservas' : 'Mis reservas'}</a>
                ${staff ? `<a class="btn" href="#/miembros">${icon('users', 17)} Miembros</a>` : `<a class="btn" href="#/consumo">${icon('gauge', 17)} Mi consumo</a>`}
            </div>
        </section>
        <div class="stats">${statCards}${billedCard}</div>
        ${consumption ? `
        <div class="card">
            <div class="card__header"><h3>${icon('gauge', 18)} Horas de mi plan este mes</h3><a href="#/consumo">Ver detalle ${icon('arrowRight', 15)}</a></div>
            <div class="card__body">${usageHtml(consumption)}</div>
        </div>` : ''}
        <div class="card">
            <div class="card__header"><h3>${icon('calendar', 18)} Próximas reservas</h3><a href="#/reservas">Ver todas ${icon('arrowRight', 15)}</a></div>
            ${timelineHtml(upcoming, staff)}
        </div>`;

    ctx.view.querySelectorAll('[data-count]').forEach((el) => countUp(el, Number(el.dataset.count)));
    ctx.view.querySelectorAll('[data-money]').forEach((el) => countUp(el, Number(el.dataset.money), fmtMoney));
    bindDetailOpeners(ctx.view, session, () => renderHome(ctx));
}

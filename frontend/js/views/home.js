import { api } from '../api.js';
import { icon, inlineIcon } from '../icons.js';
import { BOOKING_STATUSES, STATUS_LABELS, badge, countUp, esc, fmtMoney, fmtTime, emptyState } from '../ui.js';
import { barList, columnChart, proportionBar } from '../charts.js';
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
                <span>${inlineIcon('clock', 12)} ${fmtTime(b.startTime)} – ${fmtTime(b.endTime)} · ${esc(b.locationName)}${staff ? ` · ${esc(b.memberName)}` : ''}</span>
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

    // ---- Datos para los gráficos
    const isoDay = (d) => { const x = new Date(d); x.setMinutes(x.getMinutes() - x.getTimezoneOffset()); return x.toISOString().slice(0, 10); };
    const todayStr = isoDay(now);
    const active = bookings.filter((b) => b.status === 'PENDING' || b.status === 'CONFIRMED');
    const week = Array.from({ length: 7 }, (_, i) => {
        const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i);
        const day = isoDay(d);
        const list = active.filter((b) => b.startTime.startsWith(day));
        const hours = list.reduce((s, b) => s + (new Date(b.endTime) - new Date(b.startTime)) / 3600000, 0);
        return {
            label: i === 0 ? 'Hoy' : d.toLocaleDateString('es-CO', { weekday: 'short' }).replace('.', ''),
            sublabel: String(d.getDate()),
            value: list.length,
            highlight: day === todayStr,
            tooltip: `${d.toLocaleDateString('es-CO', { weekday: 'long', day: 'numeric', month: 'short' })}: ${list.length} ${list.length === 1 ? 'reserva' : 'reservas'} · ${hours} h`,
        };
    });
    const statusParts = [
        { label: 'Pendientes', value: count('PENDING'), tone: 'warning' },
        { label: 'Confirmadas', value: count('CONFIRMED'), tone: 'info' },
        { label: 'Completadas', value: count('COMPLETED'), tone: 'primary' },
        { label: 'Canceladas', value: count('CANCELLED'), tone: 'danger' },
    ];
    const month = todayStr.slice(0, 7);
    const byRoom = new Map();
    bookings.filter((b) => b.status !== 'CANCELLED' && b.startTime.startsWith(month)).forEach((b) => {
        const h = (new Date(b.endTime) - new Date(b.startTime)) / 3600000;
        const prev = byRoom.get(b.roomId) || { label: b.roomName, sublabel: b.locationName, value: 0, n: 0 };
        prev.value += h; prev.n += 1;
        byRoom.set(b.roomId, prev);
    });
    const ranking = [...byRoom.values()].sort((a, b) => b.value - a.value).slice(0, 5)
        .map((r) => ({ ...r, display: `${r.value} h`, tooltip: `${r.label}: ${r.value} h en ${r.n} ${r.n === 1 ? 'reserva' : 'reservas'}` }));

    const weekCard = `
        <div class="card">
            <div class="card__header"><h3>${icon('calendar', 18)} ${staff ? 'Reservas activas' : 'Mis reservas'} · próximos 7 días</h3><a href="#/agenda">Ver agenda ${icon('arrowRight', 15)}</a></div>
            <div class="card__body">${columnChart(week, { emptyText: 'No hay reservas activas en los próximos 7 días' })}</div>
        </div>`;
    const statusCard = `
        <div class="card">
            <div class="card__header"><h3>${icon('filter', 18)} Reservas por estado</h3><span class="muted">${bookings.length} en total</span></div>
            <div class="card__body">${proportionBar(statusParts, { emptyText: 'Aún no hay reservas' })}</div>
        </div>`;
    const roomsCard = staff ? `
        <div class="card">
            <div class="card__header"><h3>${icon('door', 18)} Salas más usadas este mes</h3><span class="muted">horas reservadas</span></div>
            <div class="card__body">${barList(ranking, { emptyText: 'Sin reservas este mes' })}</div>
        </div>` : '';
    const upcomingCard = `
        <div class="card">
            <div class="card__header"><h3>${icon('clock', 18)} Próximas reservas</h3><a href="#/reservas">Ver todas ${icon('arrowRight', 15)}</a></div>
            ${timelineHtml(upcoming, staff)}
        </div>`;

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
                ${staff ? `<a class="btn" href="#/miembros?nuevo=1">${icon('users', 17)} Registrar miembro</a>` : `<a class="btn" href="#/consumo">${icon('gauge', 17)} Mi consumo</a>`}
            </div>
        </section>
        <div class="stats">${statCards}${billedCard}</div>
        ${consumption ? `
        <div class="card">
            <div class="card__header"><h3>${icon('gauge', 18)} Horas de mi plan este mes</h3><a href="#/consumo">Ver detalle ${icon('arrowRight', 15)}</a></div>
            <div class="card__body">${usageHtml(consumption)}</div>
        </div>` : ''}
        <div class="dash-grid">
            ${weekCard}
            ${statusCard}
            ${staff ? roomsCard : ''}
            <div class="${staff ? '' : 'dash-grid__full'}">${upcomingCard}</div>
        </div>`;

    ctx.view.querySelectorAll('[data-count]').forEach((el) => countUp(el, Number(el.dataset.count)));
    ctx.view.querySelectorAll('[data-money]').forEach((el) => countUp(el, Number(el.dataset.money), fmtMoney));
    bindDetailOpeners(ctx.view, session, () => renderHome(ctx));
}

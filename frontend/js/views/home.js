import { api } from '../api.js';
import { ROLE_LABELS, STATUS_LABELS, esc, fmtMoney, table } from '../ui.js';
import { bookingColumns, showBookingDetail } from './bookings.js';
import { consumptionHtml } from './consumption.js';

/** Panel de inicio: resumen según el rol. */
export async function renderHome(ctx) {
    const { session } = ctx;
    const staff = session.role !== 'MEMBER';
    ctx.setTitle(`Hola, ${session.username}`);
    ctx.setActions('<a class="btn btn--primary" href="#/nueva-reserva">+ Nueva reserva</a>');

    const bookings = await api.bookings(staff ? {} : { miembroId: session.memberId });
    const now = new Date();
    const upcoming = bookings
        .filter((b) => (b.status === 'PENDING' || b.status === 'CONFIRMED') && new Date(b.startTime) >= now)
        .sort((a, b) => a.startTime.localeCompare(b.startTime))
        .slice(0, 6);

    const count = (status) => bookings.filter((b) => b.status === status).length;
    const stats = ['PENDING', 'CONFIRMED', 'COMPLETED', 'CANCELLED'].map((s) => `
        <div class="card stat">
            <div class="stat__label">${STATUS_LABELS[s]}s</div>
            <div class="stat__value">${count(s)}</div>
        </div>`).join('');

    let extra = '';
    if (staff) {
        const billed = bookings.filter((b) => b.status !== 'CANCELLED' || Number(b.cancellationFee) > 0)
            .reduce((sum, b) => sum + Number(b.totalCost), 0);
        extra = `<div class="card stat"><div class="stat__label">Facturación total</div><div class="stat__value">${fmtMoney(billed)}</div><div class="stat__hint">reservas no canceladas + cargos</div></div>`;
    }

    let consumption = '';
    if (!staff && session.memberId) {
        const c = await api.consumption(session.memberId);
        consumption = `<div class="card"><div class="card__header"><h3>Mis horas este mes</h3><a href="#/consumo">Ver detalle</a></div>
            <div class="card__body form">${consumptionHtml(c)}</div></div>`;
    }

    ctx.view.innerHTML = `
        <div class="card card__body">
            <strong>${esc(ROLE_LABELS[session.role])}</strong>
            <span class="muted"> · ${staff ? 'Puedes gestionar miembros y todas las reservas.' : 'Puedes consultar disponibilidad y gestionar tus reservas.'}
            ${session.role === 'ADMIN' ? ' Eres el único rol que modifica los catálogos.' : ''}</span>
        </div>
        <div class="stats">${stats}${extra}</div>
        ${consumption}
        <div class="card">
            <div class="card__header"><h3>Próximas reservas</h3><a href="#/reservas">Ver todas</a></div>
            ${table(bookingColumns(session), upcoming, 'No hay reservas próximas')}
        </div>`;

    ctx.view.querySelectorAll('[data-detail]').forEach((b) => {
        b.onclick = () => showBookingDetail(Number(b.dataset.detail), session, () => renderHome(ctx));
    });
}

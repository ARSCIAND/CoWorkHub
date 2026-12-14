import { api } from '../api.js';
import { heroElement } from '../hero.js';
import { icon } from '../icons.js';
import { esc, fmtHours, openModal, skeleton, todayIso, toastError } from '../ui.js';

const currentMonth = () => todayIso().slice(0, 7);

const monthName = (ym) => {
    const [y, m] = ym.split('-').map(Number);
    return new Date(y, m - 1, 1).toLocaleDateString('es-CO', { month: 'long', year: 'numeric' });
};

/** Bloque principal de uso de horas: cifra grande, barra de progreso y mensaje que explica la situación. */
export function usageHtml(c) {
    const included = Number(c.includedHours);
    const used = Number(c.usedHours);
    const over = Number(c.overageHours) > 0;
    const pct = included > 0 ? Math.min(100, (used / included) * 100) : (used > 0 ? 100 : 0);
    const message = over
        ? `Superaste las horas del plan en ${fmtHours(c.overageHours)}. Las horas extra se cobran con el descuento de tu plan.`
        : Number(c.remainingHours) > 0
            ? `Te quedan ${fmtHours(c.remainingHours)} sin costo este mes.`
            : 'Usaste todas las horas incluidas. Las siguientes se cobran con descuento.';
    return `
        <div class="usage">
            <div class="usage__head">
                <div class="usage__big">${fmtHours(c.usedHours)} <small>de ${fmtHours(c.includedHours)} incluidas</small></div>
                <span class="muted">Plan ${esc(c.planName)} · ${Math.round(pct)} %</span>
            </div>
            <div class="progress" role="progressbar" aria-valuenow="${Math.round(pct)}" aria-valuemin="0" aria-valuemax="100">
                <div class="progress__bar ${over ? 'progress__bar--over' : ''}" style="--value:${pct}%"></div>
            </div>
            <div class="callout ${over ? 'callout--warning' : ''}">${icon(over ? 'alert' : 'info', 18)}<span>${esc(message)}</span></div>
        </div>`;
}

/** Usage block plus four small figures. */
export function consumptionHtml(c) {
    const items = [
        ['Incluidas', fmtHours(c.includedHours), 'star', 'tone-success'],
        ['Usadas', fmtHours(c.usedHours), 'clock', 'tone-info'],
        ['Restantes', fmtHours(c.remainingHours), 'gauge', 'tone-violet'],
        ['Excedentes', fmtHours(c.overageHours), 'alert', Number(c.overageHours) > 0 ? 'tone-danger' : 'tone-warning'],
    ];
    return `
        ${usageHtml(c)}
        <div class="stats">${items.map(([label, value, ic, tone]) => `
            <div class="card stat ${tone}">
                <span class="stat__icon">${icon(ic, 18)}</span>
                <div><div class="stat__label">${label}</div><div class="stat__value" style="font-size:1.25rem">${value}</div></div>
            </div>`).join('')}
        </div>
        <p class="muted">${esc(c.memberName)} · ${esc(monthName(c.month))} · ${esc(c.bookings)} reservas cuentan para este mes</p>`;
}

function bindMonthForm(root, memberId) {
    const input = root.querySelector('[name="mes"]');
    const out = root.querySelector('[data-out]');
    const load = async () => {
        out.innerHTML = skeleton(4);
        try {
            out.innerHTML = consumptionHtml(await api.consumption(memberId, input.value));
        } catch (error) {
            out.innerHTML = '';
            toastError(error);
        }
    };
    input.onchange = load;
    root.querySelectorAll('[data-shift]').forEach((b) => {
        b.onclick = () => {
            const [y, m] = input.value.split('-').map(Number);
            const d = new Date(y, m - 1 + Number(b.dataset.shift), 1);
            input.value = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
            load();
        };
    });
    return load();
}

const monthPicker = () => `
    <div style="display:flex;gap:.5rem;align-items:end;flex-wrap:wrap">
        <button class="btn btn--icon" type="button" data-shift="-1" aria-label="Mes anterior">${icon('arrowLeft', 17)}</button>
        <label class="field"><span>Mes</span><input type="month" name="mes" value="${currentMonth()}"></label>
        <button class="btn btn--icon" type="button" data-shift="1" aria-label="Mes siguiente">${icon('arrowRight', 17)}</button>
    </div>
    <div data-out class="form"></div>`;

/** Modal con el consumo de un miembro (para el personal). */
export function showConsumption(memberId, name) {
    openModal({
        title: `Consumo de ${name}`,
        wide: true,
        render(body) {
            body.innerHTML = monthPicker();
            bindMonthForm(body, memberId);
        },
    });
}

/** Vista "Mi consumo" para un MEMBER. */
export async function renderMyConsumption(ctx) {
    ctx.setTitle('Mi consumo de horas');
    const card = document.createElement('div');
    card.className = 'card card__body form';
    card.innerHTML = monthPicker();
    ctx.view.replaceChildren(heroElement('consumo'), card);
    await bindMonthForm(card, ctx.session.memberId);
}

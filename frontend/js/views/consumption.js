import { api } from '../api.js';
import { esc, fmtHours, openModal, todayIso, toastError } from '../ui.js';

const currentMonth = () => todayIso().slice(0, 7);

/** HTML con el consumo de horas: tarjetas y barra de progreso. */
export function consumptionHtml(c) {
    const included = Number(c.includedHours);
    const used = Number(c.usedHours);
    const pct = included > 0 ? Math.min(100, (used / included) * 100) : (used > 0 ? 100 : 0);
    const over = Number(c.overageHours) > 0;
    return `
        <div class="stats">
            <div class="card stat"><div class="stat__label">Incluidas</div><div class="stat__value">${fmtHours(c.includedHours)}</div><div class="stat__hint">Plan ${esc(c.planName)}</div></div>
            <div class="card stat"><div class="stat__label">Usadas</div><div class="stat__value">${fmtHours(c.usedHours)}</div><div class="stat__hint">${esc(c.bookings)} reservas</div></div>
            <div class="card stat"><div class="stat__label">Restantes</div><div class="stat__value">${fmtHours(c.remainingHours)}</div></div>
            <div class="card stat"><div class="stat__label">Excedentes</div><div class="stat__value" style="color:${over ? 'var(--danger)' : 'inherit'}">${fmtHours(c.overageHours)}</div><div class="stat__hint">se cobran con descuento</div></div>
        </div>
        <div>
            <div class="progress"><div class="progress__bar ${over ? 'progress__bar--over' : ''}" style="width:${pct}%"></div></div>
            <p class="muted">${esc(c.memberName)} · ${esc(c.month)} · ${Math.round(pct)} % de las horas del plan</p>
        </div>`;
}

function bindMonthForm(root, memberId) {
    const input = root.querySelector('[name="mes"]');
    const out = root.querySelector('[data-out]');
    const load = async () => {
        try {
            out.innerHTML = consumptionHtml(await api.consumption(memberId, input.value));
        } catch (error) {
            out.innerHTML = '';
            toastError(error);
        }
    };
    input.onchange = load;
    return load();
}

const monthPicker = () => `
    <div class="filters">
        <label class="field"><span>Mes</span><input type="month" name="mes" value="${currentMonth()}"></label>
    </div>
    <div data-out class="form"></div>`;

/** Modal con el consumo de un miembro (para empleados). */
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
    ctx.setActions('');
    const card = document.createElement('div');
    card.className = 'card card__body form';
    card.innerHTML = monthPicker();
    ctx.view.replaceChildren(card);
    await bindMonthForm(card, ctx.session.memberId);
}

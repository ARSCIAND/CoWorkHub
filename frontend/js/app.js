import { api, session } from './api.js';
import { ROLE_LABELS, esc, toastError } from './ui.js';
import { renderBookings } from './views/bookings.js';
import { renderCatalog } from './views/catalogs.js';
import { renderMyConsumption } from './views/consumption.js';
import { renderHome } from './views/home.js';
import { renderMembers } from './views/members.js';
import { renderNewBooking } from './views/newBooking.js';

const ALL = ['ADMIN', 'RECEPTIONIST', 'MEMBER'];
const STAFF = ['ADMIN', 'RECEPTIONIST'];

/** Rutas de la aplicación: cada una indica qué roles la ven en el menú. */
const ROUTES = [
    { section: 'General' },
    { path: 'inicio', label: 'Inicio', icon: '⌂', roles: ALL, render: renderHome },
    { path: 'reservas', label: 'Reservas', memberLabel: 'Mis reservas', icon: '▦', roles: ALL, render: renderBookings },
    { path: 'nueva-reserva', label: 'Nueva reserva', icon: '+', roles: ALL, render: renderNewBooking },
    { path: 'consumo', label: 'Mi consumo', icon: '◔', roles: ['MEMBER'], render: renderMyConsumption },
    { path: 'miembros', label: 'Miembros', icon: '☺', roles: STAFF, render: renderMembers },
    { section: 'Catálogos' },
    { path: 'sedes', label: 'Sedes', icon: '⌖', roles: ALL, render: (ctx) => renderCatalog('sedes', ctx) },
    { path: 'salas', label: 'Salas', icon: '▢', roles: ALL, render: (ctx) => renderCatalog('salas', ctx) },
    { path: 'equipamiento', label: 'Equipamiento', icon: '⚙', roles: ALL, render: (ctx) => renderCatalog('equipamientos', ctx) },
    { path: 'servicios', label: 'Servicios', icon: '☕', roles: ALL, render: (ctx) => renderCatalog('servicios-adicionales', ctx) },
    { path: 'planes', label: 'Planes', icon: '★', roles: ALL, render: (ctx) => renderCatalog('planes', ctx) },
];

const $ = (id) => document.getElementById(id);

function showLogin() {
    $('app-shell').hidden = true;
    $('login-screen').hidden = false;
    $('login-form').username.focus();
}

function buildNav(current) {
    const role = current.role;
    let html = '';
    let pendingSection = null;
    for (const route of ROUTES) {
        if (route.section) { pendingSection = route.section; continue; }
        if (!route.roles.includes(role)) continue;
        if (pendingSection) { html += `<div class="nav__section">${esc(pendingSection)}</div>`; pendingSection = null; }
        const label = role === 'MEMBER' && route.memberLabel ? route.memberLabel : route.label;
        html += `<a href="#/${route.path}" data-path="${route.path}"><span class="nav__icon">${route.icon}</span>${esc(label)}</a>`;
    }
    $('nav').innerHTML = html;
    $('user-name').textContent = current.username;
    $('user-role').textContent = ROLE_LABELS[role];
    $('sidebar-role').textContent = ROLE_LABELS[role];
    $('user-avatar').textContent = current.username.slice(0, 1);
}

async function route() {
    const current = session.get();
    if (!current) {
        showLogin();
        return;
    }
    $('login-screen').hidden = true;
    $('app-shell').hidden = false;

    const path = (window.location.hash.replace(/^#\/?/, '') || 'inicio').split('?')[0];
    const target = ROUTES.find((r) => r.path === path && r.roles.includes(current.role))
        || ROUTES.find((r) => r.path === 'inicio');
    document.querySelectorAll('#nav a').forEach((a) => a.classList.toggle('active', a.dataset.path === target.path));

    const view = $('view');
    const actions = $('view-actions');
    view.innerHTML = '<div class="empty">Cargando…</div>';
    actions.innerHTML = '';
    const ctx = {
        session: current,
        view,
        actions,
        setTitle: (t) => { $('view-title').textContent = t; document.title = `${t} · CoWorkHub`; },
        setActions: (html) => { actions.innerHTML = html; },
    };
    try {
        await target.render(ctx);
    } catch (error) {
        if (error.status !== 401) {
            view.innerHTML = `<div class="empty">${esc(error.message)}</div>`;
            toastError(error);
        }
    }
}

function start() {
    const current = session.get();
    if (current) buildNav(current);

    $('login-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        const form = e.target;
        const errorBox = $('login-error');
        errorBox.hidden = true;
        const button = form.querySelector('button[type="submit"]');
        button.disabled = true;
        try {
            const login = await api.login(form.username.value.trim(), form.password.value);
            const saved = session.set(login);
            form.reset();
            buildNav(saved);
            window.location.hash = '#/inicio';
            route();
        } catch (error) {
            errorBox.textContent = error.message;
            errorBox.hidden = false;
        } finally {
            button.disabled = false;
        }
    });

    document.querySelectorAll('[data-demo]').forEach((b) => {
        b.addEventListener('click', () => {
            const [user, pass] = b.dataset.demo.split(':');
            const form = $('login-form');
            form.username.value = user;
            form.password.value = pass;
            form.requestSubmit();
        });
    });

    $('logout-btn').addEventListener('click', () => {
        session.clear();
        window.location.hash = '';
        showLogin();
    });

    window.addEventListener('session-expired', () => {
        showLogin();
        const errorBox = $('login-error');
        errorBox.textContent = 'Tu sesión venció o el token no es válido. Inicia sesión de nuevo.';
        errorBox.hidden = false;
    });

    window.addEventListener('hashchange', route);
    route();
}

start();

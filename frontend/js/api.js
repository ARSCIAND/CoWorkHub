import { API_BASE } from './config.js';

const SESSION_KEY = 'coworkhub.session';

/** Sesión guardada en el navegador: token JWT, usuario, rol y memberId. */
export const session = {
    get() {
        try {
            const data = JSON.parse(localStorage.getItem(SESSION_KEY));
            if (!data || !data.token || Date.now() >= data.expiresAt) return null;
            return data;
        } catch {
            return null;
        }
    },
    set(login) {
        const data = {
            token: login.token,
            username: login.username,
            role: login.role,
            memberId: login.memberId,
            expiresAt: Date.now() + login.expiresIn * 1000,
        };
        localStorage.setItem(SESSION_KEY, JSON.stringify(data));
        return data;
    },
    clear() {
        localStorage.removeItem(SESSION_KEY);
    },
};

/** Error de la API con el cuerpo único {error, codigo, timestamp}. */
export class ApiError extends Error {
    constructor(status, body) {
        super(body?.error || `Error ${status}`);
        this.status = status;
        this.codigo = body?.codigo;
    }
}

/** Llama a la API con el token y convierte las respuestas de error en {@link ApiError}. */
export async function request(path, { method = 'GET', body, auth = true } = {}) {
    const headers = {};
    if (body !== undefined) headers['Content-Type'] = 'application/json';
    const current = session.get();
    if (auth && current) headers.Authorization = `Bearer ${current.token}`;

    let response;
    try {
        response = await fetch(API_BASE + path, {
            method,
            headers,
            body: body === undefined ? undefined : JSON.stringify(body),
        });
    } catch {
        throw new ApiError(0, {
            error: `No se pudo conectar con la API (${API_BASE}). ¿Está corriendo el backend?`,
            codigo: 'SIN_CONEXION',
        });
    }

    const text = await response.text();
    let data = null;
    if (text) {
        try {
            data = JSON.parse(text);
        } catch {
            data = { error: text };
        }
    }
    if (!response.ok) {
        if (response.status === 401 && auth) {
            session.clear();
            window.dispatchEvent(new CustomEvent('session-expired'));
        }
        throw new ApiError(response.status, data);
    }
    return data;
}

const qs = (params) => {
    const search = new URLSearchParams();
    Object.entries(params || {}).forEach(([key, value]) => {
        if (value !== undefined && value !== null && value !== '') search.append(key, value);
    });
    const str = search.toString();
    return str ? `?${str}` : '';
};

/** Endpoints de CoWorkHub. */
export const api = {
    login: (username, password) => request('/auth/login', { method: 'POST', body: { username, password }, auth: false }),
    profile: () => request('/auth/perfil'),

    list: (resource, params) => request(`/api/${resource}${qs(params)}`),
    get: (resource, id) => request(`/api/${resource}/${id}`),
    create: (resource, body) => request(`/api/${resource}`, { method: 'POST', body }),
    update: (resource, id, body) => request(`/api/${resource}/${id}`, { method: 'PUT', body }),
    remove: (resource, id) => request(`/api/${resource}/${id}`, { method: 'DELETE' }),

    suspendMember: (id) => request(`/api/miembros/${id}/suspender`, { method: 'PATCH' }),
    activateMember: (id) => request(`/api/miembros/${id}/activar`, { method: 'PATCH' }),
    consumption: (id, mes) => request(`/api/miembros/${id}/consumo${qs({ mes })}`),

    availability: (params) => request(`/api/disponibilidad${qs(params)}`),

    bookings: (params) => request(`/api/reservas${qs(params)}`),
    booking: (id) => request(`/api/reservas/${id}`),
    createBooking: (body) => request('/api/reservas', { method: 'POST', body }),
    addService: (id, serviceId, quantity) =>
        request(`/api/reservas/${id}/servicios`, { method: 'POST', body: { serviceId, quantity } }),
    removeService: (id, serviceId) => request(`/api/reservas/${id}/servicios/${serviceId}`, { method: 'DELETE' }),
    bookingAction: (id, action) => request(`/api/reservas/${id}/${action}`, { method: 'POST' }),
};

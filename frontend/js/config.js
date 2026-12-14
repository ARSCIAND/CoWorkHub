// URL base de la API. Se puede cambiar sin tocar el código con ?api=http://host:puerto (se recuerda en el navegador).
const fromQuery = new URLSearchParams(window.location.search).get('api');
if (fromQuery) {
    localStorage.setItem('coworkhub.api', fromQuery);
}

export const API_BASE = (localStorage.getItem('coworkhub.api') || 'http://localhost:8080').replace(/\/$/, '');

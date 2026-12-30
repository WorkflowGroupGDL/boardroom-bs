// assets/js/alumno-sesion.js
const DEFAULT_PROD_API_BASE_URL = 'https://boardroom-bs-api.onrender.com';
const DEFAULT_LOCAL_API_BASE_URL = 'http://localhost:3000';

window.BBS_API_BASE_URL =
  window.BBS_API_BASE_URL ||
  localStorage.getItem('bbs_api_base') ||
  (['localhost', '127.0.0.1'].includes(window.location.hostname)
    ? DEFAULT_LOCAL_API_BASE_URL
    : DEFAULT_PROD_API_BASE_URL);

function obtenerTokenAlumno() {
  return (
    localStorage.getItem('jwt_token') ||
    sessionStorage.getItem('jwt_token') ||
    localStorage.getItem('bbs_admin_jwt') ||
    sessionStorage.getItem('bbs_jwt') ||
    localStorage.getItem('bbs_jwt') ||
    sessionStorage.getItem('bbs_token') ||
    localStorage.getItem('bbs_token') ||
    localStorage.getItem('token') ||
    sessionStorage.getItem('token') ||
    null
  );
}

async function cargarSesionAlumno({ token, testPersonaId, testEmail } = {}) {
  const jwt = token || obtenerTokenAlumno();
  const headers = { Accept: 'application/json' };

  if (jwt) {
    headers.Authorization = `Bearer ${jwt}`;
  } else if (testPersonaId) {
    headers['x-test-persona-id'] = testPersonaId;
  } else if (testEmail) {
    headers['x-test-email'] = testEmail;
  }

  const baseUrl = String(window.BBS_API_BASE_URL || DEFAULT_PROD_API_BASE_URL).replace(/\/+$/, '');
  const url = `${baseUrl}/api/alumno/sesion`;
  const res = await fetch(url, { headers, cache: 'no-store' });
  const rawText = await res.text();

  let data;
  try {
    data = JSON.parse(rawText);
  } catch {
    throw new Error(`HTTP ${res.status} en ${url} no devolvió JSON: ${rawText.slice(0, 120)}`);
  }

  if (res.status === 401) {
    sessionStorage.removeItem('bbs_alumno_sesion');
    throw new Error(data.message || 'Sesión no autorizada. Inicia sesión nuevamente.');
  }

  if (!res.ok || data.ok === false || data.success === false) {
    throw new Error(data.error || data.message || `HTTP ${res.status}`);
  }

  sessionStorage.setItem('bbs_alumno_sesion', JSON.stringify(data));
  return data;
}

function obtenerSesionCacheada() {
  const raw = sessionStorage.getItem('bbs_alumno_sesion');
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    sessionStorage.removeItem('bbs_alumno_sesion');
    return null;
  }
}

function limpiarSesionAlumno() {
  sessionStorage.removeItem('bbs_alumno_sesion');
  sessionStorage.removeItem('jwt_token');
  sessionStorage.removeItem('bbs_jwt');
  sessionStorage.removeItem('bbs_token');
  sessionStorage.removeItem('token');
  localStorage.removeItem('jwt_token');
  localStorage.removeItem('bbs_admin_jwt');
  localStorage.removeItem('bbs_jwt');
  localStorage.removeItem('bbs_token');
  localStorage.removeItem('token');
}

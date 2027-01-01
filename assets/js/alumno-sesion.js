// assets/js/alumno-sesion.js
const DEFAULT_PROD_API_BASE_URL = 'https://boardroom-bs-api.onrender.com';
const DEFAULT_LOCAL_API_BASE_URL = 'http://localhost:3000';
const SESION_META_KEY = 'bbs_alumno_sesion_meta';
const SESION_TTL_MS = 2 * 60 * 1000; // 2 minutos

window.BBS_API_BASE_URL =
  window.BBS_API_BASE_URL ||
  localStorage.getItem('bbs_api_base') ||
  (['localhost', '127.0.0.1'].includes(window.location.hostname)
    ? DEFAULT_LOCAL_API_BASE_URL
    : DEFAULT_PROD_API_BASE_URL);

let sesionEnMemoria = null;
let sesionExpiraEn = 0;

function obtenerTokenAlumno() {
  const token =
    sessionStorage.getItem('jwt_token') ||
    localStorage.getItem('jwt_token') ||
    sessionStorage.getItem('bbs_jwt') ||
    localStorage.getItem('bbs_jwt') ||
    sessionStorage.getItem('bbs_token') ||
    localStorage.getItem('bbs_token') ||
    sessionStorage.getItem('token') ||
    localStorage.getItem('token') ||
    localStorage.getItem('bbs_admin_jwt') ||
    null;

  return token ? String(token).replace(/^Bearer\s+/i, '').trim() : null;
}

function construirMetaNoSensible(data) {
  const p = data?.persona || {};
  return {
    cachedAt: Date.now(),
    es_alumno: Boolean(data?.es_alumno),
    persona: {
      nombre: p.nombre || '',
      apellido_paterno: p.apellido_paterno || '',
      apellido_materno: p.apellido_materno || '',
      matricula: p.matricula || null,
      franquicia_nombre: p.franquicia_nombre || null,
      estatus_general: p.estatus_general || null,
    },
    resumen: data?.resumen || null,
  };
}

async function cargarSesionAlumno({ token } = {}) {
  const jwt = token || obtenerTokenAlumno();
  if (!jwt) {
    throw new Error('Sesión no autorizada. Inicia sesión nuevamente.');
  }

  const headers = {
    Accept: 'application/json',
    Authorization: `Bearer ${jwt}`,
  };

  const baseUrl = String(window.BBS_API_BASE_URL || DEFAULT_PROD_API_BASE_URL).replace(/\/+$/, '');
  const url = `${baseUrl}/api/alumno/sesion`;

  const res = await fetch(url, {
    headers,
    cache: 'no-store',
    credentials: 'omit',
  });

  const rawText = await res.text();
  let data;
  try {
    data = JSON.parse(rawText);
  } catch {
    throw new Error(`HTTP ${res.status} en ${url} no devolvió JSON: ${rawText.slice(0, 120)}`);
  }

  if (res.status === 401 || res.status === 403) {
    limpiarSesionAlumno();
    throw new Error(data.message || data.error || 'Sesión no autorizada. Inicia sesión nuevamente.');
  }

  if (!res.ok || data.ok === false || data.success === false) {
    throw new Error(data.error || data.message || `HTTP ${res.status}`);
  }

  sesionEnMemoria = data;
  sesionExpiraEn = Date.now() + SESION_TTL_MS;

  try {
    sessionStorage.setItem(SESION_META_KEY, JSON.stringify(construirMetaNoSensible(data)));
  } catch {
    // Ignorar errores de cuota o modo privado
  }

  return data;
}

function obtenerSesionCacheada() {
  if (sesionEnMemoria && Date.now() < sesionExpiraEn) {
    return sesionEnMemoria;
  }
  return null;
}

function obtenerMetaSesionCacheada() {
  const raw = sessionStorage.getItem(SESION_META_KEY);
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw);
    if (!parsed?.cachedAt || Date.now() - parsed.cachedAt > SESION_TTL_MS) {
      sessionStorage.removeItem(SESION_META_KEY);
      return null;
    }
    return parsed;
  } catch {
    sessionStorage.removeItem(SESION_META_KEY);
    return null;
  }
}

function limpiarSesionAlumno() {
  sesionEnMemoria = null;
  sesionExpiraEn = 0;

  const keys = [
    'bbs_alumno_sesion',
    SESION_META_KEY,
    'jwt_token',
    'bbs_jwt',
    'bbs_token',
    'token',
    'bbs_admin_jwt',
  ];

  keys.forEach((k) => {
    sessionStorage.removeItem(k);
    localStorage.removeItem(k);
  });
}

// Cambia esto a la URL pública de tu Render Web Service cuando esté desplegado:
// Ej: 'https://boardroom-api.onrender.com'
const API_BASE_URL = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1'
  ? 'http://localhost:3000'
  : 'https://boardroom-bs-api.onrender.com';

const REF_COOKIE_NAME = 'escuela_codigo_referido';
const REF_EXP_STORAGE_KEY = 'escuela_codigo_referido_exp';
const REF_DAYS = 8;

function setCookie(name, value, days) {
  const maxAge = days * 24 * 60 * 60;
  const secure = window.location.protocol === 'https:' ? '; Secure' : '';
  document.cookie = `${name}=${encodeURIComponent(value)}; max-age=${maxAge}; path=/; SameSite=Lax${secure}`;
}

function getCookie(name) {
  const match = document.cookie.match(new RegExp('(?:^|; )' + name + '=([^;]*)'));
  return match ? decodeURIComponent(match[1]) : null;
}

function deleteCookie(name) {
  const secure = window.location.protocol === 'https:' ? '; Secure' : '';
  document.cookie = `${name}=; max-age=0; path=/; SameSite=Lax${secure}`;
}

function getReferralSource() {
  const fromCookie = getCookie(REF_COOKIE_NAME);
  if (fromCookie) {
    return fromCookie;
  }

  try {
    const exp = Number(localStorage.getItem(REF_EXP_STORAGE_KEY) || 0);
    const fromStorage = localStorage.getItem(REF_COOKIE_NAME);
    if (fromStorage && (!exp || Date.now() < exp)) {
      return fromStorage;
    }
    if (exp && Date.now() >= exp) {
      localStorage.removeItem(REF_COOKIE_NAME);
      localStorage.removeItem(REF_EXP_STORAGE_KEY);
    }
  } catch (_) { }

  return null;
}

function captureReferralSource(days = REF_DAYS) {
  const params = new URLSearchParams(window.location.search);
  const utmSource = (params.get('utm_source') || '').trim();
  const expiresAt = Date.now() + days * 24 * 60 * 60 * 1000;

  if (utmSource) {
    setCookie(REF_COOKIE_NAME, utmSource, days);
    try {
      localStorage.setItem(REF_COOKIE_NAME, utmSource);
      localStorage.setItem(REF_EXP_STORAGE_KEY, String(expiresAt));
    } catch (_) { }
    return utmSource;
  }

  const existingCookie = getReferralSource();
  if (existingCookie) {
    setCookie(REF_COOKIE_NAME, existingCookie, days);
    try {
      localStorage.setItem(REF_COOKIE_NAME, existingCookie);
      localStorage.setItem(REF_EXP_STORAGE_KEY, String(expiresAt));
    } catch (_) { }
    return existingCookie;
  }

  return null;
}

function clearReferralSource() {
  deleteCookie(REF_COOKIE_NAME);
  try {
    localStorage.removeItem(REF_COOKIE_NAME);
    localStorage.removeItem(REF_EXP_STORAGE_KEY);
  } catch (_) { }
}

function getToken() { return localStorage.getItem('jwt_token'); }
function setToken(token) { localStorage.setItem('jwt_token', token); }
function removeToken() {
  localStorage.removeItem('jwt_token');
  localStorage.removeItem('user');
}

async function checkAuth() {
  const token = getToken();
  if (!token) return null;

  try {
    const res = await fetch(`${API_BASE_URL}/api/profile`, {
      method: 'GET',
      headers: { 'Authorization': `Bearer ${token}` }
    });

    if (!res.ok) throw new Error('Sesión no válida');
    const data = await res.json();
    return data.user;
  } catch (error) {
    removeToken();
    return null;
  }
}

async function requireAuth() {
  const user = await checkAuth();
  if (!user) {
    window.location.href = 'login.html';
    return null;
  }
  return user;
}

function logout() {
  removeToken();
  window.location.href = 'login.html';
}

const INACTIVITY_MINUTES = 15;
const INACTIVITY_MS = INACTIVITY_MINUTES * 60 * 1000;
const LAST_ACTIVITY_KEY = 'bbs_last_activity_at';

let inactivityTimerId = null;

function hasActiveSession() {
  return Boolean(typeof getToken === 'function' && getToken());
}

function handleInactivityLogout() {
  if (!hasActiveSession()) return;
  try {
    localStorage.removeItem(LAST_ACTIVITY_KEY);
  } catch (_) { }
  if (typeof logout === 'function') {
    logout();
  } else {
    removeToken();
    window.location.href = 'login.html';
  }
}

function resetInactivityTimer() {
  if (!hasActiveSession()) {
    if (inactivityTimerId) {
      clearTimeout(inactivityTimerId);
      inactivityTimerId = null;
    }
    return;
  }

  const now = Date.now();
  try {
    localStorage.setItem(LAST_ACTIVITY_KEY, String(now));
  } catch (_) { }

  if (inactivityTimerId) {
    clearTimeout(inactivityTimerId);
  }

  inactivityTimerId = setTimeout(handleInactivityLogout, INACTIVITY_MS);
}

function initInactivityWatcher() {
  if (!hasActiveSession()) return;

  // Verifica si ya expiró mientras la pestaña estuvo cerrada o en segundo plano
  try {
    const lastActivity = Number(localStorage.getItem(LAST_ACTIVITY_KEY) || 0);
    if (lastActivity && Date.now() - lastActivity >= INACTIVITY_MS) {
      handleInactivityLogout();
      return;
    }
  } catch (_) { }

  const events = ['mousemove', 'mousedown', 'keydown', 'scroll', 'touchstart', 'click'];
  events.forEach((evt) => {
    window.addEventListener(evt, resetInactivityTimer, { passive: true });
  });

  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) {
      try {
        const lastActivity = Number(localStorage.getItem(LAST_ACTIVITY_KEY) || 0);
        if (lastActivity && Date.now() - lastActivity >= INACTIVITY_MS) {
          handleInactivityLogout();
          return;
        }
      } catch (_) { }
      resetInactivityTimer();
    }
  });

  resetInactivityTimer();
}

async function renderAuthNavigation(userData = null) {
  const navContainer = document.getElementById('auth-nav-container');
  if (!navContainer) return;

  const user = userData !== null ? userData : await checkAuth();

  if (user) {
    const displayName =
      user.firstname ||
      user.nombre ||
      (user.email ? user.email.split('@')[0] : 'Mi Cuenta');

    navContainer.innerHTML = `
      <span class="d-inline-flex align-items-center gap-2">
        <a href="dashboard.html" target="_self" class="text-white fw-bold text-decoration-none">
          <i class="fa fa-user-circle"></i>&nbsp;&nbsp; ${displayName}
        </a>
        <a href="#" onclick="event.preventDefault(); logout();" class="text-white ms-2 text-decoration-none" title="Cerrar Sesión">
          <i class="fa fa-sign-out-alt"></i>&nbsp;&nbsp; Salir
        </a>
      </span>
    `;
    navContainer.style.display = 'inline-block';
  } else {
    navContainer.innerHTML = `
      <a href="login.html" target="_self" class="text-white text-decoration-none">
        <i class="fa fa-lock"></i> Iniciar Sesión | 
      </a>
      <a href="register.html" target="_self" class="text-white text-decoration-none">
        <i class="fa fa-key"></i> Registro
      </a>
    `;
    navContainer.style.display = 'inline-block';
  }
}

async function sendWithReferral(endpoint, { method = 'POST', body = {}, extraHeaders = {} } = {}) {
  const utmSource = getReferralSource();
  const token = getToken();

  const payload = {
    ...body,
    utm_source: body.utm_source ?? utmSource ?? null,
    codigo_referido: body.codigo_referido ?? utmSource ?? null,
  };

  const headers = {
    'Content-Type': 'application/json',
    ...extraHeaders,
  };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  if (utmSource) {
    headers['X-Referral-Source'] = utmSource;
  }

  const url = endpoint.startsWith('http')
    ? endpoint
    : `${API_BASE_URL}${endpoint.startsWith('/') ? '' : '/'}${endpoint}`;

  const res = await fetch(url, {
    method,
    headers,
    body: JSON.stringify(payload),
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.message || data.error || `Error HTTP ${res.status}`);
  }

  return data;
}

app.get('/api/wakeup', async (req, res) => {
  try {
    await pool.query('SELECT 1');
    res.status(200).json({ status: 'awake', timestamp: Date.now() });
  } catch (error) {
    // Incluso si falla el primer intento por timeout al despertar, el motor ya recibió la señal
    console.warn('Despertando PostgreSQL...', error.message);
    res.status(503).json({ status: 'waking_up' });
  }
});

const WAKEUP_KEY = 'bbs_db_wakeup_at';
const WAKEUP_COOLDOWN_MS = 5 * 60 * 1000; // 5 minutos

function wakeUpBackend() {
  try {
    const lastPing = Number(sessionStorage.getItem(WAKEUP_KEY) || 0);
    if (lastPing && Date.now() - lastPing < WAKEUP_COOLDOWN_MS) {
      return; // Ya se envió señal recientemente en esta sesión
    }
    sessionStorage.setItem(WAKEUP_KEY, String(Date.now()));
  } catch (_) {}

  // Petición en segundo plano (no bloquea la carga de la página)
  // Usa la misma variable API_URL que ya tengas definida en tus scripts
  const baseUrl = typeof API_URL !== 'undefined' ? API_URL : 'https://tu-backend.onrender.com';

  fetch(`${baseUrl}/api/wakeup`, {
    method: 'GET',
    keepalive: true
  }).catch(() => {
    // Silenciamos errores de red para no afectar la experiencia del visitante
  });
}

window.API_BASE_URL = API_BASE_URL;
window.getToken = getToken;
window.setToken = setToken;
window.removeToken = removeToken;
window.checkAuth = checkAuth;
window.requireAuth = requireAuth;
window.logout = logout;
window.captureReferralSource = captureReferralSource;
window.getReferralSource = getReferralSource;
window.clearReferralSource = clearReferralSource;
window.sendWithReferral = sendWithReferral;

// EJECUCIÓN AUTOMÁTICA AL CARGAR CUALQUIER PÁGINA
document.addEventListener('DOMContentLoaded', () => {
  captureReferralSource(REF_DAYS);
  renderAuthNavigation();
  initInactivityWatcher();
  wakeUpBackend();
});
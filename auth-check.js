// Cambia esto a la URL pública de tu Render Web Service cuando esté desplegado:
// Ej: 'https://boardroom-api.onrender.com'
const API_BASE_URL = ['localhost', '127.0.0.1'].includes(window.location.hostname)
  ? 'http://localhost:3000'
  : 'https://boardroom-bs-api.onrender.com';

const REF_COOKIE_NAME = 'escuela_codigo_referido';
const REF_EXP_STORAGE_KEY = 'escuela_codigo_referido_exp';
const UTM_STORAGE_KEY = 'bbs_utm_data';
const REF_DAYS = 30;

const REF_PARAM_KEYS = ['codigo_referido', 'ref', 'affiliate_id', 'alianza'];
const UTM_PARAM_KEYS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content'];

function escapeHtmlAuth(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

// =======================================================
// ALIANZAS / REFERENCIADOS
// =======================================================

function getCookieDomainAttr() {
  const host = window.location.hostname;
  if (host === 'boardroom-business.school' || host.endsWith('.boardroom-business.school')) {
    return '; domain=.boardroom-business.school';
  }
  return '';
}

function setCookie(name, value, days = REF_DAYS) {
  const maxAge = days * 24 * 60 * 60;
  const secure = window.location.protocol === 'https:' ? '; Secure' : '';
  const domain = getCookieDomainAttr();
  document.cookie = `${name}=${encodeURIComponent(value)}; max-age=${maxAge}; path=/${domain}; SameSite=Lax${secure}`;
}

function getCookie(name) {
  const match = document.cookie.match(new RegExp('(?:^|; )' + name + '=([^;]*)'));
  return match ? decodeURIComponent(match[1]) : null;
}

function deleteCookie(name) {
  const secure = window.location.protocol === 'https:' ? '; Secure' : '';
  const domain = getCookieDomainAttr();
  document.cookie = `${name}=; max-age=0; path=/${domain}; SameSite=Lax${secure}`;
}

function readUtmStorage() {
  try {
    const raw = localStorage.getItem(UTM_STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch (_) {
    return null;
  }
}

function getUtmData() {
  const stored = readUtmStorage() || {};
  const fallbackSource = getCookie('utm_source') || getReferralSource() || null;
  return {
    utm_source: stored.utm_source || fallbackSource,
    utm_medium: stored.utm_medium || null,
    utm_campaign: stored.utm_campaign || null,
    utm_term: stored.utm_term || null,
    utm_content: stored.utm_content || null,
    landing_page: stored.landing_page || null,
    captured_at: stored.captured_at || null
  };
}

function getReferralSource() {
  let storageValue = null;
  let storageExp = 0;

  try {
    storageExp = Number(localStorage.getItem(REF_EXP_STORAGE_KEY) || 0);
    storageValue = localStorage.getItem(REF_COOKIE_NAME);

    if (storageExp && Date.now() >= storageExp) {
      localStorage.removeItem(REF_COOKIE_NAME);
      localStorage.removeItem(REF_EXP_STORAGE_KEY);
      localStorage.removeItem(UTM_STORAGE_KEY);
      storageValue = null;
    } else if (storageValue) {
      return storageValue.trim();
    }
  } catch (_) { }

  const fromCookie = getCookie(REF_COOKIE_NAME);
  return fromCookie ? fromCookie.trim() : null;
}

function captureReferralSource(days = REF_DAYS) {
  const params = new URLSearchParams(window.location.search);

  const paramRef = REF_PARAM_KEYS
    .map((k) => (params.get(k) || '').trim())
    .find(Boolean) || '';

  const incomingUtm = {};
  UTM_PARAM_KEYS.forEach((k) => {
    const v = (params.get(k) || '').trim();
    if (v) incomingUtm[k] = v;
  });

  const existingRef = getReferralSource();
  const existingUtm = readUtmStorage();
  const now = Date.now();
  const expiresAt = now + days * 24 * 60 * 60 * 1000;

  // First-Touch: si ya existe un código vigente, NO se sobrescribe
  if (existingRef) {
    if (!getCookie(REF_COOKIE_NAME)) {
      let remainingDays = days;
      try {
        const exp = Number(localStorage.getItem(REF_EXP_STORAGE_KEY) || 0);
        if (exp > now) {
          remainingDays = Math.max(1, Math.ceil((exp - now) / 86400000));
        }
      } catch (_) { }
      setCookie(REF_COOKIE_NAME, existingRef, remainingDays);
    }
    return existingRef;
  }

  const finalRef = paramRef || incomingUtm.utm_source || '';
  if (!finalRef) {
    return null;
  }

  setCookie(REF_COOKIE_NAME, finalRef, days);
  if (incomingUtm.utm_source) {
    setCookie('utm_source', incomingUtm.utm_source, days);
  }

  const utmRecord = {
    utm_source: existingUtm?.utm_source || incomingUtm.utm_source || finalRef,
    utm_medium: existingUtm?.utm_medium || incomingUtm.utm_medium || null,
    utm_campaign: existingUtm?.utm_campaign || incomingUtm.utm_campaign || null,
    utm_term: existingUtm?.utm_term || incomingUtm.utm_term || null,
    utm_content: existingUtm?.utm_content || incomingUtm.utm_content || null,
    landing_page: existingUtm?.landing_page || window.location.href,
    captured_at: existingUtm?.captured_at || new Date(now).toISOString()
  };

  try {
    localStorage.setItem(REF_COOKIE_NAME, finalRef);
    localStorage.setItem(REF_EXP_STORAGE_KEY, String(expiresAt));
    localStorage.setItem(UTM_STORAGE_KEY, JSON.stringify(utmRecord));
  } catch (_) { }

  return finalRef;
}

function clearReferralSource() {
  deleteCookie(REF_COOKIE_NAME);
  deleteCookie('utm_source');
  try {
    localStorage.removeItem(REF_COOKIE_NAME);
    localStorage.removeItem(REF_EXP_STORAGE_KEY);
    localStorage.removeItem(UTM_STORAGE_KEY);
  } catch (_) { }
}

function propagarReferidoEnEnlaces() {
  const ref = typeof window.getReferralSource === 'function' ? window.getReferralSource() : null;
  const utm = typeof window.getUtmData === 'function' ? window.getUtmData() : {};
  const utmSource = utm.utm_source || ref;
  if (!ref && !utmSource) return;

  document.querySelectorAll('a[href]').forEach((a) => {
    const rawHref = a.getAttribute('href');
    if (!rawHref || rawHref.startsWith('#') || rawHref.startsWith('mailto:') || rawHref.startsWith('tel:')) return;

    let url;
    try {
      url = new URL(rawHref, window.location.origin);
    } catch (_) {
      return;
    }

    if (url.origin !== window.location.origin) return;

    if (ref && !url.searchParams.get('codigo_referido') && !url.searchParams.get('ref')) {
      url.searchParams.set('codigo_referido', ref);
    }
    if (utmSource && !url.searchParams.get('utm_source')) {
      url.searchParams.set('utm_source', utmSource);
    }

    a.setAttribute('href', url.pathname + url.search + url.hash);
  });
}

const SESION_REF_KEY = 'bbs_sesion_codigo_referido';
const SESION_UTM_KEY = 'bbs_sesion_utm_source';

window.BBS_CODIGO_REFERIDO = null;
window.BBS_UTM_SOURCE = null;

function hidratarVariablesSesion() {
  const params = new URLSearchParams(window.location.search);

  const codigoUrl = (
    params.get('codigo_referido') ||
    params.get('ref') ||
    params.get('alianza') ||
    ''
  ).trim();

  const utmUrl = (params.get('utm_source') || '').trim();

  let codigoGuardado = null;
  let utmGuardado = null;
  try {
    codigoGuardado = sessionStorage.getItem(SESION_REF_KEY);
    utmGuardado = sessionStorage.getItem(SESION_UTM_KEY);
  } catch (_) {}

  const cookieRef = typeof getReferralSource === 'function' ? getReferralSource() : null;
  const cookieUtm = typeof getCookie === 'function' ? getCookie('utm_source') : null;

  const codigoFinal = (codigoGuardado || codigoUrl || cookieRef || utmUrl || '').trim() || null;
  const utmFinal = (utmGuardado || utmUrl || cookieUtm || codigoFinal || '').trim() || null;

  window.BBS_CODIGO_REFERIDO = codigoFinal;
  window.BBS_UTM_SOURCE = utmFinal;

  try {
    if (codigoFinal) sessionStorage.setItem(SESION_REF_KEY, codigoFinal);
    if (utmFinal) sessionStorage.setItem(SESION_UTM_KEY, utmFinal);
  } catch (_) {}

  return {
    codigo_referido: codigoFinal,
    utm_source: utmFinal
  };
}

function getSesionReferido() {
  if (window.BBS_CODIGO_REFERIDO || window.BBS_UTM_SOURCE) {
    return {
      codigo_referido: window.BBS_CODIGO_REFERIDO || null,
      utm_source: window.BBS_UTM_SOURCE || null
    };
  }
  return hidratarVariablesSesion();
}

window.getSesionReferido = getSesionReferido;
hidratarVariablesSesion();

function getToken() {
  try {
    return localStorage.getItem('jwt_token') || '';
  } catch (_) {
    return '';
  }
}

function setToken(token) {
  try {
    if (token) {
      localStorage.setItem('jwt_token', String(token).trim());
    } else {
      localStorage.removeItem('jwt_token');
    }
  } catch (_) { }
}

function getStoredUser() {
  try {
    const raw = localStorage.getItem('user');
    return raw ? JSON.parse(raw) : null;
  } catch (_) {
    return null;
  }
}

function setStoredUser(user) {
  try {
    if (user) {
      localStorage.setItem('user', JSON.stringify(user));
    } else {
      localStorage.removeItem('user');
    }
  } catch (_) { }
}

function removeToken() {
  try {
    localStorage.removeItem('jwt_token');
    localStorage.removeItem('user');
  } catch (_) { }
}

// =======================================================
// ADMINISTRACIÓN (SUPERADMIN / MATRIZ)
// =======================================================

const ADMIN_TOKEN_KEY = 'bbs_admin_jwt';
const ADMIN_HEADER_KEY = 'bbs_admin_token_fallback';

function getSessionToken() {
  try {
    return sessionStorage.getItem(ADMIN_TOKEN_KEY) || getToken() || '';
  } catch (_) {
    return getToken() || '';
  }
}

function setSessionToken(token) {
  try {
    if (token) {
      sessionStorage.setItem(ADMIN_TOKEN_KEY, String(token).trim());
    } else {
      sessionStorage.removeItem(ADMIN_TOKEN_KEY);
    }
  } catch (_) { }
}

function getAdminFallbackToken() {
  try {
    return sessionStorage.getItem(ADMIN_HEADER_KEY) || '';
  } catch (_) {
    return '';
  }
}

function setAdminFallbackToken(token) {
  try {
    if (token) {
      sessionStorage.setItem(ADMIN_HEADER_KEY, String(token).trim());
    } else {
      sessionStorage.removeItem(ADMIN_HEADER_KEY);
    }
  } catch (_) { }
}

function clearAdminSession() {
  setSessionToken('');
  setAdminFallbackToken('');
}

function triggerAdminLoginPrompt(message = 'Tu sesión expiró. Vuelve a iniciar sesión.') {
  if (typeof window.mostrarModalLogin === 'function') {
    window.mostrarModalLogin(message);
    return;
  }
  window.dispatchEvent(new CustomEvent('bbs:session-expired', { detail: { message } }));
}

async function loginAdmin(email, password) {
  const res = await fetch(`${API_BASE_URL}/api/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.token) {
    throw new Error(data.message || data.error || 'No se pudo iniciar sesión');
  }
  setSessionToken(data.token);
  setToken(data.token);
  if (data.user) {
    setStoredUser(data.user);
    window.__BBS_USER__ = data.user;
  }
  return data.user;
}

async function adminFetch(path, options = {}) {
  const headers = new Headers(options.headers || {});
  const jwtToken = getSessionToken();
  const fallbackAdminToken = getAdminFallbackToken();

  if (jwtToken) {
    headers.set('Authorization', `Bearer ${jwtToken}`);
  } else if (fallbackAdminToken) {
    headers.set('x-admin-token', fallbackAdminToken);
  }

  const url = String(path).startsWith('http')
    ? path
    : `${API_BASE_URL}${String(path).startsWith('/') ? '' : '/'}${path}`;

  const res = await fetch(url, { ...options, headers });

  if (res.status === 401) {
    removeToken();
    clearAdminSession();
    triggerAdminLoginPrompt('Tu sesión expiró. Vuelve a iniciar sesión.');
    throw new Error('Sesión expirada');
  }

  return res;
}

// =======================================================
// SESSION STATE
// =======================================================

function clearAllSessions() {
  removeToken();
  clearAdminSession();
  window.__BBS_USER__ = null;

  const extraKeys = [
    'bbs_alumno_sesion',
    'bbs_alumno_sesion_meta',
    'bbs_sesion_codigo_referido',
    'bbs_sesion_utm_source',
    'bbs_last_activity_at',
    'bbs_db_wakeup_at',
    'bbs_jwt',
    'bbs_token',
    'token',
  ];

  extraKeys.forEach((key) => {
    try { sessionStorage.removeItem(key); } catch (_) { }
    try { localStorage.removeItem(key); } catch (_) { }
  });
}

async function checkAuth({ clearOnUnauthorized = true } = {}) {
  const token = getSessionToken();
  if (!token) return null;

  const cachedUser = getStoredUser();

  try {
    const res = await fetch(`${API_BASE_URL}/api/profile`, {
      method: 'GET',
      headers: { Authorization: `Bearer ${token}` },
      cache: 'no-store',
    });

    if (res.status === 401) {
      if (clearOnUnauthorized) {
        clearAllSessions();
      }
      return null;
    }

    // 403 u otro error transitorio NO debe destruir la sesión del alumno
    if (!res.ok) {
      return cachedUser || window.__BBS_USER__ || null;
    }

    const data = await res.json().catch(() => null);
    if (data?.user) {
      setStoredUser(data.user);
      window.__BBS_USER__ = data.user;
      return data.user;
    }

    return cachedUser || window.__BBS_USER__ || null;
  } catch (_) {
    // Error de red / CORS / cold start: conserva sesión local para evitar logout en cascada
    return cachedUser || window.__BBS_USER__ || null;
  }
}

async function requireAuth() {
  const token = getSessionToken();
  if (!token) {
    window.location.replace('login.html');
    return null;
  }

  const user = await checkAuth({ clearOnUnauthorized: true });
  if (!user && !getSessionToken()) {
    window.location.replace('login.html');
    return null;
  }

  return user || getStoredUser();
}

function logout() {
  clearAllSessions();
  window.location.replace('login.html');
}

const INACTIVITY_MINUTES = 15;
const INACTIVITY_MS = INACTIVITY_MINUTES * 60 * 1000;
const LAST_ACTIVITY_KEY = 'bbs_last_activity_at';

let inactivityTimerId = null;

function hasActiveSession() {
  return Boolean(getSessionToken());
}

function handleInactivityLogout() {
  if (!hasActiveSession()) return;
  try {
    localStorage.removeItem(LAST_ACTIVITY_KEY);
  } catch (_) { }
  logout();
}

// =======================================================
// FRANQUICIAS / REFERENCIAS
// =======================================================
(function (global) {
  const STORAGE_KEY = 'bbs_ref_attribution_v1';
  const API_BASE = global.BBS_API_BASE || API_BASE_URL;

  function readTokenFromUrl() {
    const params = new URLSearchParams(global.location.search);
    const token = params.get('ref_token');
    const status = params.get('ref_status');

    if (token || status) {
      params.delete('ref_token');
      params.delete('ref_status');
      const nextQuery = params.toString();
      const cleanUrl =
        global.location.pathname + (nextQuery ? `?${nextQuery}` : '') + global.location.hash;
      global.history.replaceState({}, '', cleanUrl);
    }

    return { token: token ? token.trim() : null, status };
  }

  function loadStoredAttribution() {
    try {
      const raw = global.sessionStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (!parsed?.token || !parsed?.expiresAt || Date.now() > parsed.expiresAt) {
        global.sessionStorage.removeItem(STORAGE_KEY);
        return null;
      }
      return parsed;
    } catch {
      return null;
    }
  }

  function saveAttribution(token, data) {
    try {
      const record = {
        token,
        nombre: data?.nombre || '',
        slug: data?.slug || '',
        codigo_referido: data?.codigo_referido || '',
        expiresAt: Date.now() + 24 * 60 * 60 * 1000,
      };
      global.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(record));
      return record;
    } catch {
      return null;
    }
  }

  async function resolveToken(token) {
    const res = await fetch(`${API_BASE}/api/atribucion/resolver`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ref_token: token }),
    });
    if (!res.ok) return null;
    const json = await res.json();
    if (!json?.ok || !json?.valid) return null;
    return json.data;
  }

  function renderBadge(record, status) {
    const target = document.querySelector('[data-franquicia-badge]');
    if (!target) return;

    if (record?.nombre) {
      target.textContent = `Sede asignada: ${record.nombre} (${record.codigo_referido})`;
      target.hidden = false;
      return;
    }

    if (status === 'invalid') {
      target.textContent = 'El código de referido no está activo; tu registro continuará con matriz.';
      target.hidden = false;
    }
  }

  async function initAttribution() {
    const { token, status } = readTokenFromUrl();
    let current = loadStoredAttribution();

    if (token) {
      const data = await resolveToken(token);
      if (data) {
        current = saveAttribution(token, data);
      }
    }

    renderBadge(current, status);
    global.dispatchEvent(new CustomEvent('bbs:attribution-ready', { detail: current }));
    return current;
  }

  function getAttributionPayload() {
    const current = loadStoredAttribution();
    if (!current?.token) return {};
    return {
      ref_token: current.token,
      codigo_referido: current.codigo_referido || undefined,
      franquicia_slug: current.slug || undefined,
    };
  }

  global.BBSAttribution = {
    init: initAttribution,
    getPayload: getAttributionPayload,
    clear() {
      try {
        global.sessionStorage.removeItem(STORAGE_KEY);
      } catch {
        // ignorar
      }
    },
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initAttribution);
  } else {
    initAttribution();
  }
})(window);

// =======================================================
// API HEALTH CHECKS & DATABASE HEALTH
// =======================================================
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

  try {
    const rawLast = localStorage.getItem(LAST_ACTIVITY_KEY);
    if (rawLast) {
      const lastActivity = Number(rawLast);
      if (lastActivity && Date.now() - lastActivity >= INACTIVITY_MS) {
        // Refresca marca al montar si el usuario acaba de entrar; evita logout fantasma
        localStorage.setItem(LAST_ACTIVITY_KEY, String(Date.now()));
      }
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

  const user = userData !== null ? userData : await checkAuth({ clearOnUnauthorized: false });

  if (user) {
    const rawName =
      user.firstname ||
      user.nombre ||
      (user.email ? user.email.split('@')[0] : 'Mi Cuenta');

    const safeDisplayName = String(rawName ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');

    navContainer.innerHTML = `
      <span class="d-inline-flex align-items-center gap-2">
        <a href="dashboard.html" target="_self" class="text-white fw-bold text-decoration-none">
          <i class="fa fa-user-circle"></i>&nbsp;&nbsp; ${safeDisplayName}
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
  const referralCode = getReferralSource();
  const utm = getUtmData();
  const token = getSessionToken();

  const payload = {
    ...body,
    utm_source: body.utm_source ?? utm.utm_source ?? referralCode ?? null,
    utm_medium: body.utm_medium ?? utm.utm_medium ?? null,
    utm_campaign: body.utm_campaign ?? utm.utm_campaign ?? null,
    utm_term: body.utm_term ?? utm.utm_term ?? null,
    utm_content: body.utm_content ?? utm.utm_content ?? null,
    codigo_referido: body.codigo_referido ?? referralCode ?? null,
  };

  const headers = {
    'Content-Type': 'application/json',
    ...extraHeaders,
  };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  if (referralCode) {
    headers['X-Referral-Source'] = referralCode;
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

const WAKEUP_KEY = 'bbs_db_wakeup_at';
const WAKEUP_COOLDOWN_MS = 5 * 60 * 1000; // 5 minutos

function wakeUpBackend() {
  try {
    const lastPing = Number(sessionStorage.getItem(WAKEUP_KEY) || 0);
    if (lastPing && Date.now() - lastPing < WAKEUP_COOLDOWN_MS) {
      return;
    }
    sessionStorage.setItem(WAKEUP_KEY, String(Date.now()));
  } catch (_) { }

  const baseUrl = (typeof API_BASE_URL !== 'undefined' && API_BASE_URL)
    ? API_BASE_URL
    : 'https://boardroom-bs-api.onrender.com';

  fetch(`${baseUrl}/api/wakeup`, {
    method: 'GET',
    keepalive: true
  }).catch(() => { });
}

async function loadCurrentSession() {
  const token = getSessionToken();
  if (!token) {
    window.location.replace('login.html');
    return null;
  }

  const user = await checkAuth({ clearOnUnauthorized: true });
  if (!user && !getSessionToken()) {
    window.location.replace('login.html');
    return null;
  }

  return user || getStoredUser();
}

window.API_BASE_URL = API_BASE_URL;
window.getToken = getToken;
window.setToken = setToken;
window.removeToken = removeToken;
window.getSessionToken = getSessionToken;
window.setSessionToken = setSessionToken;
window.getAdminFallbackToken = getAdminFallbackToken;
window.setAdminFallbackToken = setAdminFallbackToken;
window.clearAdminSession = clearAdminSession;
window.loginAdmin = loginAdmin;
window.adminFetch = adminFetch;
window.checkAuth = checkAuth;
window.requireAuth = requireAuth;
window.loadCurrentSession = loadCurrentSession;
window.logout = logout;
window.captureReferralSource = captureReferralSource;
window.getReferralSource = getReferralSource;
window.getUtmData = getUtmData;
window.clearReferralSource = clearReferralSource;
window.sendWithReferral = sendWithReferral;
window.renderAuthNavigation = renderAuthNavigation;

// Captura inmediata en cuanto carga el script en cualquier página
captureReferralSource(REF_DAYS);

document.addEventListener('DOMContentLoaded', () => {
  captureReferralSource(REF_DAYS);
  renderAuthNavigation();
  initInactivityWatcher();
  wakeUpBackend();
});

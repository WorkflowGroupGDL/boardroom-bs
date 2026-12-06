const REF_KEY = 'escuela_codigo_referido';
const EXP_KEY = 'escuela_codigo_referido_exp';

export function capturarReferido(diasVigencia = 90) {
  const params = new URLSearchParams(window.location.search);
  const codigo =
    params.get('ref') ||
    params.get('codigo_referido') ||
    params.get('affiliate_id') ||
    params.get('utm_source') ||
    '';

  const limpio = codigo.trim();
  if (!limpio) {
    return obtenerReferido();
  }

  const expira = Date.now() + diasVigencia * 24 * 60 * 60 * 1000;
  try {
    localStorage.setItem(REF_KEY, limpio);
    localStorage.setItem(EXP_KEY, String(expira));
  } catch (_) {}

  document.cookie = `${REF_KEY}=${encodeURIComponent(limpio)}; max-age=${diasVigencia * 86400}; path=/; SameSite=Lax`;
  return limpio;
}

export function obtenerReferido() {
  try {
    const exp = Number(localStorage.getItem(EXP_KEY) || 0);
    const val = localStorage.getItem(REF_KEY);
    if (val && (!exp || Date.now() < exp)) {
      return val;
    }
  } catch (_) {}

  const match = document.cookie.match(new RegExp('(?:^|; )' + REF_KEY + '=([^;]*)'));
  return match ? decodeURIComponent(match[1]) : null;
}

export function limpiarReferido() {
  try {
    localStorage.removeItem(REF_KEY);
    localStorage.removeItem(EXP_KEY);
  } catch (_) {}
  document.cookie = `${REF_KEY}=; max-age=0; path=/; SameSite=Lax`;
}
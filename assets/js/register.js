const REGISTRO_API_URL =
  typeof API_BASE_URL === 'string' && API_BASE_URL
    ? API_BASE_URL
    : 'https://boardroom-bs-api.onrender.com';

const REF_COOKIE_NAME = 'escuela_codigo_referido';
const REF_EXP_STORAGE_KEY = 'escuela_codigo_referido_exp';

function obtenerReferenciaRegistro() {
  if (typeof window.getReferralSource === 'function') {
    const ref = window.getReferralSource();
    if (ref && String(ref).trim()) return String(ref).trim();
  }

  const params = new URLSearchParams(window.location.search);
  const fromQuery = (
    params.get('utm_source') ||
    params.get('ref') ||
    params.get('codigo_referido') ||
    ''
  ).trim();
  if (fromQuery) return fromQuery;

  const match = document.cookie.match(new RegExp('(?:^|; )' + REF_COOKIE_NAME + '=([^;]*)'));
  if (match && match[1]) {
    try {
      return decodeURIComponent(match[1]).trim();
    } catch (_) {
      return match[1].trim();
    }
  }

  try {
    const exp = Number(localStorage.getItem(REF_EXP_STORAGE_KEY) || 0);
    const val = localStorage.getItem(REF_COOKIE_NAME);
    if (val && (!exp || Date.now() < exp)) {
      return val.trim();
    }
  } catch (_) {}

  return null;
}

function sincronizarFieldOfStudyDesdeCiclo() {
  const cicloSelect = document.getElementById('inputCicloEscolar');
  const fieldOfStudyInput = document.getElementById('inputFieldOfStudy');
  if (!cicloSelect || !fieldOfStudyInput) return;

  const selectedOption = cicloSelect.options[cicloSelect.selectedIndex];
  const valorCiclo =
    selectedOption?.dataset.nombreCiclo ||
    selectedOption?.textContent?.trim() ||
    '';

  fieldOfStudyInput.value = valorCiclo;
}

async function cargarCatalogosRegistro() {
  const planSelect = document.getElementById('inputPlanEstudio');
  const cicloSelect = document.getElementById('inputCicloEscolar');
  if (!planSelect || !cicloSelect) return;

  try {
    const res = await fetch(`${REGISTRO_API_URL}/api/catalogos-registro`);
    const data = await res.json();

    if (!res.ok || !data.ok) {
      throw new Error(data.error || 'Error al obtener catálogos');
    }

    planSelect.innerHTML = '<option value="" disabled selected hidden>SELECCIONA UNA OPCIÓN...*</option>';
    (data.planes || []).forEach((plan) => {
      const option = document.createElement('option');
      option.value = String(plan.plan_id);
      option.textContent = plan.clave_plan
        ? `${plan.nombre_plan} (${plan.clave_plan})`
        : plan.nombre_plan;
      option.dataset.nombrePlan = plan.nombre_plan || '';
      planSelect.appendChild(option);
    });

    cicloSelect.innerHTML = '<option value="" disabled selected hidden>SELECCIONA UNA OPCIÓN...*</option>';
    (data.ciclos || []).forEach((ciclo) => {
      const option = document.createElement('option');
      option.value = String(ciclo.ciclo_id);
      option.textContent = ciclo.nombre_ciclo || ciclo.codigo_ciclo;
      option.dataset.codigoCiclo = ciclo.codigo_ciclo || '';
      option.dataset.nombreCiclo = ciclo.nombre_ciclo || '';
      cicloSelect.appendChild(option);
    });

    sincronizarFieldOfStudyDesdeCiclo();
  } catch (err) {
    console.error('Error cargando catálogos:', err);
    planSelect.innerHTML = '<option value="" disabled selected>No disponible por el momento</option>';
    cicloSelect.innerHTML = '<option value="" disabled selected>No disponible por el momento</option>';
    sincronizarFieldOfStudyDesdeCiclo();
  }
}

document.addEventListener('DOMContentLoaded', () => {
  const cicloSelectInit = document.getElementById('inputCicloEscolar');
  if (cicloSelectInit) {
    cicloSelectInit.addEventListener('change', sincronizarFieldOfStudyDesdeCiclo);
  }

  cargarCatalogosRegistro();

  const form = document.getElementById('registroForm');
  if (!form) return;

  form.addEventListener('submit', async (e) => {
    e.preventDefault();

    const errorPasswordEl = document.getElementById('errorPassword');
    const password = document.getElementById('inputPassword')?.value || '';
    const confirmPassword = document.getElementById('confirmPassword')?.value || '';

    if (errorPasswordEl) errorPasswordEl.textContent = '';

    if (password !== confirmPassword) {
      if (errorPasswordEl) {
        errorPasswordEl.textContent = 'Las contraseñas no coinciden.';
      }
      return;
    }

    const planSelect = document.getElementById('inputPlanEstudio');
    const cicloSelect = document.getElementById('inputCicloEscolar');

    const planId = Number(planSelect?.value);
    const cicloIngresoId = Number(cicloSelect?.value);

    if (!planId || !cicloIngresoId) {
      if (errorPasswordEl) {
        errorPasswordEl.textContent = 'Selecciona un programa y un ciclo de ingreso válidos.';
      }
      return;
    }

    sincronizarFieldOfStudyDesdeCiclo();

    const selectedCicloOption = cicloSelect.options[cicloSelect.selectedIndex];
    const areaEstudioValue = document.getElementById('inputFieldOfStudy')?.value || '';
    const utmSource = obtenerReferenciaRegistro();

    const submitBtn = form.querySelector('button[type="submit"]');
    if (submitBtn) submitBtn.disabled = true;

    const payload = {
      nombre: document.getElementById('inputNombre')?.value.trim() || '',
      apellido_paterno: document.getElementById('inputApellido')?.value.trim() || '',
      apellido_materno: '',
      email: document.getElementById('inputEmail')?.value.trim() || '',
      password: document.getElementById('inputPassword')?.value || '',
      telefono: document.getElementById('inputTelefono')?.value.trim() || '',
      ciudad: document.getElementById('inputCity')?.value.trim() || '',
      estado: document.getElementById('inputState')?.value.trim() || '',
      pais: document.getElementById('inputCountry')?.value || '',
      puesto_actual: document.getElementById('inputJobTitle')?.value.trim() || '',
      empresa_actual: document.getElementById('inputCompany')?.value.trim() || '',
      asunto: document.getElementById('inputAsunto')?.value || '',
      area_estudio: areaEstudioValue,
      field_of_study: areaEstudioValue,
      linkedin: document.getElementById('inputLinkedIn')?.value.trim() || '',
      plan_id: planId,
      ciclo_ingreso_id: cicloIngresoId,
      generacion: selectedCicloOption?.dataset.nombreCiclo || selectedCicloOption?.textContent || '',
      utm_source: utmSource,
      codigo_referido: utmSource
    };

    const headers = { 'Content-Type': 'application/json' };
    if (utmSource) {
      headers['X-Referral-Source'] = utmSource;
    }

    try {
      const url = `${REGISTRO_API_URL}/api/registro-alumno-db`;

      const res = await fetch(url, {
        method: 'POST',
        headers,
        body: JSON.stringify(payload)
      });

      const rawText = await res.text();
      let data = {};

      if (rawText) {
        try {
          data = JSON.parse(rawText);
        } catch {
          throw new Error(`El servidor respondió sin JSON válido (HTTP ${res.status}): ${rawText.slice(0, 150)}`);
        }
      } else {
        throw new Error(`El servidor devolvió una respuesta vacía (HTTP ${res.status}).`);
      }

      if (!res.ok || !data.ok) {
        throw new Error(data.error || `Error HTTP ${res.status} al registrar`);
      }

      alert(`¡Registro listo! Tu matrícula es: ${data.matricula}`);
      form.reset();
      await cargarCatalogosRegistro();
    } catch (err) {
      console.error('Error en registro:', err);
      if (errorPasswordEl) {
        errorPasswordEl.textContent = err.message;
      } else {
        alert(err.message);
      }
    } finally {
      if (submitBtn) submitBtn.disabled = false;
    }
  });
});
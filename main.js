import { capturarReferido, obtenerReferido, limpiarReferido } from './referral-tracker.js';
import { EscuelaApi } from './api-client.js';


const DEFAULT_BASE_URL = 'https://boardroom-bs-api.onrender.com';
const DEFAULT_API_KEY = process.env.API_KEY || 'demo-key';

const api = new EscuelaApi({
  baseUrl: DEFAULT_BASE_URL,
  apiKey: DEFAULT_API_KEY,
});

const salidaEl = document.getElementById('salida');
const refLabelEl = document.getElementById('ref-activa');
const baseUrlInput = document.getElementById('cfg-base-url');
const apiKeyInput = document.getElementById('cfg-api-key');
const tokenInput = document.getElementById('cfg-token');

function mostrar(titulo, data) {
  if (salidaEl) {
    salidaEl.textContent = `=== ${titulo} ===\n` + JSON.stringify(data, null, 2);
  }
}

function mostrarError(titulo, err) {
  if (salidaEl) {
    salidaEl.textContent = `❌ ${titulo}: ${err?.message || String(err)}`;
  }
}

function refrescarReferido() {
  const activo = capturarReferido() || obtenerReferido();
  if (refLabelEl) {
    refLabelEl.textContent = activo || 'Ninguno';
  }
}

function aplicarConfiguracion() {
  if (baseUrlInput?.value.trim()) {
    api.baseUrl = baseUrlInput.value.trim().replace(/\/+$/, '');
  }
  if (apiKeyInput) {
    api.setApiKey(apiKeyInput.value.trim());
  }
  if (tokenInput) {
    api.setToken(tokenInput.value.trim());
  }
}

document.getElementById('btn-guardar-cfg')?.addEventListener('click', () => {
  aplicarConfiguracion();
  mostrar('Configuración aplicada', {
    baseUrl: api.baseUrl,
    tieneApiKey: Boolean(api.apiKey),
    tieneToken: Boolean(api.token),
  });
});

document.getElementById('btn-limpiar-ref')?.addEventListener('click', () => {
  limpiarReferido();
  refrescarReferido();
  mostrar('Referido limpiado', { referidoActivo: null });
});

// 1. Cargar Programas RVOE
document.getElementById('btn-cargar-rvoe')?.addEventListener('click', async () => {
  aplicarConfiguracion();
  try {
    const res = await api.getProgramasRvoe();
    const select = document.getElementById('select-plan-id');
    if (select && Array.isArray(res.data)) {
      const planes = res.data.filter((r) => r.plan_id);
      select.innerHTML = planes.length
        ? planes
            .map(
              (p) =>
                `<option value="${p.plan_id}">${p.nombre_programa} (${p.numero_acuerdo_rvoe || 'Sin RVOE'}) - Plan ${p.plan_id}</option>`
            )
            .join('')
        : '<option value="">Sin planes cargados</option>';
    }
    mostrar('Programas y RVOE', res);
  } catch (err) {
    mostrarError('Error RVOE', err);
  }
});

// 2. Sincronizar Lead / Inscripción
document.getElementById('form-inscripcion')?.addEventListener('submit', async (e) => {
  e.preventDefault();
  aplicarConfiguracion();
  const fd = new FormData(e.target);
  const payload = Object.fromEntries(fd.entries());
  payload.plan_id = payload.plan_id ? Number(payload.plan_id) : null;
  payload.ciclo_ingreso_id = payload.ciclo_ingreso_id ? Number(payload.ciclo_ingreso_id) : null;

  try {
    const res = await api.syncLead(payload);
    refrescarReferido();
    mostrar('Lead / Inscripción sincronizado', res);
  } catch (err) {
    mostrarError('Error al sincronizar lead', err);
  }
});

// 3. Docentes y Grupos
document.getElementById('btn-listar-docentes')?.addEventListener('click', async () => {
  aplicarConfiguracion();
  try {
    const res = await api.getDocentes();
    mostrar('Docentes', res);
  } catch (err) {
    mostrarError('Error al listar docentes', err);
  }
});

document.getElementById('btn-listar-grupos')?.addEventListener('click', async () => {
  aplicarConfiguracion();
  try {
    const res = await api.getGrupos();
    mostrar('Grupos de clase', res);
  } catch (err) {
    mostrarError('Error al listar grupos', err);
  }
});

document.getElementById('form-crear-grupo')?.addEventListener('submit', async (e) => {
  e.preventDefault();
  aplicarConfiguracion();
  const fd = new FormData(e.target);
  const payload = {
    ciclo_id: Number(fd.get('ciclo_id')),
    materia_id: Number(fd.get('materia_id')),
    docente_id: fd.get('docente_id').trim(),
    clave_grupo: fd.get('clave_grupo').trim(),
    horario_descripcion: fd.get('horario_descripcion') || null,
    aula_o_enlace: fd.get('aula_o_enlace') || null,
    cupo_maximo: Number(fd.get('cupo_maximo') || 30),
  };

  try {
    const res = await api.crearGrupo(payload);
    mostrar('Grupo creado', res);
  } catch (err) {
    mostrarError('Error al crear grupo', err);
  }
});

// 4. Calificaciones y Kárdex
document.getElementById('form-calificacion')?.addEventListener('submit', async (e) => {
  e.preventDefault();
  aplicarConfiguracion();
  const fd = new FormData(e.target);
  const payload = {
    inscripcion_id: fd.get('inscripcion_id').trim(),
    grupo_id: Number(fd.get('grupo_id')),
    materia_id: Number(fd.get('materia_id')),
    calificacion_final: Number(fd.get('calificacion_final')),
    porcentaje_asistencia: Number(fd.get('porcentaje_asistencia')),
    tipo_acreditacion: fd.get('tipo_acreditacion') || 'Ordinario',
    folio_acta_sep: fd.get('folio_acta_sep') || null,
  };

  try {
    const res = await api.setCalificacion(payload);
    mostrar('Calificación asentada', res);
  } catch (err) {
    mostrarError('Error al asentar calificación', err);
  }
});

document.getElementById('btn-ver-kardex')?.addEventListener('click', async () => {
  aplicarConfiguracion();
  const inscripcionId = document.getElementById('kardex-inscripcion-id')?.value.trim();
  if (!inscripcionId) return mostrarError('Kárdex', new Error('Ingresa inscripcion_id'));
  try {
    const res = await api.getKardex(inscripcionId);
    mostrar('Kárdex', res);
  } catch (err) {
    mostrarError('Error al consultar kárdex', err);
  }
});

// 5. Votación Docente
document.getElementById('form-votacion-docente')?.addEventListener('submit', async (e) => {
  e.preventDefault();
  aplicarConfiguracion();
  const fd = new FormData(e.target);
  const payload = {
    grupo_id: Number(fd.get('grupo_id')),
    inscripcion_id: fd.get('inscripcion_id').trim(),
    puntaje_dominio: Number(fd.get('puntaje_dominio')),
    puntaje_didactica: Number(fd.get('puntaje_didactica')),
    puntaje_puntualidad: Number(fd.get('puntaje_puntualidad')),
    puntaje_retroalimentacion: Number(fd.get('puntaje_retroalimentacion')),
    nps_recomendacion: fd.get('nps_recomendacion') !== '' ? Number(fd.get('nps_recomendacion')) : null,
    comentario: fd.get('comentario') || null,
    anonimo: fd.get('anonimo') === 'on',
  };

  try {
    const res = await api.votarDocente(payload);
    mostrar('Voto registrado', res);
  } catch (err) {
    mostrarError('Error al votar por docente', err);
  }
});

document.getElementById('btn-resumen-votaciones')?.addEventListener('click', async () => {
  aplicarConfiguracion();
  try {
    const res = await api.getResumenVotacionesDocente();
    mostrar('Resumen de votaciones docentes', res);
  } catch (err) {
    mostrarError('Error al consultar resumen de votaciones', err);
  }
});

// 6. Finanzas y Comisiones
document.getElementById('btn-aprobar-comisiones')?.addEventListener('click', async () => {
  aplicarConfiguracion();
  try {
    const res = await api.aprobarComisiones();
    mostrar('Aprobar comisiones', res);
  } catch (err) {
    mostrarError('Error aprobar', err);
  }
});

if (baseUrlInput && !baseUrlInput.value) baseUrlInput.value = DEFAULT_BASE_URL;
if (apiKeyInput && !apiKeyInput.value) apiKeyInput.value = DEFAULT_API_KEY;
refrescarReferido();
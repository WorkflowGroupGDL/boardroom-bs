import { capturarReferido, obtenerReferido, limpiarReferido } from './referral-tracker.js';
import { EscuelaApi } from './api-client.js';

const DEFAULT_BASE_URL = 'https://boardroom-bs-api.onrender.com';
const DEFAULT_API_KEY = localStorage.getItem('API_KEY') || '';
const DEFAULT_TOKEN = localStorage.getItem('escuela_jwt_token') || '';

const api = new EscuelaApi({
  baseUrl: DEFAULT_BASE_URL,
  apiKey: DEFAULT_API_KEY,
  token: DEFAULT_TOKEN,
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
    const keyVal = apiKeyInput.value.trim();
    api.setApiKey(keyVal);
    try {
      if (keyVal) localStorage.setItem('escuela_api_key', keyVal);
      else localStorage.removeItem('escuela_api_key');
    } catch (_) {}
  }
  if (tokenInput) {
    const tokVal = tokenInput.value.trim();
    api.setToken(tokVal);
    try {
      if (tokVal) localStorage.setItem('escuela_jwt_token', tokVal);
      else localStorage.removeItem('escuela_jwt_token');
    } catch (_) {}
  }
}

function bind(id, evento, handler) {
  const el = document.getElementById(id);
  if (el) el.addEventListener(evento, handler);
}

// Pestañas
document.querySelectorAll('.tab-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    const target = btn.dataset.tab;
    document.querySelectorAll('.tab-btn').forEach((b) => b.classList.toggle('active', b === btn));
    document.querySelectorAll('.tab-panel').forEach((p) => p.classList.toggle('active', p.id === `tab-${target}`));
  });
});

// Configuración y Referidos
bind('btn-guardar-cfg', 'click', () => {
  aplicarConfiguracion();
  mostrar('Configuración aplicada', {
    baseUrl: api.baseUrl,
    tieneApiKey: Boolean(api.apiKey),
    tieneToken: Boolean(api.token),
  });
});

bind('btn-limpiar-ref', 'click', () => {
  limpiarReferido();
  refrescarReferido();
  mostrar('Referido limpiado', { referidoActivo: null });
});

// 1. ACADÉMICO Y RVOE
bind('btn-cargar-rvoe', 'click', async () => {
  aplicarConfiguracion();
  try {
    const res = await api.getProgramasRvoe();
    const selectPlan = document.getElementById('select-plan-id');
    const selectRvoe = document.getElementById('select-rvoe-id');
    if (Array.isArray(res.data)) {
      const planes = res.data.filter((r) => r.plan_id);
      if (selectPlan) {
        selectPlan.innerHTML = planes.length
          ? planes
              .map(
                (p) =>
                  `<option value="${p.plan_id}">${p.nombre_programa} (${p.numero_acuerdo_rvoe || 'Sin RVOE'}) - Plan ${p.plan_id}</option>`
              )
              .join('')
          : '<option value="">Sin planes cargados</option>';
      }
      if (selectRvoe) {
        const rvoes = res.data.filter((r) => r.rvoe_id);
        selectRvoe.innerHTML = rvoes.length
          ? rvoes
              .map(
                (r) =>
                  `<option value="${r.rvoe_id}">RVOE ${r.numero_acuerdo_rvoe} (${r.nombre_programa}) - ID ${r.rvoe_id}</option>`
              )
              .join('')
          : '<option value="">Sin RVOEs cargados</option>';
      }
    }
    mostrar('Programas, RVOEs y Planes de Estudio', res);
  } catch (err) {
    mostrarError('Error RVOE', err);
  }
});

bind('form-crear-programa', 'submit', async (e) => {
  e.preventDefault();
  aplicarConfiguracion();
  const fd = new FormData(e.target);
  try {
    const res = await api.crearPrograma({
      clave_interna: fd.get('clave_interna').trim(),
      nombre_programa: fd.get('nombre_programa').trim(),
      nivel_educativo: fd.get('nivel_educativo').trim(),
      area_conocimiento: fd.get('area_conocimiento').trim() || null,
      descripcion: fd.get('descripcion').trim() || null,
    });
    mostrar('Programa Académico creado', res);
  } catch (err) {
    mostrarError('Error al crear programa', err);
  }
});

bind('form-crear-rvoe', 'submit', async (e) => {
  e.preventDefault();
  aplicarConfiguracion();
  const fd = new FormData(e.target);
  try {
    const res = await api.crearRvoe({
      programa_id: Number(fd.get('programa_id')),
      numero_acuerdo_rvoe: fd.get('numero_acuerdo_rvoe').trim(),
      fecha_otorgamiento: fd.get('fecha_otorgamiento'),
      fecha_vigencia_fin: fd.get('fecha_vigencia_fin') || null,
      autoridad_otorgante: fd.get('autoridad_otorgante').trim() || 'SEP Federal',
      modalidad: fd.get('modalidad'),
      campus_sede: fd.get('campus_sede').trim() || 'Campus Principal / Virtual',
      clave_dgp: fd.get('clave_dgp').trim() || null,
      estatus: fd.get('estatus') || 'vigente',
      archivo_acuerdo_url: fd.get('archivo_acuerdo_url').trim() || null,
    });
    mostrar('RVOE creado', res);
  } catch (err) {
    mostrarError('Error al crear RVOE', err);
  }
});

bind('form-crear-plan', 'submit', async (e) => {
  e.preventDefault();
  aplicarConfiguracion();
  const fd = new FormData(e.target);
  const rvoeVal = fd.get('rvoe_id_select') || fd.get('rvoe_id');
  try {
    const res = await api.crearPlanEstudio({
      rvoe_id: Number(rvoeVal),
      clave_plan: fd.get('clave_plan').trim(),
      nombre_plan: fd.get('nombre_plan').trim(),
      total_creditos_requeridos: Number(fd.get('total_creditos_requeridos')),
      total_periodos: Number(fd.get('total_periodos')),
      tipo_periodo: fd.get('tipo_periodo').trim(),
      calificacion_minima_aprobatoria: Number(fd.get('calificacion_minima_aprobatoria') || 8),
      porcentaje_asistencia_minimo: Number(fd.get('porcentaje_asistencia_minimo') || 80),
    });
    mostrar('Plan de Estudio creado', res);
  } catch (err) {
    mostrarError('Error al crear plan de estudio', err);
  }
});

bind('form-crear-materia', 'submit', async (e) => {
  e.preventDefault();
  aplicarConfiguracion();
  const fd = new FormData(e.target);
  try {
    const res = await api.crearMateria({
      plan_id: Number(fd.get('plan_id')),
      clave_materia_sep: fd.get('clave_materia_sep').trim(),
      nombre_materia: fd.get('nombre_materia').trim(),
      numero_periodo: Number(fd.get('numero_periodo')),
      creditos: Number(fd.get('creditos')),
      horas_docente: Number(fd.get('horas_docente') || 0),
      horas_independientes: Number(fd.get('horas_independientes') || 0),
      es_optativa: fd.get('es_optativa') === 'on',
      materia_seriacion_id: fd.get('materia_seriacion_id') ? Number(fd.get('materia_seriacion_id')) : null,
    });
    mostrar('Materia creada', res);
  } catch (err) {
    mostrarError('Error al crear materia', err);
  }
});

// 2. ADMISIONES / HUBSPOT
bind('form-inscripcion', 'submit', async (e) => {
  e.preventDefault();
  aplicarConfiguracion();
  const fd = new FormData(e.target);
  const payload = Object.fromEntries(fd.entries());
  payload.plan_id = payload.plan_id ? Number(payload.plan_id) : null;
  payload.ciclo_ingreso_id = payload.ciclo_ingreso_id ? Number(payload.ciclo_ingreso_id) : null;
  try {
    const res = await api.syncLead(payload);
    refrescarReferido();
    mostrar('Lead / Inscripción sincronizado con HubSpot & BD', res);
  } catch (err) {
    mostrarError('Error al sincronizar lead', err);
  }
});

bind('btn-ver-logs-hs', 'click', async () => {
  aplicarConfiguracion();
  const limit = Number(document.getElementById('hs-logs-limit')?.value || 50);
  try {
    const res = await api.getHubspotLogs(limit);
    mostrar('Logs de Sincronización HubSpot', res);
  } catch (err) {
    mostrarError('Error al consultar logs de HubSpot', err);
  }
});

// 3. EXPEDIENTE SEP
bind('form-init-expediente', 'submit', async (e) => {
  e.preventDefault();
  aplicarConfiguracion();
  const inscripcionId = new FormData(e.target).get('inscripcion_id').trim();
  try {
    const res = await api.initExpediente(inscripcionId);
    mostrar('Expediente SEP inicializado', res);
  } catch (err) {
    mostrarError('Error al inicializar expediente SEP', err);
  }
});

bind('form-update-documento', 'submit', async (e) => {
  e.preventDefault();
  aplicarConfiguracion();
  const fd = new FormData(e.target);
  const expedienteId = fd.get('expediente_id').trim();
  try {
    const res = await api.updateDocumento(expedienteId, {
      estatus: fd.get('estatus'),
      archivo_digital_url: fd.get('archivo_digital_url').trim() || null,
      cotejado_fisicamente: fd.get('cotejado_fisicamente') === 'on',
      validado_por: fd.get('validado_por').trim() || null,
      comentarios_rechazo: fd.get('comentarios_rechazo').trim() || null,
    });
    mostrar('Documento de expediente actualizado', res);
  } catch (err) {
    mostrarError('Error al actualizar documento', err);
  }
});

// 4. FINANZAS Y PAGOS
bind('form-generar-cargos', 'submit', async (e) => {
  e.preventDefault();
  aplicarConfiguracion();
  const fd = new FormData(e.target);
  try {
    const res = await api.generarCargos({
      inscripcion_id: fd.get('inscripcion_id').trim(),
      ciclo_id: Number(fd.get('ciclo_id')),
      monto_inscripcion: Number(fd.get('monto_inscripcion') || 0),
      monto_colegiatura_mensual: Number(fd.get('monto_colegiatura_mensual')),
      num_mensualidades: Number(fd.get('num_mensualidades')),
      fecha_base: fd.get('fecha_base') || null,
    });
    mostrar('Cargos generados para el periodo', res);
  } catch (err) {
    mostrarError('Error al generar cargos', err);
  }
});

bind('btn-ver-cargos', 'click', async () => {
  aplicarConfiguracion();
  const inscripcionId = document.getElementById('consulta-cargos-inscripcion-id')?.value.trim();
  if (!inscripcionId) return mostrarError('Cargos', new Error('Ingresa inscripcion_id'));
  try {
    const res = await api.getCargos(inscripcionId);
    mostrar('Cargos del alumno', res);
  } catch (err) {
    mostrarError('Error al consultar cargos', err);
  }
});

bind('form-registrar-pago', 'submit', async (e) => {
  e.preventDefault();
  aplicarConfiguracion();
  const fd = new FormData(e.target);
  try {
    const res = await api.registrarPago({
      cargo_id: fd.get('cargo_id').trim(),
      inscripcion_id: fd.get('inscripcion_id').trim(),
      referencia_transaccion_externa: fd.get('referencia_transaccion_externa').trim(),
      monto: Number(fd.get('monto')),
      moneda: fd.get('moneda').trim() || 'MXN',
      metodo: fd.get('metodo'),
      requiere_factura: fd.get('requiere_factura') === 'on',
      uuid_cfdi: fd.get('uuid_cfdi').trim() || null,
    });
    mostrar('Pago registrado y comisión evaluada', res);
  } catch (err) {
    mostrarError('Error al registrar pago', err);
  }
});

// 5. ALIANZAS Y COMISIONES
bind('btn-listar-aliados', 'click', async () => {
  aplicarConfiguracion();
  try {
    const res = await api.getAliados();
    mostrar('Aliados Comerciales', res);
  } catch (err) {
    mostrarError('Error al listar aliados', err);
  }
});

bind('form-crear-aliado', 'submit', async (e) => {
  e.preventDefault();
  aplicarConfiguracion();
  const fd = new FormData(e.target);
  try {
    const res = await api.createAliado({
      nombre_aliado: fd.get('nombre_aliado').trim(),
      codigo_referido: fd.get('codigo_referido').trim(),
      email_contacto: fd.get('email_contacto').trim() || null,
      tipo_comision: fd.get('tipo_comision'),
      valor_comision: Number(fd.get('valor_comision')),
      base_calculo: fd.get('base_calculo'),
      dias_garantia: Number(fd.get('dias_garantia') || 15),
    });
    mostrar('Aliado Comercial creado', res);
  } catch (err) {
    mostrarError('Error al crear aliado', err);
  }
});

bind('btn-listar-comisiones', 'click', async () => {
  aplicarConfiguracion();
  const aliadoId = document.getElementById('filtro-comision-aliado')?.value.trim() || '';
  const estatus = document.getElementById('filtro-comision-estatus')?.value || '';
  try {
    const res = await api.getComisiones({ aliadoId, estatus });
    mostrar('Comisiones de Aliados', res);
  } catch (err) {
    mostrarError('Error al listar comisiones', err);
  }
});

bind('btn-aprobar-comisiones', 'click', async () => {
  aplicarConfiguracion();
  const fechaCorte = document.getElementById('fecha-corte-comisiones')?.value || '';
  try {
    const res = await api.aprobarComisiones(fechaCorte);
    mostrar('Comisiones aprobadas tras garantía', res);
  } catch (err) {
    mostrarError('Error al aprobar comisiones', err);
  }
});

bind('form-liquidar-comisiones', 'submit', async (e) => {
  e.preventDefault();
  aplicarConfiguracion();
  const fd = new FormData(e.target);
  try {
    const res = await api.liquidarComisiones({
      aliado_id: fd.get('aliado_id').trim(),
      referencia_liquidacion: fd.get('referencia_liquidacion').trim(),
      fecha_liquidacion: fd.get('fecha_liquidacion') || null,
    });
    mostrar('Comisiones liquidadas', res);
  } catch (err) {
    mostrarError('Error al liquidar comisiones', err);
  }
});

bind('btn-consultar-referidos-aliado', 'click', async () => {
  aplicarConfiguracion();
  const aliadoId = document.getElementById('ref-aliado-id')?.value.trim();
  const estatusInscripcion = document.getElementById('ref-estatus-inscripcion')?.value || '';
  const estatusComision = document.getElementById('ref-estatus-comision')?.value || '';

  if (!aliadoId) {
    return mostrarError('Referidos por aliado', new Error('Ingresa el Aliado ID (UUID)'));
  }

  try {
    const res = await api.getReferidosAliado(aliadoId, {
      estatusInscripcion,
      estatusComision,
    });
    mostrar('Referidos del Aliado', res);
  } catch (err) {
    mostrarError('Error al consultar referidos del aliado', err);
  }
});

// 6. CLASES, DOCENTES, CALIFICACIONES, KÁRDEX Y VOTACIONES
bind('btn-listar-docentes', 'click', async () => {
  aplicarConfiguracion();
  try {
    const res = await api.getDocentes();
    mostrar('Docentes', res);
  } catch (err) {
    mostrarError('Error al listar docentes', err);
  }
});

bind('btn-listar-grupos', 'click', async () => {
  aplicarConfiguracion();
  try {
    const res = await api.getGrupos();
    mostrar('Grupos de clase', res);
  } catch (err) {
    mostrarError('Error al listar grupos', err);
  }
});

bind('form-crear-grupo', 'submit', async (e) => {
  e.preventDefault();
  aplicarConfiguracion();
  const fd = new FormData(e.target);
  try {
    const res = await api.crearGrupo({
      ciclo_id: Number(fd.get('ciclo_id')),
      materia_id: Number(fd.get('materia_id')),
      docente_id: fd.get('docente_id').trim(),
      clave_grupo: fd.get('clave_grupo').trim(),
      horario_descripcion: fd.get('horario_descripcion').trim() || null,
      aula_o_enlace: fd.get('aula_o_enlace').trim() || null,
      cupo_maximo: Number(fd.get('cupo_maximo') || 30),
      horas_asignadas: Number(fd.get('horas_asignadas') || 0),
    });
    mostrar('Grupo creado y docente titular asignado', res);
  } catch (err) {
    mostrarError('Error al crear grupo', err);
  }
});

bind('form-asignar-docente', 'submit', async (e) => {
  e.preventDefault();
  aplicarConfiguracion();
  const fd = new FormData(e.target);
  const grupoId = Number(fd.get('grupo_id'));
  try {
    const res = await api.asignarDocenteGrupo(grupoId, {
      docente_id: fd.get('docente_id').trim(),
      rol: fd.get('rol'),
      horas_asignadas: Number(fd.get('horas_asignadas') || 0),
      notas: fd.get('notas').trim() || null,
    });
    mostrar('Docente asignado al grupo', res);
  } catch (err) {
    mostrarError('Error al asignar docente', err);
  }
});

bind('form-inscribir-alumno-grupo', 'submit', async (e) => {
  e.preventDefault();
  aplicarConfiguracion();
  const fd = new FormData(e.target);
  const grupoId = Number(fd.get('grupo_id'));
  try {
    const res = await api.inscribirAlumnoGrupo(grupoId, {
      inscripcion_id: fd.get('inscripcion_id').trim(),
    });
    mostrar('Alumno inscrito al grupo', res);
  } catch (err) {
    mostrarError('Error al inscribir alumno al grupo', err);
  }
});

bind('form-calificacion', 'submit', async (e) => {
  e.preventDefault();
  aplicarConfiguracion();
  const fd = new FormData(e.target);
  try {
    const res = await api.setCalificacion({
      inscripcion_id: fd.get('inscripcion_id').trim(),
      grupo_id: Number(fd.get('grupo_id')),
      materia_id: Number(fd.get('materia_id')),
      calificacion_final: Number(fd.get('calificacion_final')),
      porcentaje_asistencia: Number(fd.get('porcentaje_asistencia')),
      tipo_acreditacion: fd.get('tipo_acreditacion').trim() || 'Ordinario',
      folio_acta_sep: fd.get('folio_acta_sep').trim() || null,
    });
    mostrar('Calificación asentada en kárdex', res);
  } catch (err) {
    mostrarError('Error al asentar calificación', err);
  }
});

bind('btn-ver-kardex', 'click', async () => {
  aplicarConfiguracion();
  const inscripcionId = document.getElementById('kardex-inscripcion-id')?.value.trim();
  if (!inscripcionId) return mostrarError('Kárdex', new Error('Ingresa inscripcion_id'));
  try {
    const res = await api.getKardex(inscripcionId);
    mostrar('Kárdex del alumno', res);
  } catch (err) {
    mostrarError('Error al consultar kárdex', err);
  }
});

bind('form-votacion-docente', 'submit', async (e) => {
  e.preventDefault();
  aplicarConfiguracion();
  const fd = new FormData(e.target);
  try {
    const res = await api.votarDocente({
      grupo_id: Number(fd.get('grupo_id')),
      inscripcion_id: fd.get('inscripcion_id').trim(),
      puntaje_dominio: Number(fd.get('puntaje_dominio')),
      puntaje_didactica: Number(fd.get('puntaje_didactica')),
      puntaje_puntualidad: Number(fd.get('puntaje_puntualidad')),
      puntaje_retroalimentacion: Number(fd.get('puntaje_retroalimentacion')),
      nps_recomendacion: fd.get('nps_recomendacion') !== '' ? Number(fd.get('nps_recomendacion')) : null,
      comentario: fd.get('comentario').trim() || null,
      anonimo: fd.get('anonimo') === 'on',
    });
    mostrar('Voto docente registrado', res);
  } catch (err) {
    mostrarError('Error al votar por docente', err);
  }
});

bind('btn-resumen-votaciones', 'click', async () => {
  aplicarConfiguracion();
  try {
    const res = await api.getResumenVotacionesDocente();
    mostrar('Resumen de votaciones docentes', res);
  } catch (err) {
    mostrarError('Error al consultar resumen de votaciones', err);
  }
});

// Inicialización
if (baseUrlInput && !baseUrlInput.value) baseUrlInput.value = api.baseUrl;
if (apiKeyInput && !apiKeyInput.value) apiKeyInput.value = api.apiKey;
if (tokenInput && !tokenInput.value) tokenInput.value = api.token;
refrescarReferido();
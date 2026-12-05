const API = `${window.API_BASE_URL}/api/noticias`;
const formularioContainer = document.querySelector("#noticias-formulario");
const lista = document.querySelector("#noticias-lista");
const mensaje = document.querySelector("#noticias-mensaje");

const campos = [
  ["activo", "Estado", "select", [["1", "Publicada"], ["0", "Borrador"]]],
  ["destacada", "Destacada", "select", [["0", "No"], ["1", "Sí"]]],
  ["categoria", "Categoría", "text", true],
  ["titulo", "Título", "text", true],
  ["slug", "Slug", "text", true],
  ["subtitulo", "Subtítulo", "text"],
  ["resumen", "Resumen", "textarea"],
  ["contenido_principal", "Contenido", "textarea", true],
  ["imagen_portada", "Imagen de portada", "url"],
  ["imagen_secundaria", "Imagen secundaria", "url"],
  ["alt_imagen", "Texto alternativo de imagen", "text"],
  ["autor", "Autor", "text"],
  ["foto_autor", "Foto del autor", "url"],
  ["url_autor", "URL del autor", "url"],
  ["cargo_autor", "Cargo del autor", "text"],
  ["fecha_publicacion", "Fecha de publicación", "datetime-local"],
  ["tiempo_lectura_min", "Tiempo de lectura (minutos)", "number"],
  ["meta_title", "Meta title", "text"],
  ["meta_description", "Meta description", "textarea"],
  ["meta_keywords", "Meta keywords", "textarea"]
];

async function request(path = "", options = {}) {
  const token = window.getToken();

  if (!token) {
    throw new Error("Tu sesión expiró. Inicia sesión nuevamente.");
  }

  const response = await fetch(`${API}${path}`, {
    ...options,
    headers: {
      Authorization: `Bearer ${token}`,
      ...(options.body ? { "Content-Type": "application/json" } : {}),
      ...options.headers
    }
  });

  if (response.status === 204) return null;

  const texto = await response.text();
  let resultado;

  try {
    resultado = texto ? JSON.parse(texto) : null;
  } catch {
    resultado = texto;
  }

  if (!response.ok) {
    throw new Error(
      resultado?.message || resultado || `Error HTTP ${response.status}`
    );
  }

  return resultado;
}

function mostrarMensaje(texto) {
  mensaje.textContent = texto;
  mensaje.hidden = !texto;
}

function crearFormulario() {
  const form = document.createElement("form");
  form.id = "noticia-editor";

  for (const [nombre, etiqueta, tipo, opciones] of campos) {
    const label = document.createElement("label");
    label.append(document.createTextNode(`${etiqueta}: `));

    let input;

    if (tipo === "textarea") {
      input = document.createElement("textarea");
    } else if (tipo === "select") {
      input = document.createElement("select");

      for (const [valor, texto] of opciones) {
        const option = document.createElement("option");
        option.value = valor;
        option.textContent = texto;
        input.append(option);
      }
    } else {
      input = document.createElement("input");
      input.type = tipo;
    }

    input.name = nombre;

    if (tipo === "text" && opciones === true) {
      input.required = true;
    }

    if (tipo === "textarea" && opciones === true) {
      input.required = true;
    }

    label.append(input);
    form.append(label);
  }

  const guardar = document.createElement("button");
  guardar.type = "submit";
  guardar.textContent = "Guardar";

  const cancelar = document.createElement("button");
  cancelar.type = "button";
  cancelar.textContent = "Cancelar edición";
  cancelar.addEventListener("click", () => {
    form.reset();
    delete form.dataset.id;
  });

  form.append(guardar, cancelar);
  form.addEventListener("submit", guardarNoticia);
  formularioContainer.replaceChildren(form);
}

function fechaParaFormulario(valor) {
  if (!valor) return "";

  const fecha = new Date(valor);
  if (Number.isNaN(fecha.getTime())) return "";

  const local = new Date(fecha.getTime() - fecha.getTimezoneOffset() * 60000);
  return local.toISOString().slice(0, 16);
}

function fechaParaMostrar(valor) {
  if (!valor) return "";

  const fecha = new Date(valor);
  return Number.isNaN(fecha.getTime())
    ? valor
    : new Intl.DateTimeFormat("es-MX", {
        dateStyle: "medium",
        timeStyle: "short"
      }).format(fecha);
}

function agregarCelda(fila, texto) {
  const celda = document.createElement("td");
  celda.textContent = texto ?? "";
  fila.append(celda);
}

function mostrarNoticias(noticias) {
  lista.replaceChildren();

  for (const noticia of noticias) {
    const fila = document.createElement("tr");

    agregarCelda(fila, noticia.titulo);
    agregarCelda(fila, noticia.categoria);
    agregarCelda(fila, Number(noticia.activo) === 1 ? "Publicada" : "Borrador");
    agregarCelda(fila, Number(noticia.destacada) === 1 ? "Sí" : "No");
    agregarCelda(fila, fechaParaMostrar(noticia.fecha_publicacion));

    const acciones = document.createElement("td");

    const editar = document.createElement("button");
    editar.type = "button";
    editar.textContent = "Editar";
    editar.addEventListener("click", () => editarNoticia(noticia));

    const eliminar = document.createElement("button");
    eliminar.type = "button";
    eliminar.textContent = "Eliminar";
    eliminar.addEventListener("click", () => eliminarNoticia(noticia.id));

    acciones.append(editar, eliminar);
    fila.append(acciones);
    lista.append(fila);
  }
}

async function cargarNoticias() {
  const noticias = await request();
  mostrarNoticias(noticias);
}

function editarNoticia(noticia) {
  const form = document.querySelector("#noticia-editor");
  form.dataset.id = noticia.id;

  for (const [nombre] of campos) {
    const input = form.elements[nombre];
    if (!input) continue;

    input.value =
      nombre === "fecha_publicacion"
        ? fechaParaFormulario(noticia[nombre])
        : noticia[nombre] ?? "";
  }

  form.scrollIntoView({ behavior: "smooth" });
}

async function guardarNoticia(event) {
  event.preventDefault();

  const form = event.currentTarget;
  const datos = Object.fromEntries(new FormData(form));

  for (const campo of ["activo", "destacada"]) {
    datos[campo] = Number(datos[campo]);
  }

  datos.tiempo_lectura_min = datos.tiempo_lectura_min
    ? Number(datos.tiempo_lectura_min)
    : null;

  datos.fecha_publicacion = datos.fecha_publicacion
    ? new Date(datos.fecha_publicacion).toISOString()
    : null;

  try {
    if (form.dataset.id) {
      await request(`/${encodeURIComponent(form.dataset.id)}`, {
        method: "PUT",
        body: JSON.stringify(datos)
      });
      mostrarMensaje("Noticia actualizada.");
    } else {
      await request("", {
        method: "POST",
        body: JSON.stringify(datos)
      });
      mostrarMensaje("Noticia creada.");
    }

    form.reset();
    delete form.dataset.id;
    await cargarNoticias();
  } catch (error) {
    mostrarMensaje(`No se pudo guardar la noticia: ${error.message}`);
  }
}

async function eliminarNoticia(id) {
  if (!confirm("¿Seguro que quieres eliminar esta noticia?")) return;

  try {
    await request(`/${encodeURIComponent(id)}`, { method: "DELETE" });
    mostrarMensaje("Noticia eliminada.");
    await cargarNoticias();
  } catch (error) {
    mostrarMensaje(`No se pudo eliminar la noticia: ${error.message}`);
  }
}

crearFormulario();
cargarNoticias()
  .then(() => mostrarMensaje(""))
  .catch((error) => {
    mostrarMensaje(`No se pudieron cargar las noticias: ${error.message}`);
  });
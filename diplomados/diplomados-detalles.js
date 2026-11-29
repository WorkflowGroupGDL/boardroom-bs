document.addEventListener('DOMContentLoaded', async () => {
    const params = new URLSearchParams(window.location.search);
    const cursoId = parseInt(params.get('id'), 10);

    if (!cursoId) {
        console.error('No se proporcionó un ID válido en la URL.');
        mostrarError('Curso no especificado. Verifica el enlace.');
        return;
    }

    const RUTA_JSON = 'diplomados/diplomados.json';

    try {
        const response = await fetch(RUTA_JSON);
        if (!response.ok) {
            throw new Error(`Error al cargar el archivo JSON (Código ${response.status})`);
        }

        const datos = await response.json();
        const listaCursos = Array.isArray(datos) ? datos : [datos];
        const curso = listaCursos.find(item => item.id === cursoId);

        if (!curso) {
            mostrarError('El curso solicitado no fue encontrado.');
            return;
        }

        renderizarCurso(curso);
        actualizarMetaTags(curso);
    } catch (error) {
        console.error('Error procesando los datos:', error);
        mostrarError('Ocurrió un problema al cargar la información del programa.');
    }
});

function asignarTexto(idElemento, valor, textoPorDefecto = '') {
    const elemento = document.getElementById(idElemento);
    if (elemento) {
        elemento.textContent = valor || textoPorDefecto;
    }
}

function asignarHTML(idElemento, valor) {
    const elemento = document.getElementById(idElemento);
    if (elemento && valor) {
        elemento.innerHTML = valor;
    }
}

function asignarTituloACampoObjetivo(tituloCurso) {
    const campoObjetivo = document.getElementById('cual_es_su_objetivo_');
    if (!campoObjetivo) return;

    if (tituloCurso && tituloCurso.trim()) {
        campoObjetivo.value = tituloCurso.trim();
        return;
    }

    // Respaldo desde el H1 si no vino en curso.titulo
    const h1 = document.getElementById('curso-titulo') || document.querySelector('h1');
    const textoH1 = h1 ? h1.textContent.trim() : '';
    if (textoH1 && !textoH1.toLowerCase().includes('cargando')) {
        campoObjetivo.value = textoH1;
    }
}

function renderizarCurso(curso) {
    // Asegurar que el H1 exista y muestre el título antes de continuar
    const h1 = document.getElementById('curso-titulo');
    if (!h1) {
        console.error('No se encontró el elemento #curso-titulo en el DOM.');
    }

    asignarTexto('curso-catalogo', curso.catalogo);
    asignarTexto('curso-titulo', curso.titulo, 'Título no disponible');
    asignarTexto('curso-titulo2', curso.titulo);
    asignarTexto('curso-titulo3', curso.titulo);
    asignarTexto('curso-form-admision', curso.titulo);
    asignarTexto('curso-descripcion', curso.descripcion);
    asignarTexto('curso-fecha', curso.fecha);
    asignarTexto('curso-precio', curso.precio);
    asignarTexto('curso-meses', curso.meses);
    asignarTexto('curso-horas', curso.horas);
    asignarTexto('curso-clases', curso.clases);
    asignarTexto('curso-modalidad', curso.modalidad);
    asignarTexto('curso-certificado', curso.certificado);
    asignarTexto('curso-dc3', curso.dc3);
    asignarTexto('curso-form-curso', curso.titulo);

    // Asignar el título del curso al campo cual_es_su_objetivo_
    asignarTituloACampoObjetivo(curso.titulo);

    asignarHTML('curso-main-content', curso.mainContent);
    asignarHTML('curso-introduccion', curso['introducción']);
    asignarHTML('curso-estructura', curso.estructura);
    asignarHTML('curso-aprendizajes', curso.aprendizajes);
    asignarHTML('curso-metodologia', curso['metodología']);
    asignarHTML('curso-perfil', curso.perfil_participante);
    asignarHTML('curso-faq', curso.faq);
    asignarHTML('curso-descripcion-larga', curso.descripcion_larga);

    asignarTexto('docente-nombre', curso.docente);

    const imgDocente = document.getElementById('docente-foto');
    if (imgDocente && curso.foto_docente) {
        imgDocente.src = curso.foto_docente;
        imgDocente.alt = curso.docente || 'Docente';
    }

    const linkDocente = document.getElementById('docente-url');
    if (linkDocente && curso.url_docente) {
        linkDocente.href = curso.url_docente;
    }

    const imgCurso = document.getElementById('curso-imagen');
    if (imgCurso && curso.imagen) {
        imgCurso.src = curso.imagen;
        imgCurso.alt = curso.titulo || 'Imagen del programa';
    }

    const imgCurso2 = document.getElementById('curso-imagen2');
    if (imgCurso2 && curso.imagen2) {
        imgCurso2.src = curso.imagen2;
        imgCurso2.alt = curso.titulo || 'Imagen del programa';
    }

    const btnInscripcion = document.getElementById('curso-url');
    if (btnInscripcion && curso.url) {
        btnInscripcion.href = curso.url;
    }

    const formAdmision = document.getElementById('curso-form-admision');
    if (formAdmision) {
        formAdmision.value = curso.titulo || '';
        formAdmision.readOnly = true;
    }

    asignarTexto('docente-descripcion', curso.descripcion_docente);
}

function mostrarError(mensaje) {
    const contenedor = document.getElementById('curso-titulo') || document.querySelector('h1') || document.body;
    if (contenedor.tagName === 'H1') {
        contenedor.textContent = mensaje;
    } else {
        console.error(mensaje);
    }
}

function actualizarMetaTags(curso) {
    const urlBase = window.location.origin;
    const titulo = curso.meta?.title || `${curso.titulo} | Boardroom Business School`;
    const descripcion = curso.meta?.description || curso.descripcion;
    const palabrasClave = curso.meta?.keywords || `${curso.titulo}, ${curso.catalogo}`;
    const imagenCompleta = curso.imagen ? `${urlBase}/${curso.imagen}` : '';
    const urlActual = window.location.href;

    document.title = titulo;

    const setMeta = (selector, valor) => {
        const el = document.querySelector(selector);
        if (el && valor) el.setAttribute('content', valor);
    };

    setMeta('meta[name="description"]', descripcion);
    setMeta('meta[name="keywords"]', palabrasClave);
    setMeta('meta[name="author"]', curso.docente);

    setMeta('meta[property="og:title"]', titulo);
    setMeta('meta[property="og:description"]', descripcion);
    setMeta('meta[property="og:image"]', imagenCompleta);
    setMeta('meta[property="og:url"]', urlActual);

    setMeta('meta[name="twitter:title"]', titulo);
    setMeta('meta[name="twitter:description"]', descripcion);
    setMeta('meta[name="twitter:image"]', imagenCompleta);
}
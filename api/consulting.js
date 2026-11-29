// Requiere un servicio Node.js con Express y Node.js 20 o superior.
// Variables de entorno en Render:
// HUBSPOT_TOKEN = tu token privado
// ALLOWED_ORIGIN = origen exacto de tu web, sin "/" final
//
// Ejemplo de origen: https://tu-dominio.com
//
// El token necesita lectura y escritura de contactos.
// Esta ruta NO autentica usuarios.
// Actualiza el contacto por email o lo crea si no existe.
// Message se reemplaza con la solicitud más reciente.
// Añade protección antispam y límites antes de publicarla.

app.use(express.json({ limit: "20kb" }));

const HUBSPOT_CONTACTS_URL =
  "https://api.hubapi.com/crm/objects/2026-03/contacts";

function corsDiagnostico(req, res, next) {
  const permitido = process.env.ALLOWED_ORIGIN?.trim();
  const origen = req.get("Origin");

  res.set("Cache-Control", "no-store");
  res.vary("Origin");

  if (!permitido) {
    return res.status(500).json({
      success: false,
      message: "Falta configurar el origen permitido."
    });
  }

  if (origen !== permitido) {
    return res.status(403).json({
      success: false,
      message: "Origen no permitido."
    });
  }

  res.set({
    "Access-Control-Allow-Origin": permitido,
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type"
  });

  next();
}

app.options("/api/diagnostico", corsDiagnostico, (req, res) => {
  res.sendStatus(204);
});

app.post("/api/diagnostico", corsDiagnostico, async (req, res) => {
  const token = process.env.HUBSPOT_TOKEN;

  if (!token) {
    return res.status(500).json({
      success: false,
      message: "Falta configurar la conexión con HubSpot."
    });
  }

  if (!req.is("application/json")) {
    return res.status(415).json({
      success: false,
      message: "La solicitud debe enviarse como JSON."
    });
  }

  let email;
  let properties;

  try {
    const body = req.body;

    if (!body || typeof body !== "object" || Array.isArray(body)) {
      throw new Error("Solicitud inválida.");
    }

    function texto(campo, maximo, obligatorio = false) {
      const original = body[campo] ?? "";

      if (typeof original !== "string") {
        throw new Error(`El campo ${campo} debe ser texto.`);
      }

      const valor = original.trim();

      if (obligatorio && !valor) {
        throw new Error(`El campo ${campo} es requerido.`);
      }

      if (valor.length > maximo) {
        throw new Error(
          `El campo ${campo} supera ${maximo} caracteres.`
        );
      }

      return valor;
    }

    email = texto("email", 254, true).toLowerCase();

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      throw new Error("El correo electrónico no es válido.");
    }

    const servicio = texto("servicio_consultoria", 250, true);
    const contexto = texto("contexto_consultoria", 5000);

    properties = {
      firstname: texto("firstname", 100, true),
      lastname: texto("lastname", 100, true),
      phone: texto("phone", 50, true),
      city: texto("city", 100, true),
      state: texto("state", 100, true),
      country: texto("country", 100, true),
      message: [
        "Solicitud de Consultoría Empresarial en Boardroom Business School",
        `Servicio de interés: ${servicio}`,
        `Empresa, cargo y contexto: ${contexto || "No especificado"}`,
        `Fecha: ${new Date().toISOString()}`
      ].join("\n\n")
    };
  } catch (error) {
    return res.status(400).json({
      success: false,
      message: error.message
    });
  }

  async function guardar(method, url, valores) {
    return fetch(url, {
      method,
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ properties: valores }),
      signal: AbortSignal.timeout(15000)
    });
  }

  try {
    const urlPorEmail =
      `${HUBSPOT_CONTACTS_URL}/${encodeURIComponent(email)}?idProperty=email`;

    let respuesta = await guardar("PATCH", urlPorEmail, properties);

    if (respuesta.status === 404) {
      respuesta = await guardar("POST", HUBSPOT_CONTACTS_URL, {
        ...properties,
        email
      });

      // Posible creación simultánea del mismo contacto.
      if (respuesta.status === 409) {
        respuesta = await guardar("PATCH", urlPorEmail, properties);
      }
    }

    if (!respuesta.ok) {
      console.error("Error de HubSpot:", respuesta.status);

      return res.status(respuesta.status === 429 ? 503 : 502).json({
        success: false,
        message: "No se pudo guardar la solicitud en HubSpot."
      });
    }

    return res.status(200).json({
      success: true,
      message:
        "Solicitud recibida correctamente. Nos pondremos en contacto contigo."
    });
  } catch (error) {
    console.error("Fallo de conexión con HubSpot:", error.name);

    return res.status(502).json({
      success: false,
      message:
        "No pudimos confirmar el guardado. Verifica antes de reenviar."
    });
  }
});
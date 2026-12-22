// --- MIDDLEWARE DE AUTENTICACIÓN DE SESIÓN ---
const jwt = require('jsonwebtoken');

function getJwtSecret() {
  const secret = process.env.JWT_SECRET;
  if (!secret || typeof secret !== 'string' || secret.trim().length < 16) {
    throw new Error('JWT_SECRET no está configurado o es inseguro en el entorno.');
  }
  return secret.trim();
}

function verifySession(req, res, next) {
  let jwtSecret;
  try {
    jwtSecret = getJwtSecret();
  } catch (err) {
    console.error('Error de configuración de sesión:', err.message);
    return res.status(500).json({
      success: false,
      message: 'Error de configuración de autenticación en el servidor.',
    });
  }

  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.setHeader('WWW-Authenticate', 'Bearer realm="BoardroomSession"');
    return res.status(401).json({
      success: false,
      message: 'Acceso no autorizado. Token de sesión no proporcionado.',
    });
  }

  const token = authHeader.slice(7).trim();

  try {
    const decoded = jwt.verify(token, jwtSecret);

    if (!decoded || typeof decoded !== 'object' || !decoded.contactId) {
      return res.status(403).json({
        success: false,
        message: 'Token de sesión inválido.',
      });
    }

    if (decoded.purpose === 'password_reset') {
      return res.status(403).json({
        success: false,
        message: 'Token no válido para esta operación.',
      });
    }

    req.user = {
      contactId: String(decoded.contactId).trim(),
      email: decoded.email ? String(decoded.email).trim().toLowerCase() : null,
      user_role: decoded.user_role || decoded.rol || decoded.role || null,
      is_staff: Boolean(decoded.is_staff),
      es_alcance_global: Boolean(decoded.es_alcance_global),
      franquicia_id: decoded.franquicia_id || null,
      rol_id: decoded.rol_id ?? null,
      usuario_id: decoded.usuario_id || null,
    };

    return next();
  } catch (error) {
    res.setHeader('WWW-Authenticate', 'Bearer realm="BoardroomSession", error="invalid_token"');
    return res.status(401).json({
      success: false,
      message: 'Tu sesión ha expirado o es inválida. Inicia sesión nuevamente.',
    });
  }
}

// --- API CAMBIO DE CONTRASEÑA PROTEGIDA CON MIDDLEWARE ---
app.post('/api/change-password', verifySession, async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  const { contactId } = req.user;

  if (
    typeof currentPassword !== 'string' ||
    !currentPassword ||
    typeof newPassword !== 'string' ||
    !newPassword
  ) {
    return res.status(400).json({
      success: false,
      message: 'La contraseña actual y la nueva contraseña son requeridas.',
    });
  }

  if (newPassword.length < 8) {
    return res.status(400).json({
      success: false,
      message: 'La nueva contraseña debe tener al menos 8 caracteres.',
    });
  }

  if (currentPassword === newPassword) {
    return res.status(400).json({
      success: false,
      message: 'La nueva contraseña debe ser diferente a la contraseña actual.',
    });
  }

  try {
    // 1. Obtener el password_hash actual desde HubSpot usando el contactId de la sesión
    const getContactResponse = await hubspotClient.apiRequest({
      method: 'GET',
      path: `/crm/objects/2026-03/contacts/${encodeURIComponent(contactId)}?properties=password_hash`,
    });

    const contactData = await getContactResponse.json();
    const storedHash = contactData.properties?.password_hash;

    if (!storedHash || typeof storedHash !== 'string') {
      return res.status(400).json({
        success: false,
        message: 'La cuenta no tiene una contraseña configurada.',
      });
    }

    // 2. Comparar la contraseña actual ingresada con el hash almacenado
    const isCurrentValid = await bcrypt.compare(currentPassword, storedHash);
    if (!isCurrentValid) {
      return res.status(401).json({
        success: false,
        message: 'La contraseña actual es incorrecta.',
      });
    }

    // 3. Hashear y actualizar la nueva contraseña en HubSpot
    const hashedNewPassword = await bcrypt.hash(newPassword, 10);

    await hubspotClient.apiRequest({
      method: 'PATCH',
      path: `/crm/objects/2026-03/contacts/${encodeURIComponent(contactId)}`,
      body: {
        properties: {
          password_hash: hashedNewPassword,
        },
      },
    });

    return res.status(200).json({
      success: true,
      message: 'Tu contraseña ha sido actualizada con éxito.',
    });
  } catch (error) {
    console.error('Error en change-password:', {
      status: error.statusCode ?? error.code ?? 'UNKNOWN',
    });

    return res.status(500).json({
      success: false,
      message: 'Error interno al actualizar la contraseña en HubSpot.',
    });
  }
});

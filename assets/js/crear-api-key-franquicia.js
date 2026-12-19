require('dotenv').config();
const crypto = require('crypto');
const { Pool } = require('pg');

const pool = new Pool({
  user: process.env.DBUser,
  host: process.env.DBHost,
  database: process.env.DBB,
  password: process.env.DBPass,
  port: Number(process.env.DBPort) || 5432,
  ssl: process.env.DB_SSL === 'true' ? { rejectUnauthorized: false } : false,
});

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

async function main() {
  const identificador = (process.argv[2] || '').trim();
  const scopesArg = (process.argv[3] || 'leads:write,inscripciones:read').trim();

  if (!identificador) {
    console.error('Uso: node scripts/crear-api-key-franquicia.js <franquicia_uuid|slug> [scope1,scope2]');
    process.exit(1);
  }

  const scopes = scopesArg
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

  const client = await pool.connect();
  try {
    const esUuid = UUID_REGEX.test(identificador);
    const { rows: franqRows } = await client.query(
      esUuid
        ? `SELECT id, nombre, slug, estatus FROM public.franquicias WHERE id = $1::uuid LIMIT 1`
        : `SELECT id, nombre, slug, estatus FROM public.franquicias WHERE LOWER(slug) = LOWER($1) LIMIT 1`,
      [identificador]
    );

    if (!franqRows.length) {
      console.error('No se encontró la franquicia:', identificador);
      process.exit(1);
    }

    const franq = franqRows[0];
    const randomPart = crypto.randomBytes(24).toString('hex');
    const rawKey = `bbs_fk_${randomPart}`;
    const keyPrefix = rawKey.slice(0, 16);
    const keyHash = crypto.createHash('sha256').update(rawKey).digest('hex');

    const { rows: inserted } = await client.query(
      `INSERT INTO public.franquicia_api_keys (
         franquicia_id, key_prefix, key_hash, scopes, activa
       )
       VALUES ($1::uuid, $2, $3, $4::text[], TRUE)
       RETURNING id, key_prefix, scopes, activa, created_at`,
      [franq.id, keyPrefix, keyHash, scopes]
    );

    console.log('API Key creada (GUÁRDALA AHORA, NO SE VOLVERÁ A MOSTRAR):');
    console.log({
      franquicia: franq.nombre,
      slug: franq.slug,
      franquicia_id: franq.id,
      key_id: inserted[0].id,
      key_prefix: inserted[0].key_prefix,
      scopes: inserted[0].scopes,
      api_key: rawKey,
    });
  } finally {
    client.release();
    await pool.end();
  }
}

main().catch((err) => {
  console.error('Error creando API key:', err.message);
  process.exit(1);
});

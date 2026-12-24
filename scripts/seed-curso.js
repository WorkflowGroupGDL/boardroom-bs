import fs from 'fs';
import path from 'path';
import pg from 'pg';

const { Pool } = pg;

const jsonArg = process.argv[2] || 'curso.json';
const jsonPath = path.resolve(process.cwd(), jsonArg);

if (!fs.existsSync(jsonPath)) {
    console.error(`No se encontró el archivo JSON: ${jsonPath}`);
    process.exit(1);
}

let curso;
try {
    const raw = fs.readFileSync(jsonPath, 'utf8').replace(/^\uFEFF/, '');
    curso = JSON.parse(raw);
} catch (err) {
    console.error('JSON inválido en:', jsonPath);
    console.error(err.message);
    process.exit(1);
}

if (!curso || typeof curso !== 'object' || Array.isArray(curso)) {
    console.error('El JSON debe ser un objeto.');
    process.exit(1);
}

for (const campo of ['clave', 'titulo']) {
    if (!curso[campo] || String(curso[campo]).trim() === '') {
        console.error(`Falta el campo obligatorio "${campo}" en el JSON.`);
        process.exit(1);
    }
}

function sanitizeDatabaseUrl(rawUrl) {
    if (!rawUrl) return '';
    let cleaned = String(rawUrl).trim();
    cleaned = cleaned.replace(/^(DATABASE_URL=)+/i, '');
    cleaned = cleaned.replace(/^["']|["']$/g, '');
    cleaned = cleaned.replace(/;+$/g, '').trim();
    return cleaned;
}

const NUMERIC_TYPES = new Set([
    'smallint',
    'integer',
    'bigint',
    'numeric',
    'decimal',
    'real',
    'double precision',
]);

const NIVEL_MAP = {
    introductorio: 'Foundation',
    básico: 'Foundation',
    basico: 'Foundation',
};

function parseNumericValue(value, key, isInteger) {
    if (value === null || value === undefined) return null;
    if (typeof value === 'number') return Number.isFinite(value) ? value : null;
    if (typeof value !== 'string') return value;

    const trimmed = value.trim();
    if (trimmed === '') return null;

    const match = trimmed.match(
        /^(?:[$€£]|MXN|USD|EUR)?\s*([-+]?\d[\d,\s]*(?:\.\d+)?)\s*(?:MXN|USD|EUR|hrs?|horas?)?$/i
    );
    if (!match) {
        throw new Error(`La llave "${key}" tiene un valor no numérico para columna numérica: "${value}"`);
    }

    const normalized = match[1].replace(/[\s,]/g, '');
    const num = isInteger ? parseInt(normalized, 10) : Number(normalized);
    if (!Number.isFinite(num)) {
        throw new Error(`No se pudo convertir "${key}" (${value}) a número.`);
    }
    return num;
}

function parseBooleanValue(value) {
    if (typeof value === 'boolean') return value;
    if (typeof value === 'string') {
        const s = value.trim().toLowerCase();
        if (['true', '1', 'si', 'sí', 'yes', 'activo'].includes(s)) return true;
        if (['false', '0', 'no', 'inactivo'].includes(s)) return false;
    }
    return value;
}

async function getTableColumns(client) {
    const colsRes = await client.query(
        `SELECT column_name, data_type
         FROM information_schema.columns
         WHERE table_schema = 'public' AND table_name = 'cursos_diplomados'
         ORDER BY ordinal_position`
    );
    return colsRes.rows;
}

async function normalizePayloadForTable(client, obj, cols) {
    const colTypes = new Map(cols.map((r) => [r.column_name, r.data_type]));

    const out = {};
    for (const [key, value] of Object.entries(obj)) {
        if (key === 'id' && (value === '' || value === null || value === undefined)) {
            continue;
        }
        const dataType = colTypes.get(key);

        if (typeof value === 'string' && value.trim() === '') {
            out[key] = null;
            continue;
        }

        if (dataType && NUMERIC_TYPES.has(dataType)) {
            const isInt = ['smallint', 'integer', 'bigint'].includes(dataType);
            out[key] = parseNumericValue(value, key, isInt);
            continue;
        }

        if (dataType === 'boolean') {
            out[key] = parseBooleanValue(value);
            continue;
        }

        out[key] = typeof value === 'string' ? value.trim() : value;
    }

    if (typeof out.nivel === 'string') {
        const mapped = NIVEL_MAP[out.nivel.toLowerCase()];
        if (mapped) out.nivel = mapped;
    }

    if (out.precio_grupal === null || out.precio_grupal === undefined) {
        const fallbackPrecio =
            out.precio_grupo ??
            out.tarifa_grupal ??
            out.precio_1x1 ??
            out.precio_individual ??
            out.precio ??
            out.precio_regular ??
            out.precio_mxn ??
            null;
        if (fallbackPrecio !== null && fallbackPrecio !== undefined) {
            const isInt = ['smallint', 'integer', 'bigint'].includes(colTypes.get('precio_grupal') || '');
            out.precio_grupal = parseNumericValue(fallbackPrecio, 'precio_grupal', isInt);
        }
    }

    return out;
}

function buildUpsertSql(cols) {
    const colNames = cols.map((c) => c.column_name);
    const skipOnUpdate = new Set(['curso_id', 'clave', 'created_at']);

    const updateAssignments = colNames
        .filter((name) => !skipOnUpdate.has(name))
        .map((name) => {
            if (name === 'updated_at' || name === 'actualizado_en') {
                return `${name} = NOW()`;
            }
            return `${name} = EXCLUDED.${name}`;
        });

    return `
      INSERT INTO public.cursos_diplomados
      SELECT *
      FROM jsonb_populate_record(NULL::public.cursos_diplomados, $1::jsonb)
      ON CONFLICT (clave) DO UPDATE
      SET ${updateAssignments.join(',\n          ')}
      RETURNING curso_id, clave, titulo, nivel, modalidad, moneda, precio_1x1, precio_grupal, actualizado_en;
    `;
}

const databaseUrl = sanitizeDatabaseUrl(process.env.DATABASE_URL);
if (!databaseUrl) {
    console.error('Falta DATABASE_URL en el entorno (revisa .env o tu task de VS Code).');
    process.exit(1);
}

let parsedUrl;
try {
    parsedUrl = new URL(databaseUrl);
} catch (err) {
    console.error('DATABASE_URL no es una URL válida:', err.message);
    process.exit(1);
}

const rawDbName = parsedUrl.pathname.replace(/^\/+/, '');
const dbName = rawDbName === 'postgres' ? 'bbs' : rawDbName;

if (!dbName) {
    console.error('DATABASE_URL no especifica base de datos.');
    process.exit(1);
}

if (rawDbName === 'postgres') {
    parsedUrl.pathname = '/bbs';
    console.warn('Aviso: DATABASE_URL venía con /postgres; redirigiendo a /bbs.');
}

const pool = new Pool({
    connectionString: parsedUrl.toString(),
    ssl:
        parsedUrl.hostname === 'localhost' || parsedUrl.hostname === '127.0.0.1'
            ? false
            : { rejectUnauthorized: false },
});

async function run() {
    const client = await pool.connect();
    try {
        console.log(`Conectado a ${parsedUrl.hostname}/${dbName}`);
        const cols = await getTableColumns(client);
        const payload = await normalizePayloadForTable(client, curso, cols);
        const upsertSql = buildUpsertSql(cols);

        const res = await client.query(upsertSql, [JSON.stringify(payload)]);
        if (res.rowCount > 0) {
            console.log('Sincronizado correctamente:', res.rows[0]);
        } else {
            console.log(`Sin cambios para la clave "${curso.clave}".`);
        }
    } finally {
        client.release();
        await pool.end();
    }
}

run().catch((err) => {
    console.error('Error en PostgreSQL:', err.code || '', err.message);
    if (err.detail) console.error('Detalle:', err.detail);
    if (err.stack) console.error(err.stack);
    process.exit(1);
});

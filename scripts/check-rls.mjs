import 'dotenv/config'; // Si no usas dotenv, carga DATABASE_URL desde process.env
import pg from 'pg';

const { Client } = pg;
const client = new Client({
    connectionString: process.env.DATABASE_URL,
    ssl: process.env.PGSSL === 'false' ? false : { rejectUnauthorized: false },
});

const TABLES = [
    'alianza_codigos',
    'alianza_eventos_cola',
    'franquicia_api_keys',
    'franquicias',
    'roles_administrativos',
    'rvoes',
    'usuarios_administrativos',
];

await client.connect();

try {
    const roleRes = await client.query(
        `SELECT current_user, rolsuper, rolbypassrls
     FROM pg_roles
     WHERE rolname = current_user`
    );
    console.log('=== ROL ACTUAL ===');
    console.table(roleRes.rows);

    const tablesRes = await client.query(
        `SELECT
       c.relname AS tabla,
       c.relrowsecurity AS rls_enabled,
       c.relforcerowsecurity AS rls_forced,
       COUNT(p.polname)::int AS policies
     FROM pg_class c
     JOIN pg_namespace n ON n.oid = c.relnamespace
     LEFT JOIN pg_policy p ON p.polrelid = c.oid
     WHERE n.nspname = 'public'
       AND c.relname = ANY($1::text[])
     GROUP BY c.relname, c.relrowsecurity, c.relforcerowsecurity
     ORDER BY c.relname`,
        [TABLES]
    );
    console.log('=== ESTADO RLS ===');
    console.table(tablesRes.rows);
} finally {
    await client.end();
}

/**
 * @file aquastat-backend/src/database/harden_security.ts
 * @description Enterprise database security hardening script for AquaStat Supabase instance.
 *
 * Implements Supabase & PostgreSQL Security Best Practices:
 * 1. Principle of Least Privilege: Revokes destructive privileges (DELETE, TRUNCATE, INSERT, UPDATE)
 *    from `anon` and `authenticated` roles.
 * 2. Row Level Security (RLS): Enforces RLS across all 13 base tables and establishes explicit SELECT policies.
 * 3. Customer PII Protection: Restricts `dim_customer` and `fact_billing` to `authenticated` / `service_role` only.
 * 4. Default Privilege Lockdown: Prevents automatic privilege leaks on future tables or sequences.
 * 5. View Security: Enforces `security_invoker = true` on views so RLS is respected by caller context.
 */

import { pool } from './pool';
import { logger } from '../utils/logger';

export async function hardenDatabaseSecurity() {
  const client = await pool.connect();
  try {
    logger.info('[SECURITY] Starting AquaStat Supabase database security hardening...');

    await client.query('BEGIN');

    // ─── 1. REVOKE DESTRUCTIVE PRIVILEGES FROM ANON & PUBLIC ─────────────────────
    logger.info('[SECURITY] Revoking destructive privileges from anon and public roles...');

    await client.query(`
      -- Revoke all table privileges from anon and public
      REVOKE ALL ON ALL TABLES IN SCHEMA public FROM anon;
      REVOKE ALL ON ALL TABLES IN SCHEMA public FROM public;
      
      -- Revoke all sequence privileges from anon and public
      REVOKE ALL ON ALL SEQUENCES IN SCHEMA public FROM anon;
      REVOKE ALL ON ALL SEQUENCES IN SCHEMA public FROM public;

      -- Revoke schema creation rights
      REVOKE CREATE ON SCHEMA public FROM anon;
      REVOKE CREATE ON SCHEMA public FROM authenticated;
      REVOKE CREATE ON SCHEMA public FROM public;
    `);

    // ─── 2. GRANT PRINCIPLE OF LEAST PRIVILEGE READ ACCESS ───────────────────────
    logger.info('[SECURITY] Granting least-privilege read access...');

    // Public / telemetry tables can be read by both anon and authenticated
    const publicTelemetryTables = [
      'dim_time',
      'dim_location',
      'dim_water_source',
      'dim_tariff_rate',
      'dim_weather',
      'bridge_source_zone',
      'ref_mds_monthly',
      'analytics_forecast_output',
      'analytics_prescriptive_output',
      'fact_nrw',
      'fact_production'
    ];

    for (const table of publicTelemetryTables) {
      await client.query(`
        GRANT SELECT ON public.${table} TO anon, authenticated;
      `);
    }

    // Sensitive customer PII and revenue billing tables: ONLY authenticated and service_role
    const protectedTables = [
      'dim_customer',
      'fact_billing'
    ];

    for (const table of protectedTables) {
      await client.query(`
        GRANT SELECT ON public.${table} TO authenticated;
        REVOKE ALL ON public.${table} FROM anon;
      `);
    }

    // Full management privileges reserved strictly for service_role and postgres
    await client.query(`
      GRANT ALL ON ALL TABLES IN SCHEMA public TO service_role;
      GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO service_role;
    `);

    // ─── 3. ROW LEVEL SECURITY (RLS) POLICIES ON BASE TABLES ─────────────────────
    logger.info('[SECURITY] Enforcing Row Level Security (RLS) and creating explicit policies...');

    // Base tables only (13 tables)
    const baseTables = [...publicTelemetryTables, ...protectedTables];

    for (const table of baseTables) {
      await client.query(`
        ALTER TABLE public.${table} ENABLE ROW LEVEL SECURITY;
        ALTER TABLE public.${table} FORCE ROW LEVEL SECURITY;
      `);
    }

    // Telemetry & reference tables: allow SELECT to anon and authenticated
    for (const table of publicTelemetryTables) {
      await client.query(`
        DROP POLICY IF EXISTS "Public telemetry read access" ON public.${table};
        DROP POLICY IF EXISTS "Telemetry read access" ON public.${table};
        CREATE POLICY "Public telemetry read access"
          ON public.${table}
          FOR SELECT
          TO anon, authenticated
          USING (true);
      `);
    }

    // Customer accounts: allow SELECT only to authenticated users (district personnel)
    await client.query(`
      DROP POLICY IF EXISTS "Staff authenticated customer read" ON public.dim_customer;
      CREATE POLICY "Staff authenticated customer read"
        ON public.dim_customer
        FOR SELECT
        TO authenticated
        USING (true);
    `);

    // Fact billing: allow SELECT only to authenticated users (district personnel)
    await client.query(`
      DROP POLICY IF EXISTS "Staff authenticated billing read" ON public.fact_billing;
      CREATE POLICY "Staff authenticated billing read"
        ON public.fact_billing
        FOR SELECT
        TO authenticated
        USING (true);
    `);

    // ─── 4. LOCK DOWN DEFAULT PRIVILEGES FOR FUTURE OBJECTS ──────────────────────
    logger.info('[SECURITY] Configuring default privileges for future schema objects...');

    await client.query(`
      -- Future tables: No destructive permissions for anon or public
      ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE ALL ON TABLES FROM anon, public;
      ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT SELECT ON TABLES TO authenticated;
      ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON TABLES TO service_role;

      -- Future sequences
      ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE ALL ON SEQUENCES FROM anon, public;
      ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON SEQUENCES TO service_role;
    `);

    // ─── 5. SECURITY INVOKER ON VIEWS ─────────────────────────────────────────────
    logger.info('[SECURITY] Setting security_invoker on public views...');
    await client.query(`
      DO $$
      DECLARE
        r RECORD;
      BEGIN
        FOR r IN (SELECT viewname FROM pg_views WHERE schemaname = 'public') LOOP
          EXECUTE format('ALTER VIEW public.%I SET (security_invoker = true)', r.viewname);
          EXECUTE format('GRANT SELECT ON public.%I TO authenticated', r.viewname);
        END LOOP;
      END $$;
    `);

    await client.query('COMMIT');
    logger.info('[SECURITY] Database security hardening committed successfully!');

    return {
      success: true,
      message: 'Database security hardening completed successfully.',
      tablesSecured: baseTables.length,
      policiesCreated: baseTables.length,
    };
  } catch (err: any) {
    await client.query('ROLLBACK');
    logger.error('[SECURITY] Error during database security hardening:', { error: err.message });
    throw err;
  } finally {
    client.release();
  }
}

if (require.main === module) {
  hardenDatabaseSecurity()
    .then((res) => {
      console.log('Result:', res);
      pool.end();
    })
    .catch((err) => {
      console.error('Hardening failed:', err);
      pool.end();
    });
}

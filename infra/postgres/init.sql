-- Postgres init – Sistema Egresados Hexagonal Fase 0
-- Crea extensiones y verifica esquema
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Log init
DO $$ BEGIN
  RAISE NOTICE '✅ Postgres hex inicializado – egresados_hex DB lista para S1/S3';
END $$;

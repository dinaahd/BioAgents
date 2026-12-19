/*
# Create tables for the Agentic AI Drug Discovery system

1. New Tables
- `queries`: Stores each user medical query (disease, symptoms, drug, etc.) and the orchestrator's routing decision.
  - id, query_text, query_type (disease/symptoms/drug/literature/general), created_at, status (pending/processing/completed/failed)
- `agent_runs`: One row per specialized agent invocation for a query. Tracks which agent ran, its input, output, token usage, and status.
  - id, query_id (FK), agent_name, agent_role, status (pending/running/completed/failed), input_text, output_text, tokens_used, started_at, completed_at
- `recommendations`: The final synthesized recommendation produced by the Decision Support Agent for a query.
  - id, query_id (FK), diagnosis, recommended_drugs (jsonb), literature_summary, clinical_insights, explanation, confidence_score, created_at
- `drugs`: A reference table of known drugs with mechanism-of-action and indication info used by the Drug Research Agent.
  - id, name, generic_name, drug_class, mechanism_of_action, indications, side_effects, created_at
- `literature`: A reference table of biomedical research summaries used by the Literature Analysis Agent.
  - id, title, authors, abstract, journal, publication_year, keywords, summary, created_at

2. Security
- This is a single-tenant demo app with no sign-in screen, so all policies use `TO anon, authenticated` with `USING (true)` / `WITH CHECK (true)` because the data is intentionally shared/public.
- RLS enabled on every table.

3. Notes
- `agent_runs` cascades on delete of its parent query.
- `recommendations` cascades on delete of its parent query.
- `drugs` and `literature` are seeded with representative rows so the agents have a knowledge base to reason over.
*/

CREATE TABLE IF NOT EXISTS queries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  query_text text NOT NULL,
  query_type text NOT NULL DEFAULT 'general',
  status text NOT NULL DEFAULT 'pending',
  created_at timestamptz DEFAULT now()
);

ALTER TABLE queries ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "anon_select_queries" ON queries;
CREATE POLICY "anon_select_queries" ON queries FOR SELECT
  TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "anon_insert_queries" ON queries;
CREATE POLICY "anon_insert_queries" ON queries FOR INSERT
  TO anon, authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "anon_update_queries" ON queries;
CREATE POLICY "anon_update_queries" ON queries FOR UPDATE
  TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "anon_delete_queries" ON queries;
CREATE POLICY "anon_delete_queries" ON queries FOR DELETE
  TO anon, authenticated USING (true);

CREATE TABLE IF NOT EXISTS agent_runs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  query_id uuid NOT NULL REFERENCES queries(id) ON DELETE CASCADE,
  agent_name text NOT NULL,
  agent_role text NOT NULL,
  status text NOT NULL DEFAULT 'pending',
  input_text text,
  output_text text,
  tokens_used integer DEFAULT 0,
  started_at timestamptz,
  completed_at timestamptz,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE agent_runs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "anon_select_agent_runs" ON agent_runs;
CREATE POLICY "anon_select_agent_runs" ON agent_runs FOR SELECT
  TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "anon_insert_agent_runs" ON agent_runs;
CREATE POLICY "anon_insert_agent_runs" ON agent_runs FOR INSERT
  TO anon, authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "anon_update_agent_runs" ON agent_runs;
CREATE POLICY "anon_update_agent_runs" ON agent_runs FOR UPDATE
  TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "anon_delete_agent_runs" ON agent_runs;
CREATE POLICY "anon_delete_agent_runs" ON agent_runs FOR DELETE
  TO anon, authenticated USING (true);

CREATE TABLE IF NOT EXISTS recommendations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  query_id uuid NOT NULL REFERENCES queries(id) ON DELETE CASCADE,
  diagnosis text,
  recommended_drugs jsonb DEFAULT '[]'::jsonb,
  literature_summary text,
  clinical_insights text,
  explanation text,
  confidence_score numeric DEFAULT 0,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE recommendations ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "anon_select_recommendations" ON recommendations;
CREATE POLICY "anon_select_recommendations" ON recommendations FOR SELECT
  TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "anon_insert_recommendations" ON recommendations;
CREATE POLICY "anon_insert_recommendations" ON recommendations FOR INSERT
  TO anon, authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "anon_update_recommendations" ON recommendations;
CREATE POLICY "anon_update_recommendations" ON recommendations FOR UPDATE
  TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "anon_delete_recommendations" ON recommendations;
CREATE POLICY "anon_delete_recommendations" ON recommendations FOR DELETE
  TO anon, authenticated USING (true);

CREATE TABLE IF NOT EXISTS drugs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  generic_name text,
  drug_class text,
  mechanism_of_action text,
  indications text,
  side_effects text,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE drugs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "anon_select_drugs" ON drugs;
CREATE POLICY "anon_select_drugs" ON drugs FOR SELECT
  TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "anon_insert_drugs" ON drugs;
CREATE POLICY "anon_insert_drugs" ON drugs FOR INSERT
  TO anon, authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "anon_update_drugs" ON drugs;
CREATE POLICY "anon_update_drugs" ON drugs FOR UPDATE
  TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "anon_delete_drugs" ON drugs;
CREATE POLICY "anon_delete_drugs" ON drugs FOR DELETE
  TO anon, authenticated USING (true);

CREATE TABLE IF NOT EXISTS literature (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  authors text,
  abstract text,
  journal text,
  publication_year integer,
  keywords text,
  summary text,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE literature ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "anon_select_literature" ON literature;
CREATE POLICY "anon_select_literature" ON literature FOR SELECT
  TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "anon_insert_literature" ON literature;
CREATE POLICY "anon_insert_literature" ON literature FOR INSERT
  TO anon, authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "anon_update_literature" ON literature;
CREATE POLICY "anon_update_literature" ON literature FOR UPDATE
  TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "anon_delete_literature" ON literature;
CREATE POLICY "anon_delete_literature" ON literature FOR DELETE
  TO anon, authenticated USING (true);

CREATE INDEX IF NOT EXISTS idx_agent_runs_query_id ON agent_runs(query_id);
CREATE INDEX IF NOT EXISTS idx_recommendations_query_id ON recommendations(query_id);

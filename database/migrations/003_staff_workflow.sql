ALTER TABLE reports ADD COLUMN handling_role staff_role;
ALTER TABLE reports ADD COLUMN assigned_staff_id uuid REFERENCES staff_accounts (id);
ALTER TABLE reports ADD CONSTRAINT reports_assignment_only_for_handlers CHECK (
    (handling_role IS NULL AND assigned_staff_id IS NULL)
    OR (handling_role IS NOT NULL AND handling_role IN ('inti', 'pembina') AND assigned_staff_id IS NOT NULL)
);

CREATE FUNCTION normalize_staff_identity(value text) RETURNS text
LANGUAGE sql IMMUTABLE STRICT
AS $$ SELECT btrim(regexp_replace(lower(value), '[[:space:]]+', ' ', 'g')) $$;

CREATE TABLE staff_identity_aliases (
    identity_key text PRIMARY KEY CHECK (identity_key <> '' AND identity_key = normalize_staff_identity(identity_key)),
    staff_id uuid NOT NULL REFERENCES staff_accounts (id) ON DELETE CASCADE
);

CREATE VIEW report_staff_conflicts AS
SELECT DISTINCT p.report_id, a.id AS staff_id, a.role
FROM report_parties p
JOIN staff_accounts a ON a.username = normalize_staff_identity(p.identification)
    OR EXISTS (SELECT 1 FROM staff_identity_aliases i
        WHERE i.staff_id = a.id AND i.identity_key = normalize_staff_identity(p.identification));

CREATE VIEW report_staff_routes AS
SELECT r.id AS report_id, CASE
    WHEN EXISTS (SELECT 1 FROM report_staff_conflicts c WHERE c.report_id = r.id AND c.role = 'inti')
      OR EXISTS (SELECT 1 FROM report_parties p WHERE p.report_id = r.id AND p.kind = 'assistant' AND p.identity_unknown)
      OR (EXISTS (SELECT 1 FROM report_staff_conflicts c WHERE c.report_id = r.id AND c.role = 'admin')
          AND NOT EXISTS (SELECT 1 FROM staff_accounts a WHERE a.active AND a.role = 'admin'
              AND NOT EXISTS (SELECT 1 FROM report_staff_conflicts c WHERE c.report_id = r.id AND c.staff_id = a.id)))
    THEN 'pembina'::staff_role
    ELSE COALESCE(r.handling_role, 'admin'::staff_role)
END AS role
FROM reports r;

CREATE TABLE report_staff_actions (
    id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    report_id uuid NOT NULL REFERENCES reports (id) ON DELETE RESTRICT,
    actor_id uuid NOT NULL REFERENCES staff_accounts (id) ON DELETE RESTRICT,
    action text NOT NULL CHECK (action IN ('verify', 'assign', 'escalate', 'close', 'resolve')),
    assignee_id uuid REFERENCES staff_accounts (id) ON DELETE RESTRICT,
    reason varchar(1600),
    created_at timestamptz NOT NULL DEFAULT statement_timestamp()
);

CREATE INDEX report_staff_actions_report_id_id_idx ON report_staff_actions (report_id, id);

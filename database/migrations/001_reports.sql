CREATE TYPE reporter_kind AS ENUM ('assistant', 'participant');
CREATE TYPE report_category AS ENUM ('bribery', 'attendance', 'grades', 'other');
CREATE TYPE report_status AS ENUM (
    'received', 'under_review', 'needs_information',
    'in_progress', 'resolved', 'closed_without_action'
);

CREATE TABLE reports (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    tracking_code_hash bytea NOT NULL UNIQUE CHECK (octet_length(tracking_code_hash) = 32),
    reporter_kind reporter_kind NOT NULL,
    reporter_name varchar(160) CHECK (reporter_name ~ '[^[:space:]]'),
    reporter_class varchar(160) CHECK (reporter_class ~ '[^[:space:]]'),
    reporter_assistant_code varchar(160) CHECK (reporter_assistant_code ~ '[^[:space:]]'),
    incident_date date NOT NULL,
    incident_date_is_estimate boolean NOT NULL DEFAULT false,
    incident_context varchar(160) NOT NULL CHECK (incident_context ~ '[^[:space:]]'),
    category report_category NOT NULL,
    chronology varchar(3000) NOT NULL CHECK (chronology ~ '[^[:space:]]'),
    evidence_description varchar(1800) NOT NULL CHECK (evidence_description ~ '[^[:space:]]'),
    confirmed_at timestamptz NOT NULL,
    created_at timestamptz NOT NULL DEFAULT statement_timestamp(),
    status report_status NOT NULL DEFAULT 'received',
    closure_summary varchar(1600) CHECK (closure_summary ~ '[^[:space:]]'),
    CONSTRAINT reporter_fields_match_kind CHECK (
        (reporter_kind = 'assistant' AND reporter_class IS NULL)
        OR (reporter_kind = 'participant' AND reporter_assistant_code IS NULL)
    ),
    CONSTRAINT closure_summary_matches_status CHECK (
        (status IN ('resolved', 'closed_without_action')) = (closure_summary IS NOT NULL)
    )
);

CREATE INDEX reports_status_created_at_idx ON reports (status, created_at DESC);

CREATE TABLE report_parties (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    report_id uuid NOT NULL REFERENCES reports(id) ON DELETE RESTRICT,
    position integer NOT NULL CHECK (position > 0),
    kind reporter_kind NOT NULL,
    identification varchar(160) NOT NULL CHECK (identification ~ '[^[:space:]]'),
    identity_unknown boolean NOT NULL DEFAULT false,
    UNIQUE (report_id, position)
);

CREATE TABLE report_attachments (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    report_id uuid NOT NULL REFERENCES reports(id) ON DELETE RESTRICT,
    storage_key uuid NOT NULL DEFAULT gen_random_uuid() UNIQUE,
    original_filename varchar(255) NOT NULL CHECK (original_filename ~ '[^[:space:]]'),
    media_type text NOT NULL CHECK (media_type IN ('image/jpeg', 'image/png', 'image/webp')),
    size_bytes bigint NOT NULL CHECK (size_bytes > 0),
    created_at timestamptz NOT NULL DEFAULT statement_timestamp()
);

CREATE INDEX report_attachments_report_id_idx ON report_attachments (report_id);

CREATE TABLE report_status_history (
    id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    report_id uuid NOT NULL REFERENCES reports(id) ON DELETE RESTRICT,
    previous_status report_status,
    status report_status NOT NULL,
    changed_at timestamptz NOT NULL DEFAULT statement_timestamp(),
    CHECK (previous_status IS NULL OR previous_status <> status)
);

CREATE INDEX report_status_history_report_id_id_idx ON report_status_history (report_id, id);

CREATE FUNCTION record_report_status() RETURNS trigger
LANGUAGE plpgsql
SET search_path = pg_catalog, public
AS $$
BEGIN
    IF TG_OP = 'INSERT' THEN
        INSERT INTO public.report_status_history (report_id, status)
        VALUES (NEW.id, NEW.status);
    ELSIF OLD.status IS DISTINCT FROM NEW.status THEN
        INSERT INTO public.report_status_history (report_id, previous_status, status)
        VALUES (NEW.id, OLD.status, NEW.status);
    END IF;
    RETURN NEW;
END;
$$;

CREATE TRIGGER report_status_history_trigger
AFTER INSERT OR UPDATE OF status ON reports
FOR EACH ROW EXECUTE FUNCTION record_report_status();

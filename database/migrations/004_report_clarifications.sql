CREATE TABLE report_messages (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    report_id uuid NOT NULL REFERENCES reports (id) ON DELETE RESTRICT,
    staff_id uuid REFERENCES staff_accounts (id) ON DELETE RESTRICT,
    body varchar(1600) NOT NULL CHECK (body ~ '[^[:space:]]'),
    reply_to_id uuid UNIQUE,
    resume_status report_status,
    reply_digest bytea CHECK (octet_length(reply_digest) = 32),
    created_at timestamptz NOT NULL DEFAULT statement_timestamp(),
    UNIQUE (report_id, id),
    FOREIGN KEY (report_id, reply_to_id) REFERENCES report_messages (report_id, id) ON DELETE RESTRICT,
    CONSTRAINT report_message_sender_shape CHECK (
        (staff_id IS NOT NULL AND reply_to_id IS NULL AND reply_digest IS NULL
            AND resume_status IS NOT NULL AND resume_status IN ('under_review', 'in_progress'))
        OR (staff_id IS NULL AND reply_to_id IS NOT NULL AND reply_digest IS NOT NULL AND resume_status IS NULL)
    ),
    CHECK (id IS DISTINCT FROM reply_to_id)
);

CREATE INDEX report_messages_report_order_idx ON report_messages (report_id, created_at, id);

ALTER TABLE report_attachments ADD COLUMN message_id uuid;
ALTER TABLE report_attachments ADD FOREIGN KEY (report_id, message_id)
    REFERENCES report_messages (report_id, id) ON DELETE RESTRICT;

CREATE TABLE report_internal_notes (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    report_id uuid NOT NULL REFERENCES reports (id) ON DELETE RESTRICT,
    staff_id uuid NOT NULL REFERENCES staff_accounts (id) ON DELETE RESTRICT,
    body varchar(1600) NOT NULL CHECK (body ~ '[^[:space:]]'),
    created_at timestamptz NOT NULL DEFAULT statement_timestamp()
);

CREATE INDEX report_internal_notes_report_order_idx ON report_internal_notes (report_id, created_at, id);

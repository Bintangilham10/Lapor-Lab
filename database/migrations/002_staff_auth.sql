CREATE TYPE staff_role AS ENUM ('admin', 'inti', 'pembina');

CREATE TABLE staff_accounts (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    username varchar(40) NOT NULL UNIQUE CHECK (username ~ '^[a-z0-9][a-z0-9_.-]{2,39}$'),
    password_hash text NOT NULL CHECK (password_hash LIKE '$argon2id$%'),
    role staff_role NOT NULL,
    active boolean NOT NULL DEFAULT true,
    created_at timestamptz NOT NULL DEFAULT statement_timestamp()
);

CREATE TABLE staff_sessions (
    sid varchar PRIMARY KEY,
    sess json NOT NULL,
    expire timestamp NOT NULL
);

CREATE INDEX staff_sessions_expire_idx ON staff_sessions (expire);

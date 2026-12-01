-- Uploaded bytes, kept in the database instead of the container's disk.
--
-- Every deploy replaces the container, and with it the uploads directory, so
-- an owner's photos 500'd as soon as the next release shipped. The row is the
-- copy of record now: `/uploads/<key>` reads it here first and only falls back
-- to the file on disk (a local dev convenience, and any file written before
-- this table existed).
CREATE TABLE IF NOT EXISTS uploaded_files (
  key TEXT PRIMARY KEY,
  content_type TEXT NOT NULL,
  bytes BYTEA NOT NULL,
  created_at TEXT NOT NULL
);

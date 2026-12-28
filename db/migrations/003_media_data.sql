-- Isi gambar disimpan di database bila MEDIA_STORE=db (hosting tanpa disk permanen).
ALTER TABLE media ADD COLUMN IF NOT EXISTS data BYTEA;
CREATE INDEX IF NOT EXISTS media_path_idx ON media (path);

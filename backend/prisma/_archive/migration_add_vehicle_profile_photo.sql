-- Foto de perfil do veículo (opcional, referência a files.id; UNIQUE para relação 1:1)
ALTER TABLE vehicles ADD COLUMN IF NOT EXISTS profile_photo_id TEXT REFERENCES files(id) ON DELETE SET NULL;

CREATE UNIQUE INDEX IF NOT EXISTS vehicles_profile_photo_id_key ON vehicles(profile_photo_id) WHERE profile_photo_id IS NOT NULL;

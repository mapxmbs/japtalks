-- Token para link "Enviar localização" (motorista envia posição sem login)
ALTER TABLE vehicles ADD COLUMN IF NOT EXISTS location_link_token TEXT UNIQUE;

CREATE UNIQUE INDEX IF NOT EXISTS vehicles_location_link_token_key ON vehicles (location_link_token) WHERE location_link_token IS NOT NULL;

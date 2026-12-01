-- Bascule live_url en HTTPS (reverse proxy Caddy + sslip.io) pour corriger
-- le blocage mixed content sur le site HTTPS (dropzone-dj.vercel.app).
UPDATE profiles
SET live_url = 'https://134.209.206.13.sslip.io/' || radio_stream_mount
WHERE radio_stream_mount IS NOT NULL;

-- Optional poster image for an event. Without one, the web app draws a generated cover.
ALTER TABLE events ADD COLUMN cover_image_url text CHECK (length(cover_image_url) <= 500);

-- Data only, no change to the tables.
-- The demo gallery held 18 stock photos named as if they were taken at RUPP.
-- Remove them. To put them back, run docs/restore-gallery.sql
DELETE FROM "GalleryImage" WHERE "id" ~ '^g-[0-9]+$' AND "url" LIKE 'https://images.unsplash.com/%';

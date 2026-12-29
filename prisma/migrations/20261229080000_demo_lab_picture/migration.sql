-- Data only, no change to the tables.
-- One more Unsplash picture in the demo data was taken down.
-- Where the new one comes from: docs/DEMO_PICTURES.md
UPDATE "GalleryImage"
SET "title" = 'Microscopes in a Laboratory', "description" = 'Free stock picture from Unsplash.', "author" = 'Unsplash',
    "url" = replace("url", 'photo-1532187863486-abf9dbbb1b0f', 'photo-1518152006812-edab29b069ac'),
    "thumbnail" = replace("thumbnail", 'photo-1532187863486-abf9dbbb1b0f', 'photo-1518152006812-edab29b069ac')
WHERE "url" LIKE '%photo-1532187863486-abf9dbbb1b0f%';

UPDATE "Department"
SET "coverImage" = replace("coverImage", 'photo-1532187863486-abf9dbbb1b0f', 'photo-1518152006812-edab29b069ac')
WHERE "coverImage" LIKE '%photo-1532187863486-abf9dbbb1b0f%';

-- Data only, no change to the tables.
-- Four Unsplash pictures in the demo data were taken down. Use others that still
-- open. Where they come from: docs/DEMO_PICTURES.md

-- This one had the name of a campus building. The new picture is a stock photo.
UPDATE "GalleryImage"
SET "title" = 'Open Books in a Library', "description" = 'Free stock picture from Unsplash.', "author" = 'Unsplash'
WHERE "id" = 'g-0' AND "url" LIKE '%photo-1523050854058-%';

UPDATE "Project" SET "coverImage" = replace("coverImage", 'photo-1518709268805-4e9042af2176', 'photo-1555066931-4365d14bab8c') WHERE "coverImage" LIKE '%photo-1518709268805-4e9042af2176%';
UPDATE "Content" SET "coverImage" = replace("coverImage", 'photo-1518709268805-4e9042af2176', 'photo-1555066931-4365d14bab8c') WHERE "coverImage" LIKE '%photo-1518709268805-4e9042af2176%';
UPDATE "Content" SET "gallery" = replace("gallery", 'photo-1518709268805-4e9042af2176', 'photo-1555066931-4365d14bab8c') WHERE "gallery" LIKE '%photo-1518709268805-4e9042af2176%';
UPDATE "Meeting" SET "coverImage" = replace("coverImage", 'photo-1518709268805-4e9042af2176', 'photo-1555066931-4365d14bab8c') WHERE "coverImage" LIKE '%photo-1518709268805-4e9042af2176%';
UPDATE "GalleryImage" SET "url" = replace("url", 'photo-1518709268805-4e9042af2176', 'photo-1555066931-4365d14bab8c') WHERE "url" LIKE '%photo-1518709268805-4e9042af2176%';
UPDATE "GalleryImage" SET "thumbnail" = replace("thumbnail", 'photo-1518709268805-4e9042af2176', 'photo-1555066931-4365d14bab8c') WHERE "thumbnail" LIKE '%photo-1518709268805-4e9042af2176%';

UPDATE "Project" SET "coverImage" = replace("coverImage", 'photo-1639762681485-074b5f9389e8', 'photo-1558494949-ef010cbdcc31') WHERE "coverImage" LIKE '%photo-1639762681485-074b5f9389e8%';
UPDATE "Content" SET "coverImage" = replace("coverImage", 'photo-1639762681485-074b5f9389e8', 'photo-1558494949-ef010cbdcc31') WHERE "coverImage" LIKE '%photo-1639762681485-074b5f9389e8%';
UPDATE "Content" SET "gallery" = replace("gallery", 'photo-1639762681485-074b5f9389e8', 'photo-1558494949-ef010cbdcc31') WHERE "gallery" LIKE '%photo-1639762681485-074b5f9389e8%';
UPDATE "Meeting" SET "coverImage" = replace("coverImage", 'photo-1639762681485-074b5f9389e8', 'photo-1558494949-ef010cbdcc31') WHERE "coverImage" LIKE '%photo-1639762681485-074b5f9389e8%';
UPDATE "GalleryImage" SET "url" = replace("url", 'photo-1639762681485-074b5f9389e8', 'photo-1558494949-ef010cbdcc31') WHERE "url" LIKE '%photo-1639762681485-074b5f9389e8%';
UPDATE "GalleryImage" SET "thumbnail" = replace("thumbnail", 'photo-1639762681485-074b5f9389e8', 'photo-1558494949-ef010cbdcc31') WHERE "thumbnail" LIKE '%photo-1639762681485-074b5f9389e8%';

UPDATE "Project" SET "coverImage" = replace("coverImage", 'photo-1524178232363-1fbf6f419005', 'photo-1434030216411-0b793f4b4173') WHERE "coverImage" LIKE '%photo-1524178232363-1fbf6f419005%';
UPDATE "Content" SET "coverImage" = replace("coverImage", 'photo-1524178232363-1fbf6f419005', 'photo-1434030216411-0b793f4b4173') WHERE "coverImage" LIKE '%photo-1524178232363-1fbf6f419005%';
UPDATE "Content" SET "gallery" = replace("gallery", 'photo-1524178232363-1fbf6f419005', 'photo-1434030216411-0b793f4b4173') WHERE "gallery" LIKE '%photo-1524178232363-1fbf6f419005%';
UPDATE "Meeting" SET "coverImage" = replace("coverImage", 'photo-1524178232363-1fbf6f419005', 'photo-1434030216411-0b793f4b4173') WHERE "coverImage" LIKE '%photo-1524178232363-1fbf6f419005%';
UPDATE "GalleryImage" SET "url" = replace("url", 'photo-1524178232363-1fbf6f419005', 'photo-1434030216411-0b793f4b4173') WHERE "url" LIKE '%photo-1524178232363-1fbf6f419005%';
UPDATE "GalleryImage" SET "thumbnail" = replace("thumbnail", 'photo-1524178232363-1fbf6f419005', 'photo-1434030216411-0b793f4b4173') WHERE "thumbnail" LIKE '%photo-1524178232363-1fbf6f419005%';

UPDATE "Project" SET "coverImage" = replace("coverImage", 'photo-1523050854058-8df90110c9f1', 'photo-1456513080510-7bf3a84b82f8') WHERE "coverImage" LIKE '%photo-1523050854058-8df90110c9f1%';
UPDATE "Content" SET "coverImage" = replace("coverImage", 'photo-1523050854058-8df90110c9f1', 'photo-1456513080510-7bf3a84b82f8') WHERE "coverImage" LIKE '%photo-1523050854058-8df90110c9f1%';
UPDATE "Content" SET "gallery" = replace("gallery", 'photo-1523050854058-8df90110c9f1', 'photo-1456513080510-7bf3a84b82f8') WHERE "gallery" LIKE '%photo-1523050854058-8df90110c9f1%';
UPDATE "Meeting" SET "coverImage" = replace("coverImage", 'photo-1523050854058-8df90110c9f1', 'photo-1456513080510-7bf3a84b82f8') WHERE "coverImage" LIKE '%photo-1523050854058-8df90110c9f1%';
UPDATE "GalleryImage" SET "url" = replace("url", 'photo-1523050854058-8df90110c9f1', 'photo-1456513080510-7bf3a84b82f8') WHERE "url" LIKE '%photo-1523050854058-8df90110c9f1%';
UPDATE "GalleryImage" SET "thumbnail" = replace("thumbnail", 'photo-1523050854058-8df90110c9f1', 'photo-1456513080510-7bf3a84b82f8') WHERE "thumbnail" LIKE '%photo-1523050854058-8df90110c9f1%';

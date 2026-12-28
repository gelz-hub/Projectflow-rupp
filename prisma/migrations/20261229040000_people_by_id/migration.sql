-- Data only, no change to the tables.

-- 1. Meetings: who may open a meeting now depends on user ids, not on names that
--    people can change. Add the id where exactly one account has that name.
UPDATE "Meeting" m
SET "participants" = (
  SELECT jsonb_agg(
    CASE WHEN p ? 'id' OR one.id IS NULL THEN p ELSE p || jsonb_build_object('id', one.id) END
    ORDER BY t.n
  )::text
  FROM jsonb_array_elements(m."participants"::jsonb) WITH ORDINALITY AS t(p, n)
  LEFT JOIN (SELECT "name", min("id") AS id FROM "User" GROUP BY "name" HAVING count(*) = 1) one ON one."name" = t.p ->> 'name'
)
WHERE m."participants" LIKE '[{%';

-- 2. Notices for everybody were one shared row, so one person could delete it for
--    all. Give each person who can sign in a copy, then remove the shared rows.
INSERT INTO "Notification" ("id", "recipientId", "actorId", "actorName", "actorAvatar", "message", "type", "priority", "read", "archived", "link", "imageUrl", "createdAt")
SELECT n."id" || ':' || u."id", u."id", n."actorId", n."actorName", n."actorAvatar", n."message", n."type", n."priority", n."read", n."archived", n."link", n."imageUrl", n."createdAt"
FROM "Notification" n CROSS JOIN "User" u
WHERE n."recipientId" IS NULL AND u."role" <> 'FACULTY'
ON CONFLICT ("id") DO NOTHING;

DELETE FROM "Notification" WHERE "recipientId" IS NULL;

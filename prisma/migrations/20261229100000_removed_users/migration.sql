-- Removing a person hides them and stops them from signing in. Their work stays.
ALTER TABLE "User" ADD COLUMN "removedAt" TIMESTAMP(3);

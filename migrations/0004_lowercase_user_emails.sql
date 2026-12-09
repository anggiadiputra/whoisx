-- Sign-in looks accounts up by lower-case email, but accounts created from the Users page
-- kept the email as typed, so "Budi@example.com" could never sign in. Lower-case them.
-- Skipped when the lower-case address already belongs to another account (resolve those by hand).
UPDATE "users"
SET "email" = lower("email")
WHERE "email" <> lower("email")
  AND lower("email") NOT IN (SELECT "email" FROM "users");

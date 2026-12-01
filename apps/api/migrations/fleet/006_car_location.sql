-- Where each car is rented from.
--
-- Until now a car was rented wherever its owner lived: the fleet table carried
-- no location at all, and search matched `auth.users.city`. An owner keeping a
-- car in a second city had no way to say so, and every listing of theirs was
-- filtered out of that city's search. Both columns are nullable on purpose —
-- empty means "use the owner's own city", which is exactly the old behaviour.
ALTER TABLE cars ADD COLUMN IF NOT EXISTS city TEXT;
ALTER TABLE cars ADD COLUMN IF NOT EXISTS state TEXT;

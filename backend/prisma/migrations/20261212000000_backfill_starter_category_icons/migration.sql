-- Starter categories were seeded without an icon, so every chip fell back to
-- the same grey cart glyph. Give the rows that already exist the same icons the
-- seed now writes. Only rows that have no icon yet are touched, and only when
-- the name matches a starter category exactly.
UPDATE "Category" AS c
SET icon = v.icon
FROM (
  VALUES
    ('Salary', 'cash'),
    ('Other income', 'trending-up'),
    ('Food & Dining', 'restaurant'),
    ('Transport', 'car'),
    ('Shopping', 'cart'),
    ('Bills & Utilities', 'receipt')
) AS v(name, icon)
WHERE c.name = v.name
  AND c.icon IS NULL;

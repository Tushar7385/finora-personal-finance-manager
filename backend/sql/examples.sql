-- Connect with: psql "$DATABASE_URL"
-- Replace this value with the id of a user in your local database.
\set user_id 1

-- Inspect the application tables.
SELECT table_name
FROM information_schema.tables
WHERE table_schema = 'public'
  AND table_name IN ('users', 'transactions', 'budgets')
ORDER BY table_name;

-- Review this user's recorded income, expenses, and net balance for this month.
SELECT
    type,
    SUM(amount) AS total
FROM transactions
WHERE user_id = :user_id
  AND date >= DATE_TRUNC('month', CURRENT_DATE)::date
  AND date < (DATE_TRUNC('month', CURRENT_DATE) + INTERVAL '1 month')::date
GROUP BY type
ORDER BY type;

-- Compare monthly category budgets with recorded expenses.
SELECT
    b.category,
    b.amount AS budget_limit,
    COALESCE(SUM(t.amount), 0) AS spent,
    b.amount - COALESCE(SUM(t.amount), 0) AS remaining
FROM budgets AS b
LEFT JOIN transactions AS t
    ON t.user_id = b.user_id
   AND LOWER(TRIM(t.category)) = LOWER(TRIM(b.category))
   AND t.type = 'expense'
   AND t.date >= b.month
   AND t.date < (b.month + INTERVAL '1 month')::date
WHERE b.user_id = :user_id
  AND b.month = DATE_TRUNC('month', CURRENT_DATE)::date
GROUP BY b.id, b.category, b.amount
ORDER BY LOWER(b.category);

import { Category, Expense, Summary } from './types';

// Local time on purpose: toISOString() is UTC and gives the wrong month around midnight at a month boundary.
function localMonth(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
}

export function buildSummary(expenses: Expense[], categories: Category[], now: Date): Summary {
  const month = localMonth(now);
  const centsByCategory = new Map<number | null, number>();

  // Amounts are added in whole cents to avoid floating-point errors.
  for (const expense of expenses) {
    if (!expense.date.startsWith(`${month}-`)) continue;
    const cents = centsByCategory.get(expense.category_id) ?? 0;
    centsByCategory.set(expense.category_id, cents + Math.round(expense.amount * 100));
  }

  const spent = (categoryId: number | null) => (centsByCategory.get(categoryId) ?? 0) / 100;

  return {
    month,
    categories: categories.map((c) => ({
      category_id: c.id,
      name: c.name,
      monthly_limit: c.monthly_limit,
      spent: spent(c.id),
    })),
    uncategorised_spent: spent(null),
  };
}

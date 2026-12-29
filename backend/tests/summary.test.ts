import { describe, it, expect } from 'vitest';
import { buildSummary } from '../src/summary';
import { Category, Expense } from '../src/types';

const food: Category = { id: 1, name: 'Food', monthly_limit: 100, created_at: '2024-01-01T00:00:00.000Z' };
const now = new Date(2024, 2, 15); // 15 March 2024, local time

function expense(date: string, amount: number, category_id: number | null = 1): Expense {
  return { id: 1, description: 'x', amount, date, category_id, created_at: '2024-01-01T00:00:00.000Z' };
}

describe('buildSummary', () => {
  it('counts the first and last day of the month but not the adjacent months or other years', () => {
    const summary = buildSummary(
      [
        expense('2024-02-29', 1),
        expense('2024-03-01', 2),
        expense('2024-03-31', 4),
        expense('2024-04-01', 8),
        expense('2023-03-15', 16),
      ],
      [food],
      now
    );

    expect(summary.month).toBe('2024-03');
    expect(summary.categories[0].spent).toBe(6);
  });

  it('uses the local month at both ends of a month', () => {
    expect(buildSummary([], [], new Date(2024, 2, 1, 0, 0)).month).toBe('2024-03');
    expect(buildSummary([], [], new Date(2024, 2, 31, 23, 59)).month).toBe('2024-03');
  });

  it('adds amounts without floating-point errors', () => {
    const summary = buildSummary([expense('2024-03-01', 0.1), expense('2024-03-02', 0.2)], [food], now);

    expect(summary.categories[0].spent).toBe(0.3);
  });

  it('shows 0 for unused categories and totals uncategorised spending separately', () => {
    const summary = buildSummary(
      [expense('2024-03-01', 5, null), expense('2024-03-02', 7, null), expense('2024-02-01', 9, null)],
      [food],
      now
    );

    expect(summary.categories).toEqual([{ category_id: 1, name: 'Food', monthly_limit: 100, spent: 0 }]);
    expect(summary.uncategorised_spent).toBe(12);
  });
});

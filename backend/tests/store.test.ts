import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { categoryStore, expenseStore, withDefaults } from '../src/store';

const oldExpense = {
  id: 3,
  description: 'Coffee',
  amount: 3.5,
  date: '2024-03-01',
  created_at: '2024-03-01T08:00:00.000Z',
};

describe('withDefaults', () => {
  it('adds the category fields to a store written before budget categories', () => {
    const result = withDefaults({ expenses: [oldExpense], nextId: 4 });

    expect(result).toEqual({
      expenses: [{ ...oldExpense, category_id: null }],
      nextId: 4,
      categories: [],
      nextCategoryId: 1,
    });
  });

  it('leaves data that is already in the new format unchanged', () => {
    const data = {
      expenses: [{ ...oldExpense, category_id: 2 }],
      nextId: 4,
      categories: [{ id: 2, name: 'Food', monthly_limit: 100, created_at: '2024-03-01T08:00:00.000Z' }],
      nextCategoryId: 3,
    };

    expect(withDefaults(data)).toEqual(data);
  });
});

const lunch = { description: 'Lunch', amount: 12.5, date: '2024-03-01' };

describe('categoryStore', () => {
  beforeEach(() => {
    expenseStore.reset();
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2024-03-01T08:00:00.000Z'));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('lists categories sorted by name', () => {
    categoryStore.create({ name: 'Transport', monthly_limit: 50 });
    categoryStore.create({ name: 'food', monthly_limit: 100 });
    categoryStore.create({ name: 'Other', monthly_limit: 30 });

    expect(categoryStore.getAll().map((c) => c.name)).toEqual(['food', 'Other', 'Transport']);
  });

  it('finds a category by name regardless of letter case', () => {
    const food = categoryStore.create({ name: 'Food', monthly_limit: 100 });

    expect(categoryStore.findByName('fOOD')).toEqual(food);
    expect(categoryStore.findByName('Foo')).toBeUndefined();
  });

  it('updates name and limit but keeps id and created_at', () => {
    const food = categoryStore.create({ name: 'Food', monthly_limit: 100 });
    vi.setSystemTime(new Date('2024-04-01T08:00:00.000Z'));
    const input = { name: 'Groceries', monthly_limit: 150, id: 99, created_at: 'changed' };

    categoryStore.update(food.id, input);

    expect(categoryStore.getAll()).toEqual([{ ...food, name: 'Groceries', monthly_limit: 150 }]);
  });

  it('uncategorises only the expenses of the deleted category and deletes none', () => {
    const food = categoryStore.create({ name: 'Food', monthly_limit: 100 });
    const transport = categoryStore.create({ name: 'Transport', monthly_limit: 50 });
    const inFood = expenseStore.create({ ...lunch, category_id: food.id });
    const inTransport = expenseStore.create({ ...lunch, category_id: transport.id });

    expect(categoryStore.delete(food.id)).toBe(true);

    expect(categoryStore.getAll()).toEqual([transport]);
    expect(expenseStore.getAll()).toHaveLength(2);
    expect(expenseStore.findById(inFood.id)).toEqual({ ...inFood, category_id: null });
    expect(expenseStore.findById(inTransport.id)).toEqual(inTransport);
  });

  it('does not reuse the id of a deleted category', () => {
    const first = categoryStore.create({ name: 'Food', monthly_limit: 100 });
    categoryStore.delete(first.id);

    const second = categoryStore.create({ name: 'Food', monthly_limit: 100 });

    expect(second.id).toBeGreaterThan(first.id);
  });

  it('reports unknown ids', () => {
    expect(categoryStore.update(99, { name: 'Food', monthly_limit: 100 })).toBeUndefined();
    expect(categoryStore.delete(99)).toBe(false);
  });
});

describe('expenseStore.update', () => {
  beforeEach(() => {
    expenseStore.reset();
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2024-03-01T08:00:00.000Z'));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('replaces the editable fields but keeps id and created_at', () => {
    const original = expenseStore.create(lunch);
    vi.setSystemTime(new Date('2024-04-01T08:00:00.000Z'));
    const changes = { description: 'Dinner', amount: 20, date: '2024-03-02', category_id: 1 };

    expenseStore.update(original.id, { ...changes, ...{ id: 99, created_at: 'changed' } });

    expect(expenseStore.getAll()).toEqual([
      { ...changes, id: original.id, created_at: original.created_at },
    ]);
  });

  it('returns undefined for an unknown id', () => {
    expect(expenseStore.update(99, { ...lunch, category_id: null })).toBeUndefined();
  });
});

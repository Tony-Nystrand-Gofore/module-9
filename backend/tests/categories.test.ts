import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import request from 'supertest';
import { app } from '../src/index';
import { useLoopbackServer } from './helpers/loopbackServer';
import { categoryStore, expenseStore } from '../src/store';

const server = useLoopbackServer(app);

beforeEach(() => {
  expenseStore.reset();
});

const food = { name: 'Food', monthly_limit: 100 };

describe('GET /categories', () => {
  it('returns categories sorted by name', async () => {
    categoryStore.create({ name: 'Transport', monthly_limit: 50 });
    categoryStore.create(food);

    const res = await request(server()).get('/categories');

    expect(res.status).toBe(200);
    expect(res.body.map((c: { name: string }) => c.name)).toEqual(['Food', 'Transport']);
  });
});

describe('POST /categories', () => {
  it('creates a category with a trimmed name', async () => {
    const res = await request(server()).post('/categories').send({ name: '  Food ', monthly_limit: 100 });

    expect(res.status).toBe(201);
    expect(res.body).toMatchObject(food);
    expect(categoryStore.getAll()).toEqual([res.body]);
  });

  it.each([
    ['missing name', { monthly_limit: 100 }],
    ['blank name', { name: '   ', monthly_limit: 100 }],
    ['non-string name', { name: 5, monthly_limit: 100 }],
    ['missing limit', { name: 'Food' }],
    ['string limit', { name: 'Food', monthly_limit: '100' }],
    ['zero limit', { name: 'Food', monthly_limit: 0 }],
    ['negative limit', { name: 'Food', monthly_limit: -1 }],
  ])('returns 400 for a %s', async (_label, body) => {
    const res = await request(server()).post('/categories').send(body);

    expect(res.status).toBe(400);
    expect(categoryStore.getAll()).toEqual([]);
  });

  it('returns 400 for a limit too large to be finite', async () => {
    const res = await request(server())
      .post('/categories')
      .set('Content-Type', 'application/json')
      .send('{"name":"Food","monthly_limit":1e999}');

    expect(res.status).toBe(400);
  });

  it('returns 409 for a name already in use, ignoring case and spaces', async () => {
    categoryStore.create(food);

    const res = await request(server()).post('/categories').send({ name: ' FOOD ', monthly_limit: 10 });

    expect(res.status).toBe(409);
    expect(categoryStore.getAll()).toHaveLength(1);
  });
});

describe('PUT /categories/:id', () => {
  it('allows changing only the limit or only the letter case of the name', async () => {
    const { id } = categoryStore.create(food);

    const limit = await request(server()).put(`/categories/${id}`).send({ name: 'Food', monthly_limit: 150 });
    const casing = await request(server()).put(`/categories/${id}`).send({ name: 'FOOD', monthly_limit: 150 });

    expect(limit.status).toBe(200);
    expect(casing.status).toBe(200);
    expect(categoryStore.findById(id)).toMatchObject({ name: 'FOOD', monthly_limit: 150 });
  });

  it("returns 409 for another category's name", async () => {
    categoryStore.create(food);
    const other = categoryStore.create({ name: 'Other', monthly_limit: 30 });

    const res = await request(server()).put(`/categories/${other.id}`).send({ name: 'food', monthly_limit: 30 });

    expect(res.status).toBe(409);
    expect(categoryStore.findById(other.id)).toEqual(other);
  });

  it('returns 400 for an invalid body or id, and 404 for an unknown id', async () => {
    const { id } = categoryStore.create(food);

    expect((await request(server()).put(`/categories/${id}`).send({ name: 'Food' })).status).toBe(400);
    expect((await request(server()).put('/categories/abc').send(food)).status).toBe(400);
    expect((await request(server()).put('/categories/999').send(food)).status).toBe(404);
  });
});

describe('DELETE /categories/:id', () => {
  it('returns 204 and keeps the expense as uncategorised', async () => {
    const { id } = categoryStore.create(food);
    const expense = expenseStore.create({ description: 'Lunch', amount: 5, date: '2024-03-01', category_id: id });

    const res = await request(server()).delete(`/categories/${id}`);

    expect(res.status).toBe(204);
    expect(categoryStore.getAll()).toEqual([]);
    expect(expenseStore.findById(expense.id)?.category_id).toBeNull();
  });

  it('returns 400 for an invalid id and 404 for an unknown one', async () => {
    expect((await request(server()).delete('/categories/abc')).status).toBe(400);
    expect((await request(server()).delete('/categories/999')).status).toBe(404);
  });
});

describe('GET /categories/summary', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(2024, 2, 15));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("returns this month's spending per category and uncategorised", async () => {
    const { id } = categoryStore.create(food);
    expenseStore.create({ description: 'Lunch', amount: 42.5, date: '2024-03-01', category_id: id });
    expenseStore.create({ description: 'Cash', amount: 15, date: '2024-03-02' });
    expenseStore.create({ description: 'Old', amount: 99, date: '2024-02-02', category_id: id });

    const res = await request(server()).get('/categories/summary');

    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      month: '2024-03',
      categories: [{ category_id: id, name: 'Food', monthly_limit: 100, spent: 42.5 }],
      uncategorised_spent: 15,
    });
  });
});

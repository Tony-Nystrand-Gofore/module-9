import { describe, it, expect, beforeEach } from 'vitest';
import request from 'supertest';
import { app } from '../src/index';
import { useLoopbackServer } from './helpers/loopbackServer';
import { categoryStore, expenseStore } from '../src/store';

const server = useLoopbackServer(app);

beforeEach(() => {
  expenseStore.reset();
});

describe('GET /expenses', () => {
  it('returns an empty array when no expenses exist', async () => {
    const res = await request(server()).get('/expenses');
    expect(res.status).toBe(200);
    expect(res.body).toEqual([]);
  });

  it('returns expenses ordered by date descending', async () => {
    expenseStore.create({ description: 'Older', amount: 10, date: '2024-01-01' });
    expenseStore.create({ description: 'Newer', amount: 20, date: '2024-02-01' });

    const res = await request(server()).get('/expenses');

    expect(res.status).toBe(200);
    expect(res.body[0].description).toBe('Newer');
    expect(res.body[1].description).toBe('Older');
  });

  it('returns all expense fields', async () => {
    expenseStore.create({ description: 'Coffee', amount: 3.5, date: '2024-03-01' });

    const res = await request(server()).get('/expenses');
    const expense = res.body[0];

    expect(expense).toHaveProperty('id');
    expect(expense).toHaveProperty('description', 'Coffee');
    expect(expense).toHaveProperty('amount', 3.5);
    expect(expense).toHaveProperty('date', '2024-03-01');
    expect(expense).toHaveProperty('created_at');
  });
});

describe('POST /expenses', () => {
  it('creates an expense and returns it with status 201', async () => {
    const res = await request(server())
      .post('/expenses')
      .send({ description: 'Coffee', amount: 3.5, date: '2024-03-01' });

    expect(res.status).toBe(201);
    expect(res.body.description).toBe('Coffee');
    expect(res.body.amount).toBe(3.5);
    expect(res.body.date).toBe('2024-03-01');
    expect(res.body.id).toBeDefined();
  });

  it('persists the created expense so it appears in GET /expenses', async () => {
    await request(server())
      .post('/expenses')
      .send({ description: 'Lunch', amount: 12.5, date: '2024-03-01' });

    const res = await request(server()).get('/expenses');
    expect(res.body).toHaveLength(1);
    expect(res.body[0].description).toBe('Lunch');
  });

  it('returns 400 when description is missing', async () => {
    const res = await request(server())
      .post('/expenses')
      .send({ amount: 10, date: '2024-03-01' });

    expect(res.status).toBe(400);
  });

  it('returns 400 when amount is missing', async () => {
    const res = await request(server())
      .post('/expenses')
      .send({ description: 'Coffee', date: '2024-03-01' });

    expect(res.status).toBe(400);
  });

  it('returns 400 when date is missing', async () => {
    const res = await request(server())
      .post('/expenses')
      .send({ description: 'Coffee', amount: 3.5 });

    expect(res.status).toBe(400);
  });
});

describe('DELETE /expenses/:id', () => {
  it('deletes an existing expense and returns 204', async () => {
    const expense = expenseStore.create({ description: 'To delete', amount: 5, date: '2024-03-01' });

    const res = await request(server()).delete(`/expenses/${expense.id}`);

    expect(res.status).toBe(204);
  });

  it('removes the expense so it no longer appears in GET /expenses', async () => {
    const expense = expenseStore.create({ description: 'To delete', amount: 5, date: '2024-03-01' });

    await request(server()).delete(`/expenses/${expense.id}`);

    const res = await request(server()).get('/expenses');
    expect(res.body).toHaveLength(0);
  });

  it('returns 404 when the expense does not exist', async () => {
    const res = await request(server()).delete('/expenses/99999');
    expect(res.status).toBe(404);
  });
});

const lunch = { description: 'Lunch', amount: 12.5, date: '2024-03-01' };

describe('category_id on POST and PUT', () => {
  async function send(method: 'post' | 'put', body: object) {
    if (method === 'post') return request(server()).post('/expenses').send(body);
    const { id } = expenseStore.create(lunch);
    return request(server()).put(`/expenses/${id}`).send(body);
  }

  describe.each(['post', 'put'] as const)('%s', (method) => {
    const ok = method === 'post' ? 201 : 200;

    it('accepts an existing category, null, or no category', async () => {
      const food = categoryStore.create({ name: 'Food', monthly_limit: 100 });

      for (const [extra, expected] of [
        [{ category_id: food.id }, food.id],
        [{ category_id: null }, null],
        [{}, null],
      ] as const) {
        const res = await send(method, { ...lunch, ...extra });
        expect(res.status).toBe(ok);
        expect(res.body.category_id).toBe(expected);
      }
    });

    it('rejects an unknown or non-numeric category', async () => {
      const food = categoryStore.create({ name: 'Food', monthly_limit: 100 });

      for (const category_id of [999, String(food.id), true]) {
        const res = await send(method, { ...lunch, category_id });
        expect(res.status).toBe(400);
        expect(res.body.error).toMatch(/category_id/);
      }
    });
  });
});

describe('PUT /expenses/:id', () => {
  it('saves the changes, clears an omitted category and keeps id and created_at', async () => {
    const food = categoryStore.create({ name: 'Food', monthly_limit: 100 });
    const original = expenseStore.create({ ...lunch, category_id: food.id });

    const res = await request(server())
      .put(`/expenses/${original.id}`)
      .send({ description: 'Dinner', amount: 20, date: '2024-03-02', id: 99, created_at: 'changed' });

    const expected = {
      id: original.id,
      description: 'Dinner',
      amount: 20,
      date: '2024-03-02',
      created_at: original.created_at,
      category_id: null,
    };
    expect(res.status).toBe(200);
    expect(res.body).toEqual(expected);
    expect(expenseStore.getAll()).toEqual([expected]);
  });

  it('returns 400 for an invalid body and leaves the expense unchanged', async () => {
    const original = expenseStore.create(lunch);

    const res = await request(server()).put(`/expenses/${original.id}`).send({ ...lunch, amount: 'ten' });

    expect(res.status).toBe(400);
    expect(expenseStore.findById(original.id)).toEqual(original);
  });

  it('returns 400 for an invalid id and 404 for an unknown one', async () => {
    expect((await request(server()).put('/expenses/1abc').send(lunch)).status).toBe(400);
    expect((await request(server()).put('/expenses/99999').send(lunch)).status).toBe(404);
  });
});

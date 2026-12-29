import { Router, Request, Response } from 'express';
import { categoryStore, expenseStore } from '../store';
import { Expense } from '../types';
import { parseId } from './parseId';

export const expensesRouter = Router();

type ExpenseInput = Omit<Expense, 'id' | 'created_at'>;

// Validates a create or update body. Sends the error response and returns null if it is invalid.
function readExpense(req: Request, res: Response): ExpenseInput | null {
  const { description, amount, date, category_id = null } = req.body as Partial<Expense>;

  if (!description || amount === undefined || amount === null || !date) {
    res.status(400).json({ error: 'description, amount, and date are required' });
    return null;
  }

  if (typeof amount !== 'number' || isNaN(amount)) {
    res.status(400).json({ error: 'amount must be a number' });
    return null;
  }

  if (category_id !== null && (typeof category_id !== 'number' || !categoryStore.findById(category_id))) {
    res.status(400).json({ error: 'category_id must match an existing category' });
    return null;
  }

  return { description, amount, date, category_id };
}

expensesRouter.get('/', (_req: Request, res: Response) => {
  res.json(expenseStore.getAll());
});

expensesRouter.post('/', (req: Request, res: Response) => {
  const data = readExpense(req, res);
  if (!data) return;

  res.status(201).json(expenseStore.create(data));
});

expensesRouter.put('/:id', (req: Request, res: Response) => {
  const id = parseId(req.params.id);
  if (id === null) {
    res.status(400).json({ error: 'Invalid id' });
    return;
  }

  if (!expenseStore.findById(id)) {
    res.status(404).json({ error: 'Expense not found' });
    return;
  }

  const data = readExpense(req, res);
  if (!data) return;

  res.json(expenseStore.update(id, data));
});

expensesRouter.delete('/:id', (req: Request, res: Response) => {
  const id = parseInt(req.params.id, 10);

  if (isNaN(id)) {
    res.status(400).json({ error: 'Invalid id' });
    return;
  }

  const deleted = expenseStore.delete(id);
  if (!deleted) {
    res.status(404).json({ error: 'Expense not found' });
    return;
  }

  res.status(204).send();
});

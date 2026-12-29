import { Router, Request, Response } from 'express';
import { categoryStore, expenseStore } from '../store';
import { buildSummary } from '../summary';
import { Category } from '../types';
import { parseId } from './parseId';

export const categoriesRouter = Router();

type CategoryInput = Pick<Category, 'name' | 'monthly_limit'>;

// Validates a create or update body. Sends the error response and returns null if it is invalid.
function readCategory(req: Request, res: Response, ownId?: number): CategoryInput | null {
  const { name, monthly_limit } = req.body as Partial<Record<keyof CategoryInput, unknown>>;

  if (typeof name !== 'string' || !name.trim()) {
    res.status(400).json({ error: 'name is required' });
    return null;
  }

  if (typeof monthly_limit !== 'number' || !Number.isFinite(monthly_limit) || monthly_limit <= 0) {
    res.status(400).json({ error: 'monthly_limit must be a number greater than 0' });
    return null;
  }

  const existing = categoryStore.findByName(name.trim());
  if (existing && existing.id !== ownId) {
    res.status(409).json({ error: 'A category with this name already exists' });
    return null;
  }

  return { name: name.trim(), monthly_limit };
}

categoriesRouter.get('/', (_req: Request, res: Response) => {
  res.json(categoryStore.getAll());
});

categoriesRouter.get('/summary', (_req: Request, res: Response) => {
  res.json(buildSummary(expenseStore.getAll(), categoryStore.getAll(), new Date()));
});

categoriesRouter.post('/', (req: Request, res: Response) => {
  const data = readCategory(req, res);
  if (!data) return;

  res.status(201).json(categoryStore.create(data));
});

categoriesRouter.put('/:id', (req: Request, res: Response) => {
  const id = parseId(req.params.id);
  if (id === null) {
    res.status(400).json({ error: 'Invalid id' });
    return;
  }

  if (!categoryStore.findById(id)) {
    res.status(404).json({ error: 'Category not found' });
    return;
  }

  const data = readCategory(req, res, id);
  if (!data) return;

  res.json(categoryStore.update(id, data));
});

categoriesRouter.delete('/:id', (req: Request, res: Response) => {
  const id = parseId(req.params.id);
  if (id === null) {
    res.status(400).json({ error: 'Invalid id' });
    return;
  }

  if (!categoryStore.delete(id)) {
    res.status(404).json({ error: 'Category not found' });
    return;
  }

  res.status(204).send();
});

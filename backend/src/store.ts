import fs from 'fs';
import path from 'path';
import { Category, Expense } from './types';

interface StoreData {
  expenses: Expense[];
  nextId: number;
  categories: Category[];
  nextCategoryId: number;
}

// Shape of a store file on disk. Files written before budget categories lack the category keys.
interface StoredData {
  expenses: (Omit<Expense, 'category_id'> & Partial<Pick<Expense, 'category_id'>>)[];
  nextId: number;
  categories?: Category[];
  nextCategoryId?: number;
}

const DATA_PATH = path.join(__dirname, '..', 'data', 'store.json');

function emptyStore(): StoreData {
  return { expenses: [], nextId: 1, categories: [], nextCategoryId: 1 };
}

export function withDefaults(data: StoredData): StoreData {
  return {
    expenses: data.expenses.map((e) => ({ ...e, category_id: e.category_id ?? null })),
    nextId: data.nextId,
    categories: data.categories ?? [],
    nextCategoryId: data.nextCategoryId ?? 1,
  };
}

function loadFromDisk(): StoreData {
  const dataDir = path.dirname(DATA_PATH);
  if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
  }
  if (fs.existsSync(DATA_PATH)) {
    return withDefaults(JSON.parse(fs.readFileSync(DATA_PATH, 'utf-8')) as StoredData);
  }
  return emptyStore();
}

function saveToDisk(data: StoreData): void {
  fs.writeFileSync(DATA_PATH, JSON.stringify(data, null, 2));
}

let state: StoreData =
  process.env.NODE_ENV === 'test' ? emptyStore() : loadFromDisk();

function persist(): void {
  if (process.env.NODE_ENV !== 'test') saveToDisk(state);
}

export const expenseStore = {
  getAll(): Expense[] {
    return [...state.expenses].sort(
      (a, b) => b.date.localeCompare(a.date) || b.id - a.id
    );
  },

  findById(id: number): Expense | undefined {
    return state.expenses.find((e) => e.id === id);
  },

  create(
    data: Omit<Expense, 'id' | 'created_at' | 'category_id'> & Partial<Pick<Expense, 'category_id'>>
  ): Expense {
    const expense: Expense = {
      ...data,
      category_id: data.category_id ?? null,
      id: state.nextId++,
      created_at: new Date().toISOString(),
    };
    state.expenses.push(expense);
    persist();
    return expense;
  },

  update(id: number, data: Omit<Expense, 'id' | 'created_at'>): Expense | undefined {
    const index = state.expenses.findIndex((e) => e.id === id);
    if (index === -1) return undefined;
    // Fields are copied one by one so that id and created_at can never be overwritten.
    const expense: Expense = {
      ...state.expenses[index],
      description: data.description,
      amount: data.amount,
      date: data.date,
      category_id: data.category_id,
    };
    state.expenses[index] = expense;
    persist();
    return expense;
  },

  delete(id: number): boolean {
    const index = state.expenses.findIndex((e) => e.id === id);
    if (index === -1) return false;
    state.expenses.splice(index, 1);
    persist();
    return true;
  },

  reset(): void {
    state = emptyStore();
  },
};

type CategoryInput = Pick<Category, 'name' | 'monthly_limit'>;

export const categoryStore = {
  getAll(): Category[] {
    return [...state.categories].sort((a, b) => a.name.localeCompare(b.name));
  },

  findById(id: number): Category | undefined {
    return state.categories.find((c) => c.id === id);
  },

  findByName(name: string): Category | undefined {
    const wanted = name.toLowerCase();
    return state.categories.find((c) => c.name.toLowerCase() === wanted);
  },

  create(data: CategoryInput): Category {
    const category: Category = {
      id: state.nextCategoryId++,
      name: data.name,
      monthly_limit: data.monthly_limit,
      created_at: new Date().toISOString(),
    };
    state.categories.push(category);
    persist();
    return category;
  },

  update(id: number, data: CategoryInput): Category | undefined {
    const index = state.categories.findIndex((c) => c.id === id);
    if (index === -1) return undefined;
    const category: Category = {
      ...state.categories[index],
      name: data.name,
      monthly_limit: data.monthly_limit,
    };
    state.categories[index] = category;
    persist();
    return category;
  },

  delete(id: number): boolean {
    const index = state.categories.findIndex((c) => c.id === id);
    if (index === -1) return false;
    state.categories.splice(index, 1);
    state.expenses = state.expenses.map((e) =>
      e.category_id === id ? { ...e, category_id: null } : e
    );
    persist();
    return true;
  },
};

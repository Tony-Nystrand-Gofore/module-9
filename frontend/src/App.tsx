import { useEffect, useState } from 'react';
import { Header } from './components/Header';
import { ExpenseList } from './components/ExpenseList';
import { ExpenseForm } from './components/ExpenseForm';
import { BudgetDashboard } from './components/BudgetDashboard';
import { CategoryForm } from './components/CategoryForm';
import { Category, Expense, Summary } from './types';

export default function App() {
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [summary, setSummary] = useState<Summary | null>(null);
  const [editingExpense, setEditingExpense] = useState<Expense | null>(null);
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);

  async function load<T>(path: string, set: (data: T) => void) {
    const res = await fetch(`http://localhost:3001${path}`);
    if (res.ok) {
      set(await res.json());
    }
  }

  // Every change can affect the list, the dropdown and the dashboard, so they are reloaded together.
  function refresh() {
    load('/expenses', setExpenses);
    load('/categories', setCategories);
    load('/categories/summary', setSummary);
  }

  async function deleteExpense(id: number) {
    await fetch(`http://localhost:3001/expenses/${id}`, { method: 'DELETE' });
    if (editingExpense?.id === id) setEditingExpense(null);
    refresh();
  }

  async function deleteCategory(id: number) {
    const name = categories.find((c) => c.id === id)?.name;
    if (!window.confirm(`Delete category "${name}"? Its expenses will be kept and become uncategorised.`)) return;

    await fetch(`http://localhost:3001/categories/${id}`, { method: 'DELETE' });
    if (editingCategory?.id === id) setEditingCategory(null);
    // The expense being edited would otherwise still point at the deleted category.
    setEditingExpense((e) => (e?.category_id === id ? { ...e, category_id: null } : e));
    refresh();
  }

  function editCategory(id: number) {
    setEditingCategory(categories.find((c) => c.id === id) ?? null);
  }

  useEffect(() => {
    refresh();
  }, []);

  return (
    <div style={{ maxWidth: '800px', margin: '0 auto', padding: '2rem 1rem', fontFamily: 'system-ui, sans-serif' }}>
      <Header />
      {summary && <BudgetDashboard summary={summary} onEdit={editCategory} onDelete={deleteCategory} />}
      <CategoryForm
        key={`category-${editingCategory?.id ?? 'new'}`}
        editing={editingCategory}
        onSaved={() => {
          setEditingCategory(null);
          refresh();
        }}
        onCancel={() => setEditingCategory(null)}
      />
      <ExpenseForm
        key={`expense-${editingExpense?.id ?? 'new'}`}
        editing={editingExpense}
        categories={categories}
        onSaved={() => {
          setEditingExpense(null);
          refresh();
        }}
        onCancel={() => setEditingExpense(null)}
      />
      <h2 style={{ fontSize: '1rem', marginBottom: '0.75rem' }}>Expenses</h2>
      <ExpenseList expenses={expenses} categories={categories} onEdit={setEditingExpense} onDelete={deleteExpense} />
    </div>
  );
}

import { useState } from 'react';
import { Category, Expense } from '../types';

interface Props {
  editing: Expense | null;
  categories: Category[];
  onSaved: () => void;
  onCancel: () => void;
}

// App gives this form a key per edited expense, so the initial state is reset when the mode changes.
export function ExpenseForm({ editing, categories, onSaved, onCancel }: Props) {
  const [description, setDescription] = useState(editing?.description ?? '');
  const [amount, setAmount] = useState(editing ? String(editing.amount) : '');
  const [date, setDate] = useState(editing?.date ?? '');
  const [categoryId, setCategoryId] = useState(String(editing?.category_id ?? ''));
  const [error, setError] = useState('');

  // Falls back to "No category" if the selected category has been deleted.
  const selectedId = categories.some((c) => String(c.id) === categoryId) ? categoryId : '';

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');

    const url = 'http://localhost:3001/expenses';
    const res = await fetch(editing ? `${url}/${editing.id}` : url, {
      method: editing ? 'PUT' : 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        description,
        amount: parseFloat(amount),
        date,
        category_id: selectedId ? Number(selectedId) : null,
      }),
    });

    if (!res.ok) {
      setError(`Failed to ${editing ? 'save' : 'add'} expense. Please check all fields.`);
      return;
    }

    setDescription('');
    setAmount('');
    setDate('');
    setCategoryId('');
    onSaved();
  }

  return (
    <form onSubmit={handleSubmit} style={{ marginBottom: '2rem' }}>
      <h2 style={{ fontSize: '1rem', marginTop: 0, marginBottom: '0.75rem' }}>
        {editing ? 'Edit expense' : 'Add expense'}
      </h2>
      <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', alignItems: 'flex-end' }}>
        <div>
          <label htmlFor="description" style={{ display: 'block', fontSize: '0.75rem', marginBottom: '0.25rem' }}>
            Description
          </label>
          <input
            id="description"
            type="text"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            required
            style={{ padding: '0.375rem 0.5rem', border: '1px solid #d1d5db', borderRadius: '4px' }}
          />
        </div>
        <div>
          <label htmlFor="amount" style={{ display: 'block', fontSize: '0.75rem', marginBottom: '0.25rem' }}>
            Amount (€)
          </label>
          <input
            id="amount"
            type="number"
            step="0.01"
            min="0"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            required
            style={{ padding: '0.375rem 0.5rem', border: '1px solid #d1d5db', borderRadius: '4px', width: '7rem' }}
          />
        </div>
        <div>
          <label htmlFor="date" style={{ display: 'block', fontSize: '0.75rem', marginBottom: '0.25rem' }}>
            Date
          </label>
          <input
            id="date"
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            required
            style={{ padding: '0.375rem 0.5rem', border: '1px solid #d1d5db', borderRadius: '4px' }}
          />
        </div>
        <div>
          <label htmlFor="category" style={{ display: 'block', fontSize: '0.75rem', marginBottom: '0.25rem' }}>
            Category
          </label>
          <select
            id="category"
            value={selectedId}
            onChange={(e) => setCategoryId(e.target.value)}
            style={{ padding: '0.375rem 0.5rem', border: '1px solid #d1d5db', borderRadius: '4px' }}
          >
            <option value="">No category</option>
            {categories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </select>
        </div>
        <button
          type="submit"
          style={{
            padding: '0.375rem 1rem',
            background: '#2563eb',
            color: 'white',
            border: 'none',
            borderRadius: '4px',
            cursor: 'pointer',
          }}
        >
          {editing ? 'Save changes' : 'Add expense'}
        </button>
        {editing && (
          <button
            type="button"
            onClick={onCancel}
            style={{ padding: '0.375rem 1rem', background: 'white', border: '1px solid #d1d5db', borderRadius: '4px', cursor: 'pointer' }}
          >
            Cancel
          </button>
        )}
      </div>
      {error && <p style={{ color: '#ef4444', fontSize: '0.875rem', marginTop: '0.5rem' }}>{error}</p>}
    </form>
  );
}

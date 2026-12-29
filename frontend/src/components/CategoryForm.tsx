import { useState } from 'react';
import { Category } from '../types';

interface Props {
  editing: Category | null;
  onSaved: () => void;
  onCancel: () => void;
}

const label = { display: 'block', fontSize: '0.75rem', marginBottom: '0.25rem' };
const input = { padding: '0.375rem 0.5rem', border: '1px solid #d1d5db', borderRadius: '4px' };
const button = { padding: '0.375rem 1rem', borderRadius: '4px', cursor: 'pointer' };

// App gives this form a key per edited category, so the initial state is reset when the mode changes.
export function CategoryForm({ editing, onSaved, onCancel }: Props) {
  const [name, setName] = useState(editing?.name ?? '');
  const [limit, setLimit] = useState(editing ? String(editing.monthly_limit) : '');
  const [error, setError] = useState('');

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');

    const url = 'http://localhost:3001/categories';
    const res = await fetch(editing ? `${url}/${editing.id}` : url, {
      method: editing ? 'PUT' : 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, monthly_limit: parseFloat(limit) }),
    });

    if (!res.ok) {
      const body: { error?: string } = await res.json().catch(() => ({}));
      setError(body.error ?? 'Failed to save category.');
      return;
    }

    setName('');
    setLimit('');
    onSaved();
  }

  return (
    <form onSubmit={handleSubmit} style={{ marginBottom: '2rem' }}>
      <h2 style={{ fontSize: '1rem', marginBottom: '0.75rem' }}>{editing ? 'Edit category' : 'Add category'}</h2>
      <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', alignItems: 'flex-end' }}>
        <div>
          <label htmlFor="category-name" style={label}>
            Category name
          </label>
          <input
            id="category-name"
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            style={input}
          />
        </div>
        <div>
          <label htmlFor="monthly-limit" style={label}>
            Monthly limit (€)
          </label>
          <input
            id="monthly-limit"
            type="number"
            step="0.01"
            min="0.01"
            value={limit}
            onChange={(e) => setLimit(e.target.value)}
            required
            style={{ ...input, width: '7rem' }}
          />
        </div>
        <button type="submit" style={{ ...button, background: '#2563eb', color: 'white', border: 'none' }}>
          {editing ? 'Save category' : 'Add category'}
        </button>
        {editing && (
          <button type="button" onClick={onCancel} style={{ ...button, background: 'white', border: '1px solid #d1d5db' }}>
            Cancel
          </button>
        )}
      </div>
      {error && <p style={{ color: '#ef4444', fontSize: '0.875rem', marginTop: '0.5rem' }}>{error}</p>}
    </form>
  );
}

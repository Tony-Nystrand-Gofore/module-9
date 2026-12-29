import { Summary } from '../types';

interface Props {
  summary: Summary;
  onEdit: (categoryId: number) => void;
  onDelete: (categoryId: number) => void;
}

function formatMonth(month: string): string {
  const [year, monthNumber] = month.split('-').map(Number);
  return new Date(year, monthNumber - 1).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' });
}

const cell = { padding: '0.5rem 0' };
const amountCell = { padding: '0.5rem 0', textAlign: 'right' as const };
const linkButton = { background: 'none', border: 'none', cursor: 'pointer', fontSize: '0.875rem' };

export function BudgetDashboard({ summary, onEdit, onDelete }: Props) {
  return (
    <section style={{ marginBottom: '2rem' }}>
      <h2 style={{ fontSize: '1rem', marginBottom: '0.75rem' }}>Budgets for {formatMonth(summary.month)}</h2>
      {summary.categories.length === 0 && <p style={{ color: '#6b7280' }}>No budget categories yet.</p>}
      <table style={{ width: '100%', borderCollapse: 'collapse' }}>
        <thead>
          <tr style={{ borderBottom: '2px solid #e5e7eb', textAlign: 'left' }}>
            <th style={cell}>Category</th>
            <th style={amountCell}>Monthly limit</th>
            <th style={amountCell}>Spent this month</th>
            <th style={cell}></th>
          </tr>
        </thead>
        <tbody>
          {summary.categories.map((category) => (
            <tr key={category.category_id} style={{ borderBottom: '1px solid #f3f4f6' }}>
              <td style={cell}>{category.name}</td>
              <td style={amountCell}>€{category.monthly_limit.toFixed(2)}</td>
              <td style={amountCell}>€{category.spent.toFixed(2)}</td>
              <td style={amountCell}>
                <button
                  onClick={() => onEdit(category.category_id)}
                  aria-label={`Edit category ${category.name}`}
                  style={{ ...linkButton, color: '#2563eb' }}
                >
                  Edit
                </button>
                <button
                  onClick={() => onDelete(category.category_id)}
                  aria-label={`Delete category ${category.name}`}
                  style={{ ...linkButton, color: '#ef4444' }}
                >
                  Delete
                </button>
              </td>
            </tr>
          ))}
          <tr style={{ borderBottom: '1px solid #f3f4f6', color: '#6b7280' }}>
            <td style={cell}>Uncategorised</td>
            <td style={amountCell}>—</td>
            <td style={amountCell}>€{summary.uncategorised_spent.toFixed(2)}</td>
            <td style={cell}></td>
          </tr>
        </tbody>
      </table>
    </section>
  );
}

import express from 'express';
import cors from 'cors';
import { categoriesRouter } from './routes/categories';
import { expensesRouter } from './routes/expenses';

export const app = express();

app.use(cors({ origin: 'http://localhost:5173' }));
app.use(express.json());

app.use('/categories', categoriesRouter);
app.use('/expenses', expensesRouter);

if (require.main === module) {
  const PORT = 3001;
  app.listen(PORT, () => {
    console.log(`Backend running on http://localhost:${PORT}`);
  });
}

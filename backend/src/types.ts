export interface Expense {
  id: number;
  description: string;
  amount: number;
  date: string;
  created_at: string;
  category_id: number | null;
}

export interface Category {
  id: number;
  name: string;
  monthly_limit: number;
  created_at: string;
}

export interface CategorySummary {
  category_id: number;
  name: string;
  monthly_limit: number;
  spent: number;
}

export interface Summary {
  month: string;
  categories: CategorySummary[];
  uncategorised_spent: number;
}

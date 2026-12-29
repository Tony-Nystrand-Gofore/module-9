# Add budget categories with monthly limits and expense editing

## Summary

Users can now create budget categories with a monthly spending limit, assign expenses to them, and see how much of each budget has been spent this month. This replaces budget tracking in spreadsheets.

Expenses can also be edited, which the app did not support before. It is needed to assign or change the category of an existing expense.

The requirement is in [requirement-clean.md](requirement-clean.md), the behaviour and acceptance criteria in [spec.md](spec.md), and the implementation steps in [plan.md](plan.md).

## Changes

**Backend**

- New `/categories` endpoints: list, create, update, delete and a current-month `summary`
- New `PUT /expenses/:id`
- `POST /expenses` accepts an optional `category_id`
- The summary calculation is a separate function in `summary.ts`

**Frontend**

- New `BudgetDashboard`, showing limit and spending per category plus uncategorised spending
- New `CategoryForm` for creating and editing categories
- `AddExpenseForm` is renamed to `ExpenseForm`. It now handles editing and has a category dropdown.
- `ExpenseList` has a Category column and an Edit button per row

No new dependencies.

## Behaviour to know about

- The category is optional.
- Deleting a category keeps its expenses and makes them uncategorised. The UI asks for confirmation first.
- "This month" is the calendar month of the expense `date`, in the server's local time.
- Totals are summed in cents to avoid floating-point errors.
- Overspending is allowed and not highlighted. Alerts are out of scope.

## Data compatibility

The existing expense fields are unchanged; `category_id` is added. Store files from before this change get defaults when loaded, so no migration script is needed.

## Testing

| Check | Result |
|-------|--------|
| Type check, backend and frontend | Pass |
| Backend tests (Vitest) | 49 of 49 pass |
| E2E tests (Playwright) | 3 of 3 pass, one run |

In a manual walkthrough in the browser, adding a category, adding, editing and deleting an expense, and deleting a category all worked. Editing a category, cancelling and invalid input were not tried by hand.

Not checked by hand: that data survives a backend restart, and that an old store file loads in the running app. The defaults for old files are covered by a unit test.

To run the E2E tests, start the backend first. They write to `backend/data/store.json` and leave test data behind.

## Review focus

- `backend/src/store.ts`: loading old files, and clearing `category_id` when a category is deleted
- `backend/src/routes/expenses.ts`: validation is now shared between create and update
- `frontend/src/App.tsx`: form state when the item being edited, or its category, is deleted

🤖 Generated with [Claude Code](https://claude.com/claude-code)

# Budget categories: implementation plan

Status: draft, awaiting approval
Based on: [spec.md](spec.md). "AC" numbers refer to its acceptance criteria.

## How to use this plan

Do the steps in order and review the diff after each one. Every step covers one concern and leaves the app working. Files not listed in a step should not change in it.

Every step must also pass these checks, in addition to its own "Done when" list:

- Backend steps: `npm run typecheck` and `npm test` from `backend/`
- Frontend steps: `npm run typecheck` from `frontend/`

Both type checks and all 11 backend tests pass before any changes.

| Step | Concern | Result |
|------|---------|--------|
| 1 | Data | New types, and old store files still load |
| 2 | Data | Store operations for categories and expense updates |
| 3 | Data | Monthly summary calculation |
| 4 | API | Category and summary endpoints |
| 5 | API | Category on expenses, and expense updates |
| 6 | UI | Dashboard, read-only |
| 7 | UI | Create categories |
| 8 | UI | Edit and delete categories |
| 9 | UI | Assign a category when adding an expense |
| 10 | UI | Edit expenses |
| 11 | Tests | E2E coverage |
| 12 | Verification | Full check against the spec |

## Data layer

### Step 1: Types and store compatibility

**Files:** `backend/src/types.ts`, `backend/src/store.ts`, `backend/tests/store.test.ts` (new)

- Add the `Category` type, and `category_id: number | null` on `Expense`.
- Add `categories` and `nextCategoryId` to the store data.
- Move the defaults for missing keys into an exported function that `loadFromDisk` calls. Tests can then use it without touching the disk.
- Keep `category_id` optional in the input to `expenseStore.create`, defaulting to `null`. Existing tests call it without one.

**Done when:**
- A test passes old-format data through the function and gets empty categories, `nextCategoryId: 1` and `category_id: null` on each expense (AC 8).
- A test shows that data already in the new format is unchanged.
- Existing tests pass without edits.

### Step 2: Store operations

**Files:** `backend/src/store.ts`, `backend/tests/store.test.ts`

- Add a `categoryStore` with list (sorted by name), find by ID, find by name (ignoring case), create, update and delete.
- Add `expenseStore.update`, which preserves `id` and `created_at`.
- Category deletion clears `category_id` on its expenses and removes the category in memory, then saves once.

**Done when** tests show that:
- Deleting a category uncategorises only its own expenses and deletes none (AC 12).
- A deleted category's ID is not reused.
- Updates preserve `id` and `created_at` (AC 6).

### Step 3: Monthly summary calculation

**Files:** `backend/src/summary.ts` (new), `backend/src/types.ts`, `backend/tests/summary.test.ts` (new)

- Add the summary response type.
- Write a pure function that takes expenses, categories and the current date, and returns the summary.
- Get the month from the local year and month. `toISOString()` uses UTC, which gives the wrong month near midnight at a month boundary.
- Match expenses on the `YYYY-MM` prefix of `date`, and add amounts in cents.

**Done when** tests cover:
- The first and last day of the month, adjacent months, and the same month in another year (AC 3, 4).
- 0.10 + 0.20 gives 0.30.
- A category with no spending returns 0, and uncategorised spending is totalled separately.

## API

### Step 4: Category endpoints

**Files:** `backend/src/routes/categories.ts` (new), `backend/src/index.ts`, `backend/tests/categories.test.ts` (new)

- Add `GET`, `POST`, `PUT /:id` and `DELETE /:id`, plus `GET /summary`, and mount the router at `/categories`.
- Use one validation function for `POST` and `PUT`.
- Exclude the category being updated from the duplicate name check.

**Done when** tests cover:
- Every success and error status listed in the spec for these endpoints (AC 2, 11).
- Changing only the limit, or only the letter case of the name, succeeds.
- `GET /categories/summary` returns the shape in the spec.

### Step 5: Expense endpoints

**Files:** `backend/src/routes/expenses.ts`, `backend/tests/expenses.test.ts`

- Move the existing `POST` validation into a function shared with `PUT`, without changing its rules or messages.
- Accept an optional `category_id` and check that the category exists.
- Add `PUT /:id`.

**Done when** tests show that:
- Both endpoints accept a valid, `null` or missing `category_id`, and return 400 for an unknown or non-numeric one (AC 7).
- `PUT` without `category_id` clears it.
- `PUT` returns 404 for an unknown expense, and ignores `id` and `created_at` in the body (AC 6).
- Existing tests pass without edits.

## Frontend

The backend is complete at this point. Check each step in the browser with `npm run dev`.

### Step 6: Read-only dashboard

**Files:** `frontend/src/types.ts`, `frontend/src/components/BudgetDashboard.tsx` (new), `frontend/src/App.tsx`

- Add the category and summary types, and `category_id` on `Expense`.
- Load the summary in `App`, and reload it after an expense is added or deleted.
- Show the month, a row per category, and the "Uncategorised" row.

**Done when:**
- With no categories, the page shows "No budget categories yet." above the "Uncategorised" row.
- Adding or deleting an expense dated this month updates the uncategorised total without a page reload (AC 4).

### Step 7: Create categories

**Files:** `frontend/src/components/CategoryForm.tsx` (new), `frontend/src/App.tsx`

- Add the form with "Category name" and "Monthly limit (€)" fields.
- Show the server's error message when creation fails.

**Done when:**
- A new category appears on the dashboard with €0.00 spent, and the form clears (AC 1, dashboard part).
- A duplicate name shows an error and keeps what the user typed (AC 2).

### Step 8: Edit and delete categories

**Files:** `frontend/src/components/CategoryForm.tsx`, `frontend/src/components/BudgetDashboard.tsx`, `frontend/src/App.tsx`

- Add Edit and Delete buttons with accessible names, such as "Delete category Food".
- Add edit mode to the form, with "Save category" and "Cancel".
- Confirm deletion with `window.confirm`, naming the category and what happens to its expenses.
- Reload expenses as well as the summary after a change.

**Done when:**
- Changing a name or limit updates the dashboard (AC 10, dashboard part), and a duplicate name shows an error (AC 11).
- Confirming deletion removes the row (AC 12, dashboard part), and cancelling changes nothing (AC 13).
- Deleting the category being edited returns the form to add mode.

### Step 9: Assign a category when adding an expense

**Files:** `frontend/src/components/AddExpenseForm.tsx` (renamed `ExpenseForm.tsx`), `frontend/src/components/ExpenseList.tsx`, `frontend/src/App.tsx`

- Load the category list in `App`, reload it whenever categories change, and pass it to both components.
- Add the "Category" dropdown, defaulting to "No category".
- Add the Category column to the list.

**Done when:**
- New categories appear in the dropdown (AC 1), and expenses can be added with or without one (AC 3, 7).
- Renaming a category updates the list and dropdown (AC 10).
- Deleting the category selected in the form resets it to "No category", and submitting then works (AC 12).

### Step 10: Edit expenses

**Files:** `frontend/src/components/ExpenseForm.tsx`, `frontend/src/components/ExpenseList.tsx`, `frontend/src/App.tsx`

- Add an Edit button per row. Give it and Delete accessible names that include the description.
- Add edit mode to the form, with "Save changes" and "Cancel".

**Done when:**
- Changing or clearing an expense's category updates the affected totals (AC 5).
- An expense that had no category can be given one (AC 8).
- "Cancel", or deleting the expense being edited, returns to an empty form in add mode.

## Tests and verification

### Step 11: E2E tests

**Files:** `frontend/e2e/budget-categories.spec.ts` (new), `frontend/e2e/expenses.spec.ts`

- Cover the flow in section 8 of the spec: create a category, add an expense, check the dashboard, edit the expense, edit the limit, then delete the category.
- Use a unique name per run, and date expenses in the current month.
- Compare the uncategorised total before and after, because the local store may already contain expenses.
- Use exact label matches. `getByLabel('Category')` would otherwise also match "Category name" and the button names.
- In the existing add-expense test, use a unique description and exact labels. It currently fails on a second run, because "Test expense" from the first run is still in the store.

**Done when** `npm run test:e2e` from `frontend/` passes twice in a row with the backend running.

### Step 12: Full verification

**Files:** none

- Run both type checks, the backend tests and the E2E tests (AC 14).
- Go through all 14 acceptance criteria in the running app.
- Restart the backend and confirm that categories and assignments are still there (AC 9).
- Start the backend with a store file that lacks the new keys and confirm that it loads (AC 8). Back up `backend/data/store.json` first and restore it afterwards.

**Done when** every criterion is confirmed. Any failure is fixed in the step it belongs to.

## Risks

| Risk | Where it is handled |
|------|---------------------|
| Old store files crash the app because keys are missing | Step 1 |
| Spending lands in the wrong month because of UTC conversion | Step 3 |
| Refactoring validation changes how `POST /expenses` behaves | Step 5: existing tests must pass without edits |
| The form submits a category that was just deleted | Step 9 |
| E2E tests write to the developer's local data | Step 11: unique names. Test data is still left behind. |

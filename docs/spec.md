# Budget categories: specification

Status: approved
Source: [requirement-clean.md](requirement-clean.md)

## 1. Summary

Users can create, edit and delete budget categories with a monthly spending limit, assign expenses to them, and see how much of each budget has been spent in the current month. This replaces budget tracking in spreadsheets.

## 2. Scope

### In scope

| ID | Requirement |
|----|-------------|
| R1 | Create a named budget category |
| R2 | Each category has a monthly spending limit |
| R3 | Assign an expense to a category when adding it |
| R4 | Assign, change or clear the category when editing an expense |
| R5 | A dashboard shows each category's limit and its total spent this month |
| R6 | Edit a category's name and limit, and delete a category |
| R7 | The dashboard shows this month's uncategorised spending |

R1 to R5 come from the requirement. R6 and R7 were added during spec review.

The app has no way to edit an expense today, in either the API or the UI. R4 therefore includes building expense editing.

### Out of scope

- Migrating, bulk-assigning or auto-categorising existing expenses
- Past months, month selection, trends, charts or exports
- Alerts, or blocking an expense that exceeds a limit
- More than one category per expense
- Importing the existing spreadsheets
- User accounts, or currencies other than euro

## 3. Behaviour

- **The category is optional.** An expense without one is valid and counts towards uncategorised spending.
- **"This month"** is the current calendar month in the server's local time. An expense belongs to the month of its `date`, not its `created_at`. Expenses dated later in the current month count.
- **Uncategorised spending** is the total of this month's expenses without a category, including those entered before this feature. It has no limit. Together with the category totals, it adds up to all spending this month.
- **Limits are not prorated or carried over.** The same limit applies every month.
- **Categories with no spending** still appear on the dashboard, with €0.00 spent.
- **Overspending is allowed.** The dashboard shows the actual total, even above the limit.
- **Totals are summed in cents**, so that floating-point errors do not appear (0.10 + 0.20 gives 0.30).
- **Existing expenses** stay uncategorised unless a user edits one and picks a category. Any existing expense can be given a category this way.
- **Editing a category** takes effect immediately. Assigned expenses stay assigned, and a new limit applies to the whole current month. Previous limits are not kept.
- **Deleting a category never deletes expenses.** Its expenses become uncategorised, so this month's spending moves to the uncategorised total. Deletion cannot be undone, so the UI asks for confirmation first.

## 4. Data model

The store remains `backend/data/store.json`. The existing expense fields are unchanged.

**Category** (new)

| Field | Type | Rules |
|-------|------|-------|
| `id` | number | Assigned by the server from its own counter |
| `name` | string | Required, trimmed, not empty, unique ignoring case |
| `monthly_limit` | number | Required, finite, greater than 0, in euros |
| `created_at` | string | ISO timestamp set by the server |

**Expense** (one new field)

| Field | Type | Rules |
|-------|------|-------|
| `category_id` | number or null | ID of an existing category, or `null` for none |

**Store file** (new top-level keys): `categories: Category[]` and `nextCategoryId: number`.

**Compatibility:** store files written before this feature lack these keys. On load, missing values default to `categories: []`, `nextCategoryId: 1` and `category_id: null`. No migration script is needed.

## 5. API

Errors use the existing format: `{ "error": "message" }`.

| Method and path | Status | Purpose |
|-----------------|--------|---------|
| `GET /categories` | New | List categories, sorted by name |
| `POST /categories` | New | Create a category |
| `PUT /categories/:id` | New | Update a category's name and limit |
| `DELETE /categories/:id` | New | Delete a category and uncategorise its expenses |
| `GET /categories/summary` | New | Dashboard data for the current month |
| `GET /expenses` | Changed | Each expense now includes `category_id` |
| `POST /expenses` | Changed | Accepts an optional `category_id` |
| `PUT /expenses/:id` | New | Update an expense |
| `DELETE /expenses/:id` | Unchanged | |

### POST /categories

Request: `{ "name": "Food", "monthly_limit": 100 }`

- `201`: the created category
- `400`: `name` is missing, blank or not a string, or `monthly_limit` is missing, not a number, or not greater than 0
- `409`: the name is already in use

### PUT /categories/:id

Replaces `name` and `monthly_limit`. Both are required, with the same validation as `POST /categories`. A category does not conflict with its own name, so changing only the limit or the name's letter case works. `id` and `created_at` never change, and are ignored if sent.

- `200`: the updated category
- `400`: invalid ID or body
- `404`: category not found
- `409`: another category already uses the name

### DELETE /categories/:id

Removes the category and sets `category_id` to `null` on its expenses, saved in a single write. Deleted IDs are not reused.

- `204`: deleted
- `400`: invalid ID
- `404`: category not found

### GET /categories/summary

Returns `200`, with categories sorted by name:

```json
{
  "month": "2026-01",
  "categories": [
    { "category_id": 1, "name": "Food", "monthly_limit": 100, "spent": 42.5 }
  ],
  "uncategorised_spent": 15
}
```

`uncategorised_spent` is always present, and is `0` when there is none.

### POST /expenses

Existing validation is unchanged. An omitted or `null` `category_id` means no category. A `category_id` that is not a number, or does not match a category, returns `400`. Current clients keep working.

### PUT /expenses/:id

Replaces the editable fields: `description`, `amount`, `date` and `category_id`. Validation is the same as for `POST /expenses`, so omitting `category_id` clears it. `id` and `created_at` never change, and are ignored if sent.

- `200`: the updated expense
- `400`: invalid ID or body
- `404`: expense not found

## 6. Frontend

Everything stays on one page, with no routing library, using hooks and props as today.

| Component | Change |
|-----------|--------|
| `BudgetDashboard` (new) | Table with category, monthly limit and spent this month, headed by the month. Each category row has Edit and Delete buttons. A final "Uncategorised" row is always shown, with no limit and no buttons. Shows "No budget categories yet." above that row when there are no categories. |
| `CategoryForm` (new) | "Category name" and "Monthly limit (€)" fields. Shows the server's error message, for example for a duplicate name. Also handles editing. |
| `AddExpenseForm`, renamed `ExpenseForm` | Adds an optional "Category" dropdown, defaulting to "No category". Also handles editing. |
| `ExpenseList` | Adds a Category column, blank when none, and an Edit button per row. |
| `App` | Loads categories and the summary, and holds the expense and the category being edited. |
| `types.ts` | Adds the category and summary types, and `category_id` on `Expense`. |

**Editing an expense:** Edit loads the expense into the form at the top of the page, which switches to "Save changes" and "Cancel". Using one form avoids duplicate field IDs and labels. Deleting the expense being edited returns the form to add mode.

**Editing a category:** works the same way in `CategoryForm`, with "Save category" and "Cancel". Deleting the category being edited returns the form to add mode.

**Deleting a category:** a confirmation names the category and says its expenses will become uncategorised. If the expense form has that category selected, the selection resets to "No category".

**Button names:** Edit and Delete buttons have accessible names that include the item, such as "Delete category Food", so that categories and expenses can be told apart.

**Refreshing:** the dashboard, expense list and category dropdown update without a page reload after a category is created, edited or deleted, or an expense is added, edited or deleted.

## 7. Acceptance criteria

1. Creating a category with a valid name and limit shows it on the dashboard with €0.00 spent, and in the expense form dropdown.
2. Blank names, duplicate names (including different case) and limits of 0 or less are rejected with a visible message.
3. An expense dated this month and assigned to a category increases that category's spent total by its amount.
4. An expense dated this month without a category increases only the uncategorised total. Expenses dated in another month do not change any total.
5. Moving an expense between categories updates both totals. Clearing its category moves its amount to the uncategorised total. Deleting it reduces the total it counted towards.
6. Editing an expense keeps its `id` and `created_at`.
7. An expense can still be added without a category.
8. A store file from before this feature loads without errors, and its expenses appear uncategorised. They can be given a category by editing them.
9. Categories and assignments survive a backend restart.
10. Renaming a category updates the dashboard, expense list and dropdown. Changing its limit updates the dashboard. Assigned expenses stay assigned.
11. Renaming a category to another category's name is rejected with a visible message. Changing only its limit is accepted.
12. After confirmation, deleting a category removes it from the dashboard and dropdown. Its expenses remain, shown as uncategorised, and this month's amounts move to the uncategorised total.
13. Cancelling the confirmation changes nothing.
14. Existing backend and E2E tests pass, as do both type checks.

## 8. Testing

- **Backend (Vitest):** each new or changed endpoint, including error cases. Summary tests fix the clock and cover the first and last day of the month, adjacent months, the same month in another year, cent rounding, and uncategorised spending. Loading an old store file also needs a test. The store skips disk access under test, so its defaulting logic must be callable separately. Category deletion tests check that only that category's expenses are cleared.
- **E2E (Playwright):** create a category, add an expense to it, check the dashboard, then edit the expense and check again. Also edit the category's limit, then delete the category and check that its expense remains and counts as uncategorised.
- **E2E setup:** Playwright starts only the frontend, so the backend must already be running. Tests write to the local store file, so they need unique names on each run.

No new dependencies are needed.

## 9. Decisions

Agreed during spec review:

- Users can edit and delete categories.
- Deleting a category keeps its expenses and makes them uncategorised.
- An expense from before this feature can be given a category by editing it. "New and going-forward expenses only" means no automatic migration.
- The dashboard shows uncategorised spending.

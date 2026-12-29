import { test, expect, Page } from '@playwright/test';

// Local date, matching how the backend decides what "this month" is.
function today(): string {
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

const dashboard = (page: Page) => page.locator('section').filter({ hasText: 'Budgets for' });
const budgetRow = (page: Page, name: string) => dashboard(page).getByRole('row').filter({ hasText: name });

async function uncategorisedCents(page: Page): Promise<number> {
  const text = await budgetRow(page, 'Uncategorised').innerText();
  return Math.round(Number(text.split('€')[1]) * 100);
}

async function saveExpense(page: Page, description: string, amount: string, button: string) {
  await page.getByLabel('Description', { exact: true }).fill(description);
  await page.getByLabel('Amount (€)', { exact: true }).fill(amount);
  await page.getByLabel('Date', { exact: true }).fill(today());
  await page.getByRole('button', { name: button, exact: true }).click();
}

test('budget category flow: create, assign, edit, delete', async ({ page }) => {
  // Unique names, because the local store keeps data from earlier runs.
  const run = Date.now();
  const category = `Food ${run}`;
  const description = `Lunch ${run}`;

  await page.goto('/');
  await expect(budgetRow(page, 'Uncategorised')).toBeVisible();
  const before = await uncategorisedCents(page);

  await page.getByLabel('Category name', { exact: true }).fill(category);
  await page.getByLabel('Monthly limit (€)', { exact: true }).fill('100');
  await page.getByRole('button', { name: 'Add category', exact: true }).click();
  await expect(budgetRow(page, category)).toContainText('€100.00');
  await expect(budgetRow(page, category)).toContainText('€0.00');

  await page.getByLabel('Category', { exact: true }).selectOption({ label: category });
  await saveExpense(page, description, '25', 'Add expense');
  await expect(budgetRow(page, category)).toContainText('€25.00');
  await expect(page.getByRole('row').filter({ hasText: description })).toContainText(category);

  await page.getByRole('button', { name: `Edit expense ${description}` }).click();
  await expect(page.getByLabel('Description', { exact: true })).toHaveValue(description);
  await page.getByLabel('Amount (€)', { exact: true }).fill('40');
  await page.getByRole('button', { name: 'Save changes' }).click();
  await expect(budgetRow(page, category)).toContainText('€40.00');

  await page.getByRole('button', { name: `Edit category ${category}` }).click();
  await page.getByLabel('Monthly limit (€)', { exact: true }).fill('150');
  await page.getByRole('button', { name: 'Save category' }).click();
  await expect(budgetRow(page, category)).toContainText('€150.00');

  page.once('dialog', (dialog) => dialog.dismiss());
  await page.getByRole('button', { name: `Delete category ${category}` }).click();
  await expect(budgetRow(page, category)).toBeVisible();

  page.once('dialog', (dialog) => dialog.accept());
  await page.getByRole('button', { name: `Delete category ${category}` }).click();
  await expect(budgetRow(page, category)).toHaveCount(0);
  await expect(page.getByRole('row').filter({ hasText: description })).not.toContainText(category);
  await expect.poll(() => uncategorisedCents(page)).toBe(before + 4000);
});

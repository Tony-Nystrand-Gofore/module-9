import { test, expect } from '@playwright/test';

test('app loads and shows the expense tracker heading', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: /expense tracker/i })).toBeVisible();
});

test('can add an expense and see it in the list', async ({ page }) => {
  // Unique, because the local store keeps data from earlier runs.
  const description = `Test expense ${Date.now()}`;

  await page.goto('/');
  await page.getByLabel('Description', { exact: true }).fill(description);
  await page.getByLabel('Amount (€)', { exact: true }).fill('25');
  await page.getByLabel('Date', { exact: true }).fill('2024-03-01');
  await page.getByRole('button', { name: /add expense/i }).click();
  await expect(page.getByText(description, { exact: true })).toBeVisible();
});

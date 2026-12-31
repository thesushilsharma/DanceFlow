import { expect, test } from "@playwright/test";

const DASHBOARD_ROUTES = [
  "/dashboard",
  "/dashboard/students",
  "/dashboard/classes",
  "/dashboard/attendance",
  "/dashboard/staff",
  "/dashboard/finances",
  "/dashboard/events",
  "/dashboard/offers",
  "/dashboard/documents",
  "/dashboard/reports",
];

test("root redirects to /dashboard", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveURL(/\/dashboard$/);
  await expect(page.getByText("Dance Flow Studio")).toBeVisible();
});

for (const route of DASHBOARD_ROUTES) {
  test(`route ${route} renders without page or console errors`, async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on("pageerror", (err) => errors.push(`pageerror: ${err.message}`));
    page.on("console", (msg) => {
      if (msg.type() === "error") errors.push(`console.error: ${msg.text()}`);
    });

    const response = await page.goto(route);
    expect(response?.ok(), `${route} should return 2xx`).toBeTruthy();
    await expect(page.locator("body")).not.toBeEmpty();
    expect(errors, `Unexpected runtime errors on ${route}`).toEqual([]);
  });
}

test("Base UI dialogs open and dismiss with Escape", async ({ page }) => {
  await page.goto("/dashboard/classes");
  await page.getByRole("button", { name: /add class/i }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toBeHidden();

  await page.goto("/dashboard/students");
  await page.getByRole("button", { name: /add student/i }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toBeHidden();

  await page.goto("/dashboard/offers");
  await page.getByRole("button", { name: /new offer/i }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toBeHidden();
});

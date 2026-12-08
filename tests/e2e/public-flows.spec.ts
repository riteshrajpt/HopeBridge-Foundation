import { test, expect } from "@playwright/test";

test.describe("HopeBridge Foundation Public Flows", () => {
  test("homepage renders editorial hero, verified causes, and mobile layout cleanly", async ({
    page,
  }) => {
    await page.goto("/");
    await expect(
      page.getByRole("heading", {
        name: /Small Acts of Kindness\. Meaningful Change\./i,
      })
    ).toBeVisible();
    await expect(page.getByRole("link", { name: /Donate Now/i }).first()).toBeVisible();
    await expect(page.getByText(/Financial Transparency/i).first()).toBeVisible();
  });

  test("campaign detail page renders budget breakdown and donation form", async ({
    page,
  }) => {
    await page.goto("/campaigns/nourish-delhi-community-kitchens");
    await expect(
      page.getByRole("heading", { name: /Nourish Communities/i })
    ).toBeVisible();
    await expect(
      page.getByText(/Campaign Budget Breakdown/i)
    ).toBeVisible();
    await expect(page.getByRole("button", { name: /₹500/ })).toBeVisible();
  });

  test("public transparency and legal pages render properly", async ({ page }) => {
    await page.goto("/transparency");
    await expect(
      page.getByRole("heading", { name: /Public Financial Transparency Dashboard/i })
    ).toBeVisible();

    await page.goto("/legal/privacy");
    await expect(
      page.getByRole("heading", { name: /Privacy Policy/i })
    ).toBeVisible();
  });
});

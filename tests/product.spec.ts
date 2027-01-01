import { test, expect } from "@playwright/test";

test("비회원 7일 검색, 새로고침, 무료 해설과 뒤로가기", async ({ page }, testInfo) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto("/");
  await expect(page.getByRole("link", { name: "이전 결과 조회" })).toHaveCount(0);
  await page.getByRole("link", { name: "출산 후보일 찾아보기" }).click();
  await expect(page).toHaveURL(/#birth-search$/);
  await page.getByRole("button", { name: "출산 예정 기간을 선택하세요" }).click();
  await page.getByLabel("연도 선택").selectOption("2024");
  await page.getByLabel("월 선택").selectOption("0");
  const grid = page.getByRole("grid");
  await grid.getByRole("button", { name: /2024년 1월 2일/ }).click();
  await expect(grid.getByRole("button", { name: /2024년 1월 9일/ })).toBeDisabled();
  await grid.getByRole("button", { name: /2024년 1월 8일/ }).click();
  const submit = page.getByRole("button", { name: "길일 찾기", exact: true });
  await expect(submit).toBeDisabled();
  await page.getByRole("checkbox").nth(0).check();
  await expect(submit).toBeDisabled();
  await page.getByRole("checkbox").nth(1).check();
  await submit.click();
  await expect(page).toHaveURL(/\/results$/);
  await expect(page.getByText(/2024-01-02 ~ 2024-01-08/)).toBeVisible();
  await expect(page.getByRole("heading", { name: "추천 후보 10개" })).toBeVisible();
  await expect(page.getByRole("button", { name: "상세 보고서 보기" })).toHaveCount(10);
  const firstCard = page.getByRole("article").first();
  await expect(firstCard.getByText("선택한 기간 내 1위")).toBeVisible();
  await expect(firstCard.getByRole("heading", { level: 4 })).toHaveText(["강점", "보완점"]);
  await firstCard.getByText("점수 산정 보기").click();
  await expect(firstCard.getByText("종합 점수", { exact: true })).toBeVisible();
  await expect(firstCard.getByText("대운 평균 기본 점수")).toBeVisible();
  await page.reload();
  await expect(page.getByRole("heading", { name: "추천 후보 10개" })).toBeVisible();
  await page.getByRole("button", { name: "상세 보고서 보기" }).first().click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  await expect(dialog.getByText("타고난 기질과 삶의 바탕", { exact: true })).toBeVisible();
  await expect(dialog.getByRole("status")).toContainText("사주 해석 1/12장");
  await expect(dialog.getByText("생애의 변화와 기회를 쓰는 법", { exact: true })).toBeVisible();
  await expect(dialog.locator(".blur-sm")).toHaveCount(0);
  await expect(dialog.getByRole("button", { name: /3,900원|결제/ })).toHaveCount(0);
  const body = await dialog.innerText();
  expect(body).not.toMatch(
    /SI\s|\d+(?:\.\d+)?%|생조\s*\d|극설\s*\d|가점 항목|감점 항목/,
  );
  const reportHeadings = await dialog.getByRole("heading", { level: 3 }).allTextContents();
  const starsIndex = reportHeadings.indexOf("신살과 길성");
  expect(starsIndex).toBeGreaterThanOrEqual(0);
  expect(reportHeadings.slice(starsIndex, starsIndex + 3)).toEqual([
    "신살과 길성", "기질로 보는 적성과 직업", "오행의 어우러짐",
  ]);
  await expect(dialog.getByText("과학 연구, 실험, 기술 분석", { exact: true })).toBeVisible();
  await expect(dialog.locator('[data-testid="element-grid-ring"]')).toHaveCount(
    4,
  );
  await expect(
    dialog.locator('[data-testid="element-data-polygon"]'),
  ).toHaveCount(1);
  await expect(dialog.getByText("일간 기준 십성 구성")).toBeVisible();
  await expect(dialog.getByText("상대적으로 앞서는 역할")).toHaveCount(2);
  for (const god of [
    "비견",
    "겁재",
    "식신",
    "상관",
    "정재",
    "편재",
    "정관",
    "편관",
    "정인",
    "편인",
  ])
    await expect(dialog.getByText(god, { exact: true }).first()).toBeVisible();
  expect(
    await dialog.locator("td [aria-label]").count(),
  ).toBeGreaterThanOrEqual(8);
  await dialog.getByText("일간 기준 십성 구성").scrollIntoViewIfNeeded();
  await page.screenshot({
    path: testInfo.outputPath("elements.png"),
    fullPage: false,
  });
  await expect(
    dialog.getByRole("heading", { name: "대운과 세운" }),
  ).toBeVisible();
  await expect(dialog.locator("details")).toHaveCount(23);
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth > window.innerWidth,
  );
  expect(overflow).toBe(false);
  await page.screenshot({
    path: testInfo.outputPath("report.png"),
    fullPage: false,
  });
  await page.goBack();
  await expect(dialog).not.toBeVisible();
  for (const [position, labels] of [
    [2, ["금", "수", "토", "화", "목"]],
    [5, ["토", "금", "수", "화", "목"]],
  ] as const) {
    await page.getByRole("button", { name: "상세 보고서 보기" }).nth(position).click();
    const graph = dialog.getByRole("img", { name: /다섯 오행의 상대적인 강약/ });
    await expect(graph.locator("text")).toHaveText([...labels]);
    await page.goBack();
    await expect(dialog).not.toBeVisible();
  }
  expect(errors).toEqual([]);
});

test("별도 브라우저에는 검색 결과가 저장되지 않으며 기존 화면은 종료됐다", async ({ page }) => {
  await page.goto("/results?search=22222222-2222-4222-8222-222222222222");
  await expect(page.getByRole("alert").filter({ hasText: "이 탭에 검색 결과가 없습니다" })).toBeVisible();
  for (const path of ["/account", "/history"]) {
    const response = await page.goto(path);
    expect(response?.status()).toBe(404);
  }
});

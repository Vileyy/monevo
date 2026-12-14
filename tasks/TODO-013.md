+++
id = "TODO-013"
title = "Label budget CTA as update when the month already has budgets"
status = "done"
prio = "P5"
bucket = "Cleanup"
area = "Budgets"
agent = "Vileyy"
commit = "b1bb558"
created = "2026-12-13"
updated = "2026-12-14"
+++
# TODO-013 · Label budget CTA as update when the month already has budgets

## Context

Play Store tester feedback (13/12/2026): *“Nút đặt ngân sách mình thay nếu đã đặt rồi thì nên chuyển thành cập nhật ngân sách”* — once a budget exists, the button should say update, not set.

Today the CTA on the Insights → Budgets hero card is hardcoded in
`frontend/src/features/budgets/components/BudgetSummaryHero.tsx`:

```tsx
accessibilityLabel={t('budgets.setBudgetA11y')}
<Text style={styles.addButtonText}>{t('budgets.setBudget')}</Text>
```

It shows “Đặt ngân sách” / “Set Budget” for every month, even when that month already has
category budgets rendered in the list below. The copy therefore lies about what tapping
does: the modal (`BudgetModal.tsx`) already switches its own title/footer between
`budgets.setBudget`/`budgets.updateBudget` based on `budgetToEdit`, but the hero button
never reflects the month's state. `budgets.updateBudget` already exists in both the `vi`
and `en` locales, so only a label choice (plus an a11y string) is missing.

## Acceptance criteria

- [ ] **AC-1 —** When the selected month has no budgets (`BudgetSummaryHero` receives a summary with `totalBudget === 0` and no budget items), the hero button reads `budgets.setBudget` / `budgets.setBudgetA11y`.
- [ ] **AC-2 —** When the selected month already has at least one budget, the hero button reads `budgets.updateBudget` and a matching `budgets.updateBudgetA11y` label — in both `vi` (`Cập nhật ngân sách`) and `en` (`Update Budget`).
- [ ] **AC-3 —** The label follows the month selector: switching to a previous/next month that has (or lacks) budgets flips the button copy without a reload.
- [ ] **AC-4 —** The label state comes from the real budget data for that month (summary/`budgets.count`), not from a separate local flag that can drift after create/delete.
- [ ] **AC-5 —** Tapping the button keeps its current behaviour (opens `BudgetModal` for the selected month) — this is a copy/state fix only.
- [ ] **AC-6 —** Unit tests added/updated for the hero component: one case with no budgets and one with existing budgets, asserting the rendered label and `accessibilityLabel` (`*.test.tsx` under `frontend/src/features/budgets/components/`), per AGENTS.md §8.

## Notes

- Files likely to change: `frontend/src/features/budgets/components/BudgetSummaryHero.tsx`, `frontend/src/app/(tabs)/explore.tsx` (passes `summary` / needs the budget count), `frontend/src/i18n/locales/{vi,en}/budgets.ts` (new `budgets.updateBudgetA11y` key).
- Expo SDK 57, bun only; run `bun run lint`, `bun run typecheck`, `bun run format:check` and `bun run test` before reporting.
- Don't touch `main` — work on `dev-hieu`.

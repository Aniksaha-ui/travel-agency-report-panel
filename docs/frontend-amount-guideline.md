# Frontend Amount Guideline

This document is the frontend source of truth for money-related fields in `travel-booking-backend-revamp`.

Backend references used for this guideline:

- `src/modules/expense/expense.validation.ts`
- `src/modules/expense/expense.service.ts`
- `src/utils/serializeData.ts`
- `tests/expense-transactions.test.cjs`
- `prisma/schema.prisma`

## 1. Golden rules

1. Do not guess amount meaning from the field name alone.
2. In the active expense API, `amount` is usually the raw entered amount.
3. Transaction sign is not stored in `amount`. Sign comes from `transactionType`.
4. If the backend already returns a derived amount like `current_balance`, `spent_amount`, `remaining`, `utilization`, or `amount_paid`, use that instead of recomputing in frontend.
5. Not all backend endpoints normalize field names the same way. Some return camelCase aliases, some still return snake_case.

## 2. How money is serialized in API responses

The backend converts Prisma `Decimal` values to JavaScript `number` before sending JSON. That means most normalized finance fields come as numbers, not strings.

Important exception:

- Legacy database columns that are actually stored as `VARCHAR` stay strings.
- Examples: `fy_report.payment_amount`, `fy_report.refund`, `fy_report.costing`, `transactions.store_amount`, `transactions.settled_amount`, `transactions.customer_paid_amount`.

Frontend rule:

- Treat active expense-module amounts as numbers.
- Treat legacy string money columns as strings until backend explicitly normalizes them.

## 3. Transaction amount rules

Applies to `expense_transactions`.

### `amount`

- Required.
- Must be positive.
- Represents the raw entered transaction value.
- Stored in the transaction currency.
- Never send negative values for expense or transfer.

### `transactionType`

This controls the business meaning of the amount:

- `income`: money increases
- `reimbursement`: money increases
- `expense`: money decreases
- `transfer`: money decreases

Frontend display rule:

- Show sign based on `transactionType`, not based on whether `amount` is negative.

Good examples:

- Expense of 500 BDT: `transactionType = "expense"`, `amount = 500`
- Income of 5000 BDT: `transactionType = "income"`, `amount = 5000`

Bad example:

- Expense of `-500`

### `convertedAmount`

- Optional.
- Must be positive when provided.
- Used for wallet balance calculation.
- Usually represents the wallet/base-currency equivalent of `amount`.

### `exchangeRate`

- Optional.
- Only meaningful together with `convertedAmount`.

### Balance calculation rule

For wallet balance, backend uses:

- `convertedAmount` if present
- otherwise `amount`

Then it applies direction by `transactionType`.

Current backend formula:

`current_balance = initial_balance + income + reimbursement - expense - transfer`

Where each transaction contributes:

- `convertedAmount` when available
- otherwise `amount`

### Filtering rule

Transaction list filters `minAmount` and `maxAmount` are applied on raw `amount`, not `convertedAmount`.

### Reporting rule

Most reporting endpoints sum raw `amount`, not `convertedAmount`.

This includes:

- overview income/expense totals
- category reports
- payment method reports
- tax reports
- budget spent calculations

Frontend implication:

- Do not recompute dashboard totals from wallet-balance logic.
- Wallet balance and reports are not calculated from the exact same field source.

## 4. Wallet amount rules

Applies to `wallets`.

### `initial_balance`

- Opening balance of the wallet.
- It is the base starting point for future balance calculations.

### `current_balance`

- Current backend balance for the wallet.
- This is a derived operational value unless frontend explicitly sends an override.

Backend behavior:

- On wallet create:
  - if `currentBalance` is omitted, backend sets `current_balance = initial_balance`
- On wallet update:
  - if `initialBalance` changes and `currentBalance` is not supplied, backend recalculates `current_balance`
  - if `currentBalance` is supplied, backend accepts the explicit value

Frontend rule:

- Prefer showing backend `current_balance` as the source of truth.
- Do not maintain a separate frontend-only balance formula.

## 5. Budget and goal amount rules

### Personal budgets

Applies to `budgets`.

- `amount`: budget limit
- `spent_amount`: backend-computed expense total inside the date range

Important:

- `spent_amount` is aggregated from transaction `amount`
- it is not aggregated from `converted_amount`

Derived report fields returned by backend may include:

- `remaining = amount - spent_amount`
- `utilization = (spent_amount / amount) * 100`

Use backend-derived report fields when available.

### Shared budgets

Applies to `shared_budgets`.

- `amount`: shared budget limit
- `spent_amount`: consumed amount

Same frontend rule:

- treat `amount` as limit
- treat `spent_amount` as already-consumed money

### Saving goals

Applies to `saving_goals`.

- `target_amount`: goal target
- `current_amount`: money already saved toward the goal

Report endpoints may expose camelCase aliases such as:

- `targetAmount`
- `currentAmount`
- `progressPercent`

## 6. Split expense rules

Applies to `split_expenses` and `split_expense_members`.

### `totalAmount`

- Total shared expense amount for the split event.

### `shareAmount`

- Individual member share.

Backend validation rule:

- sum of all member `shareAmount` values must equal `totalAmount`
- tolerance is `0.01`

Frontend rule:

- Do not allow a split payload where shares and total disagree.
- Show a small rounding tolerance only for display, not for changing backend truth.

### `paidByUserId`

- Identifies who actually paid the full shared expense.
- It does not mean each member already paid their own `shareAmount`.

### `paidStatus`

- Tracks whether a member settled their share.
- It is separate from `paidByUserId`.

## 7. Subscription and coupon amount rules

Applies to `plans`, `coupons`, `user_subscriptions`, `subscription_payments`.

### `price`

- Base plan price before coupon.
- API contract: this should be a JSON `number` such as `14.99`.
- If frontend ever receives a Prisma decimal object shape like `{ s, e, d }`, treat that as a backend serialization bug, not a supported response format.

### `discountValue`

- Coupon value.
- Meaning depends on `discountType`:
  - `flat`: fixed money reduction
  - `percentage`: percentage reduction from plan price

### `maxDiscountAmount`

- Caps the discount size.
- It is not the final payable amount.

### `amount_paid`

- Final payable amount after coupon calculation.
- Backend clamps this to a minimum of `0`.

### `subscription_payments.amount`

- Actual payment record amount for the subscription.
- In current implementation it is created from the same final `amount_paid`.

Frontend rule:

- Display coupon math from backend result when available.
- Do not assume `price - discountValue` is always correct because percentage and max-discount cap both change the final amount.

## 8. Expense claim and reimbursement rules

Applies to `expense_claims` and `reimbursements`.

### Claim `amount`

- Original claimed expense amount.

### `reimbursable_amount`

- Amount eligible for reimbursement.
- May be smaller than the original claim amount.
- Should not be assumed equal to claim `amount`.

### Reimbursement `amount`

- Actual payout amount for a reimbursement action.
- This can also differ from both claim `amount` and `reimbursable_amount`.

Frontend rule:

- Keep these three concepts separate in UI:
  - claimed amount
  - reimbursable amount
  - paid reimbursement amount

## 9. Naming inconsistency guideline

The backend is not fully consistent in response shape yet.

### Expense transaction responses

These are relatively frontend-friendly and include aliases such as:

- `transactionType`
- `walletId`
- `categoryId`
- `paymentMethodId`
- `currencyId`
- `convertedAmount`
- `exchangeRate`
- `transactionDate`
- `dueDate`
- `merchantName`

### Wallets, budgets, subscriptions, claims, reimbursements

Many of these are still returned closer to Prisma/database shape, for example:

- `initial_balance`
- `current_balance`
- `spent_amount`
- `amount_paid`
- `reimbursable_amount`

Frontend rule:

- Standardize this in the frontend mapping layer.
- Do not mix snake_case and camelCase directly throughout components.

Recommended UI model examples:

- `wallet.currentBalance <- api.current_balance`
- `budget.spentAmount <- api.spent_amount`
- `subscription.amountPaid <- api.amount_paid`
- `claim.reimbursableAmount <- api.reimbursable_amount`

## 10. Legacy travel schema caution

These older travel models exist in the same database schema but are not normalized like the expense module.

### Safer decimal-based travel fields

- `company_accounts.amount`
- `hotel_booking_invoices.total_amount`
- `hotel_bookings.total_cost`
- `package_bookings.total_cost`
- `payments.amount`
- `price_packages.adult_price`
- `price_packages.child_price`
- `refunds.amount`
- `room_prices.price_per_night`
- `trip_package_costings.cost_amount`
- `trips.price`

### Legacy non-normalized string money fields

- `fy_report.payment_amount`
- `fy_report.refund`
- `fy_report.costing`
- `transactions.store_amount`
- `transactions.settled_amount`
- `transactions.customer_paid_amount`

### Legacy integer money field

- `account_history.amount`

Frontend rule:

- Do not assume all travel-domain amount fields are decimals.
- Do not assume all travel-domain amount fields are already numeric in API responses.
- Add per-endpoint parsing rules if these tables are exposed later.

## 11. Practical do and do not

Do:

- send positive transaction `amount`
- use `transactionType` to decide debit vs credit display
- prefer backend-derived `current_balance`, `spent_amount`, `remaining`, `utilization`, and `amount_paid`
- map snake_case responses into a stable frontend view model
- treat legacy string money columns as strings unless backend normalizes them

Do not:

- send negative expense amounts
- calculate wallet balance only from raw `amount` when `convertedAmount` exists
- assume reports are based on `convertedAmount`
- assume `amount`, `reimbursable_amount`, and reimbursement `amount` mean the same thing
- assume every endpoint returns camelCase

## 12. Recommended frontend vocabulary

Use these meanings consistently in frontend labels and variable names:

- `amount`: raw transaction or record amount
- `convertedAmount`: wallet/base-currency equivalent used for balance
- `initialBalance`: opening wallet balance
- `currentBalance`: backend current wallet balance
- `budgetAmount`: allowed budget
- `spentAmount`: already consumed budget
- `amountPaid`: final subscription amount paid
- `claimAmount`: claimed expense amount
- `reimbursableAmount`: approved/eligible claim amount
- `reimbursementAmount`: actual payout amount

If frontend follows these rules, it will match the current backend behavior instead of mixing amount meanings across modules.

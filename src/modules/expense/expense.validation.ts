import { z } from "zod";

const dateInputSchema = z.string().datetime().or(z.string().date());
const optionalDate = dateInputSchema.optional();
const walletTypeSchema = z.enum(["cash", "bank", "card", "mobile_wallet"]);
const hasOwn = (value: Record<string, unknown>, key: string) =>
  Object.prototype.hasOwnProperty.call(value, key);
const pickAliasedValue = (value: Record<string, unknown>, camelKey: string, snakeKey: string) => {
  if (hasOwn(value, camelKey)) {
    return value[camelKey];
  }

  if (hasOwn(value, snakeKey)) {
    return value[snakeKey];
  }

  return undefined;
};
const parseOptionalValue = (value: unknown) => {
  if (value === "" || value === null || value === undefined) {
    return undefined;
  }

  return value;
};
const optionalPositiveIdSchema = z.preprocess((value) => {
  if (value === "" || value === null || value === undefined) {
    return undefined;
  }

  const parsedValue = Number(value);

  if (!Number.isFinite(parsedValue)) {
    return value;
  }

  if (parsedValue === 0) {
    return undefined;
  }

  if (!Number.isInteger(parsedValue) || parsedValue < 0) {
    return value;
  }

  return parsedValue;
}, z.number().int().positive().optional());
const clearablePositiveIdSchema = z.preprocess((value) => {
  if (value === undefined) {
    return undefined;
  }

  if (value === "" || value === null) {
    return null;
  }

  const parsedValue = Number(value);

  if (!Number.isFinite(parsedValue)) {
    return value;
  }

  if (parsedValue === 0) {
    return null;
  }

  if (!Number.isInteger(parsedValue) || parsedValue < 0) {
    return value;
  }

  return parsedValue;
}, z.number().int().positive().nullable().optional());
const clearablePositiveNumberSchema = z.preprocess((value) => {
  if (value === undefined) {
    return undefined;
  }

  if (value === "" || value === null) {
    return null;
  }

  const parsedValue = Number(value);

  return Number.isFinite(parsedValue) ? parsedValue : value;
}, z.number().positive().nullable().optional());
const optionalBooleanSchema = z.preprocess((value) => {
  if (value === "" || value === null || value === undefined) {
    return undefined;
  }

  if (typeof value === "string") {
    const normalisedValue = value.trim().toLowerCase();

    if (normalisedValue === "true" || normalisedValue === "1") {
      return true;
    }

    if (normalisedValue === "false" || normalisedValue === "0") {
      return false;
    }
  }

  return value;
}, z.boolean().optional());
const optionalTransactionDateSchema = z.preprocess(parseOptionalValue, dateInputSchema.optional());
const clearableDateSchema = z.preprocess((value) => {
  if (value === undefined) {
    return undefined;
  }

  if (value === "" || value === null) {
    return null;
  }

  return value;
}, dateInputSchema.nullable().optional());

const normaliseWalletBody = ({
  initial_balance,
  current_balance,
  currency_id,
  ...value
}: {
  initial_balance?: number;
  current_balance?: number;
  currency_id?: number;
  initialBalance?: number;
  currentBalance?: number;
  currencyId?: number;
  name?: string;
  type?: "cash" | "bank" | "card" | "mobile_wallet";
}) => ({
  ...value,
  initialBalance: value.initialBalance ?? initial_balance,
  currentBalance: value.currentBalance ?? current_balance,
  currencyId: value.currencyId ?? currency_id,
});

const walletBodySchema = z
  .object({
    name: z.string().min(1).optional(),
    type: walletTypeSchema.optional(),
    initialBalance: z.coerce.number().nonnegative().optional(),
    initial_balance: z.coerce.number().nonnegative().optional(),
    currentBalance: z.coerce.number().nonnegative().optional(),
    current_balance: z.coerce.number().nonnegative().optional(),
    currencyId: z.coerce.number().int().positive().optional(),
    currency_id: z.coerce.number().int().positive().optional(),
  })
  .transform(normaliseWalletBody);

const createWalletValidationSchema = z.object({
  body: walletBodySchema.superRefine((value, context) => {
    if (!value.name) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["name"],
        message: "Wallet name is required",
      });
    }

    if (!value.type) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["type"],
        message: "Wallet type is required",
      });
    }

    if (value.currencyId === undefined) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["currencyId"],
        message: "Currency is required",
      });
    }
  }),
});

const updateWalletValidationSchema = z.object({
  body: walletBodySchema,
});

const createCategoryValidationSchema = z.object({
  body: z.object({
    name: z.string().min(1),
    slug: z.string().optional(),
    type: z.enum(["income", "expense"]),
    icon: z.string().optional(),
    color: z.string().optional(),
    parentId: z.number().int().positive().optional(),
    isTaxDeductible: z.boolean().optional(),
  }),
});

const updateCategoryValidationSchema = z.object({
  body: createCategoryValidationSchema.shape.body.partial(),
});

const createPaymentMethodValidationSchema = z.object({
  body: z.object({
    name: z.string().min(1),
    type: z.string().min(1),
    provider: z.string().optional(),
  }),
});

const updatePaymentMethodValidationSchema = z.object({
  body: createPaymentMethodValidationSchema.shape.body.partial(),
});

const createTagValidationSchema = z.object({
  body: z.object({
    name: z.string().min(1),
    color: z.string().optional(),
  }),
});

const updateTagValidationSchema = z.object({
  body: createTagValidationSchema.shape.body.partial(),
});

const attachmentSchema = z.object({
  fileUrl: z.string().url(),
  fileName: z.string().optional(),
  fileType: z.string().min(1),
  fileSize: z.number().int().nonnegative().optional(),
});

const transactionTypeSchema = z.enum(["income", "expense", "transfer", "reimbursement"]);
const optionalTransactionTypeSchema = z.preprocess(parseOptionalValue, transactionTypeSchema.optional());

type TTransactionBodyInput = Record<string, unknown> & {
  walletId?: number;
  wallet_id?: number;
  categoryId?: number | null;
  category_id?: number | null;
  paymentMethodId?: number | null;
  payment_method_id?: number | null;
  currencyId?: number;
  currency_id?: number;
  transactionType?: "income" | "expense" | "transfer" | "reimbursement";
  transaction_type?: "income" | "expense" | "transfer" | "reimbursement";
  amount?: number;
  convertedAmount?: number | null;
  converted_amount?: number | null;
  exchangeRate?: number | null;
  exchange_rate?: number | null;
  transactionDate?: string;
  transaction_date?: string;
  dueDate?: string | null;
  due_date?: string | null;
  note?: string;
  merchantName?: string;
  merchant_name?: string;
  location?: string;
  isRecurring?: boolean;
  is_recurring?: boolean;
  isTaxRelated?: boolean;
  is_tax_related?: boolean;
  receiptScanStatus?: string;
  receipt_scan_status?: string;
  tagIds?: number[];
  tag_ids?: number[];
  attachments?: Array<{
    fileUrl: string;
    fileName?: string;
    fileType: string;
    fileSize?: number;
  }>;
};

const normaliseTransactionBody = (input: TTransactionBodyInput) => {
  const {
    wallet_id,
    category_id,
    payment_method_id,
    currency_id,
    transaction_type,
    converted_amount,
    exchange_rate,
    transaction_date,
    due_date,
    merchant_name,
    is_recurring,
    is_tax_related,
    receipt_scan_status,
    tag_ids,
    ...value
  } = input;

  return {
    ...value,
    walletId: pickAliasedValue(input, "walletId", "wallet_id") as number | undefined,
    categoryId: pickAliasedValue(input, "categoryId", "category_id") as number | null | undefined,
    paymentMethodId: pickAliasedValue(input, "paymentMethodId", "payment_method_id") as
      | number
      | null
      | undefined,
    currencyId: pickAliasedValue(input, "currencyId", "currency_id") as number | undefined,
    transactionType: pickAliasedValue(input, "transactionType", "transaction_type") as
      | "income"
      | "expense"
      | "transfer"
      | "reimbursement"
      | undefined,
    convertedAmount: pickAliasedValue(input, "convertedAmount", "converted_amount") as
      | number
      | null
      | undefined,
    exchangeRate: pickAliasedValue(input, "exchangeRate", "exchange_rate") as number | null | undefined,
    transactionDate: pickAliasedValue(input, "transactionDate", "transaction_date") as string | undefined,
    dueDate: pickAliasedValue(input, "dueDate", "due_date") as string | null | undefined,
    merchantName: pickAliasedValue(input, "merchantName", "merchant_name") as string | undefined,
    isRecurring: pickAliasedValue(input, "isRecurring", "is_recurring") as boolean | undefined,
    isTaxRelated: pickAliasedValue(input, "isTaxRelated", "is_tax_related") as boolean | undefined,
    receiptScanStatus: pickAliasedValue(input, "receiptScanStatus", "receipt_scan_status") as string | undefined,
    tagIds: pickAliasedValue(input, "tagIds", "tag_ids") as number[] | undefined,
  };
};

const transactionBodySchema = z
  .object({
    walletId: optionalPositiveIdSchema,
    wallet_id: optionalPositiveIdSchema,
    categoryId: clearablePositiveIdSchema,
    category_id: clearablePositiveIdSchema,
    paymentMethodId: clearablePositiveIdSchema,
    payment_method_id: clearablePositiveIdSchema,
    currencyId: optionalPositiveIdSchema,
    currency_id: optionalPositiveIdSchema,
    transactionType: optionalTransactionTypeSchema,
    transaction_type: optionalTransactionTypeSchema,
    amount: z.coerce.number().positive().optional(),
    convertedAmount: clearablePositiveNumberSchema,
    converted_amount: clearablePositiveNumberSchema,
    exchangeRate: clearablePositiveNumberSchema,
    exchange_rate: clearablePositiveNumberSchema,
    transactionDate: optionalTransactionDateSchema,
    transaction_date: optionalTransactionDateSchema,
    dueDate: clearableDateSchema,
    due_date: clearableDateSchema,
    note: z.string().optional(),
    merchantName: z.string().optional(),
    merchant_name: z.string().optional(),
    location: z.string().optional(),
    isRecurring: optionalBooleanSchema,
    is_recurring: optionalBooleanSchema,
    isTaxRelated: optionalBooleanSchema,
    is_tax_related: optionalBooleanSchema,
    receiptScanStatus: z.string().optional(),
    receipt_scan_status: z.string().optional(),
    tagIds: z.array(z.coerce.number().int().positive()).optional(),
    tag_ids: z.array(z.coerce.number().int().positive()).optional(),
    attachments: z.array(attachmentSchema).optional(),
  })
  .transform(normaliseTransactionBody);

const createTransactionValidationSchema = z.object({
  body: transactionBodySchema.superRefine((value, context) => {
    if (!value.walletId) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["walletId"],
        message: "Wallet is required",
      });
    }

    if (!value.transactionType) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["transactionType"],
        message: "Transaction type is required",
      });
    }

    if (value.amount === undefined) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["amount"],
        message: "Amount is required",
      });
    }

    if (!value.transactionDate) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["transactionDate"],
        message: "Transaction date is required",
      });
    }
  }),
});

const updateTransactionValidationSchema = z.object({
  body: transactionBodySchema,
});

const createBudgetValidationSchema = z.object({
  body: z.object({
    categoryId: z.number().int().positive().optional(),
    title: z.string().optional(),
    periodType: z.enum(["daily", "weekly", "monthly", "yearly"]),
    amount: z.number().positive(),
    startDate: z.string().datetime().or(z.string().date()),
    endDate: z.string().datetime().or(z.string().date()),
    alertPercentage: z.number().int().min(1).max(100).optional(),
  }),
});

const updateBudgetValidationSchema = z.object({
  body: createBudgetValidationSchema.shape.body.partial(),
});

const createRecurringTransactionValidationSchema = z.object({
  body: z.object({
    walletId: z.number().int().positive(),
    categoryId: z.number().int().positive().optional(),
    paymentMethodId: z.number().int().positive().optional(),
    currencyId: z.number().int().positive(),
    title: z.string().min(1),
    transactionType: z.enum(["income", "expense", "transfer", "reimbursement"]),
    amount: z.number().positive(),
    frequency: z.enum(["daily", "weekly", "monthly", "yearly"]),
    intervalCount: z.number().int().positive().optional(),
    nextRunDate: z.string().datetime().or(z.string().date()),
    startDate: z.string().datetime().or(z.string().date()),
    endDate: optionalDate,
    dueDay: z.number().int().min(1).max(31).optional(),
    note: z.string().optional(),
  }),
});

const updateRecurringTransactionValidationSchema = z.object({
  body: createRecurringTransactionValidationSchema.shape.body.partial(),
});

const createBillReminderValidationSchema = z.object({
  body: z.object({
    recurringTransactionId: z.number().int().positive().optional(),
    paymentMethodId: z.number().int().positive().optional(),
    currencyId: z.number().int().positive(),
    title: z.string().min(1),
    amount: z.number().positive(),
    dueDate: z.string().datetime().or(z.string().date()),
    reminderDate: optionalDate,
    note: z.string().optional(),
  }),
});

const updateBillReminderValidationSchema = z.object({
  body: createBillReminderValidationSchema.shape.body
    .partial()
    .extend({
      status: z.enum(["upcoming", "due", "completed", "cancelled"]).optional(),
      isPaid: z.boolean().optional(),
    }),
});

const createSavingGoalValidationSchema = z.object({
  body: z.object({
    title: z.string().min(1),
    description: z.string().optional(),
    targetAmount: z.number().positive(),
    currentAmount: z.number().nonnegative().optional(),
    targetDate: optionalDate,
  }),
});

const updateSavingGoalValidationSchema = z.object({
  body: createSavingGoalValidationSchema.shape.body
    .partial()
    .extend({
      status: z.enum(["active", "achieved", "paused", "cancelled"]).optional(),
      incrementAmount: z.number().positive().optional(),
    }),
});

const createGroupValidationSchema = z.object({
  body: z.object({
    name: z.string().min(1),
    type: z.enum(["family", "household", "business", "trip"]),
    currencyId: z.number().int().positive(),
  }),
});

const updateGroupValidationSchema = z.object({
  body: createGroupValidationSchema.shape.body.partial().extend({
    status: z.string().optional(),
  }),
});

const createGroupMemberValidationSchema = z.object({
  body: z.object({
    userId: z.number().int().positive(),
    role: z.enum(["owner", "admin", "member", "manager", "employee"]).optional(),
    spendingLimit: z.number().nonnegative().optional(),
  }),
});

const updateGroupMemberValidationSchema = z.object({
  body: z.object({
    role: z.enum(["owner", "admin", "member", "manager", "employee"]).optional(),
    spendingLimit: z.number().nonnegative().optional(),
    status: z.string().optional(),
  }),
});

const createSharedBudgetValidationSchema = z.object({
  body: z.object({
    title: z.string().min(1),
    amount: z.number().positive(),
    startDate: z.string().datetime().or(z.string().date()),
    endDate: z.string().datetime().or(z.string().date()),
    alertPercentage: z.number().int().min(1).max(100).optional(),
  }),
});

const updateSharedBudgetValidationSchema = z.object({
  body: createSharedBudgetValidationSchema.shape.body.partial().extend({
    status: z.string().optional(),
  }),
});

const createSplitExpenseValidationSchema = z.object({
  body: z.object({
    transactionId: z.number().int().positive(),
    groupId: z.number().int().positive(),
    paidByUserId: z.number().int().positive(),
    totalAmount: z.number().positive(),
    members: z.array(
      z.object({
        userId: z.number().int().positive(),
        shareAmount: z.number().positive(),
        paidStatus: z.enum(["unpaid", "paid"]).optional(),
      }),
    ),
  }),
});

const createSubscriptionValidationSchema = z.object({
  body: z.object({
    planId: z.number().int().positive(),
    couponCode: z.string().optional(),
    startDate: optionalDate,
    endDate: optionalDate,
    autoRenew: z.boolean().optional(),
    paymentGateway: z.string().optional(),
  }),
});

const couponBodyValidationSchema = z.object({
  code: z.string().min(1),
  title: z.string().min(1),
  description: z.string().optional(),
  discountType: z.enum(["flat", "percentage"]),
  discountValue: z.number().positive(),
  maxDiscountAmount: z.number().positive().optional(),
  usageLimit: z.number().int().positive().optional(),
  startDate: optionalDate,
  endDate: optionalDate,
  status: z.string().optional(),
});

const createCouponValidationSchema = z.object({
  body: couponBodyValidationSchema.superRefine((value, context) => {
    if (!value.startDate || !value.endDate) {
      return;
    }

    const startDate = new Date(value.startDate);
    const endDate = new Date(value.endDate);

    if (startDate.getTime() > endDate.getTime()) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["endDate"],
        message: "End date must be on or after the start date",
      });
    }
  }),
});

const updateCouponValidationSchema = z.object({
  body: couponBodyValidationSchema.partial().superRefine((value, context) => {
    if (!value.startDate || !value.endDate) {
      return;
    }

    const startDate = new Date(value.startDate);
    const endDate = new Date(value.endDate);

    if (startDate.getTime() > endDate.getTime()) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["endDate"],
        message: "End date must be on or after the start date",
      });
    }
  }),
});

const createPlanValidationSchema = z.object({
  body: z.object({
    code: z.string().min(1),
    name: z.string().min(1),
    description: z.string().optional(),
    price: z.number().nonnegative(),
    billingCycle: z.enum(["monthly", "yearly"]),
    maxWallets: z.number().int().nonnegative().optional(),
    maxFamilyMembers: z.number().int().nonnegative().optional(),
    maxBusinessMembers: z.number().int().nonnegative().optional(),
    aiEnabled: z.boolean().optional(),
    ocrEnabled: z.boolean().optional(),
    receiptUploadEnabled: z.boolean().optional(),
    advancedReportsEnabled: z.boolean().optional(),
    status: z.string().optional(),
  }),
});

const updatePlanValidationSchema = z.object({
  body: createPlanValidationSchema.shape.body.partial(),
});

const createSupportTicketValidationSchema = z.object({
  body: z.object({
    subject: z.string().min(1),
    message: z.string().min(1),
    priority: z.enum(["low", "medium", "high", "urgent"]).optional(),
  }),
});

const updateSupportTicketValidationSchema = z.object({
  body: z.object({
    assignedAdminId: z.number().int().positive().optional(),
    status: z.enum(["open", "in_progress", "resolved", "closed"]).optional(),
    priority: z.enum(["low", "medium", "high", "urgent"]).optional(),
    resolutionNote: z.string().optional(),
  }),
});

const createDepartmentValidationSchema = z.object({
  body: z.object({
    name: z.string().min(1),
    description: z.string().optional(),
    status: z.string().optional(),
  }),
});

const updateDepartmentValidationSchema = z.object({
  body: createDepartmentValidationSchema.shape.body.partial(),
});

const createPolicyValidationSchema = z.object({
  body: z.object({
    departmentId: z.number().int().positive().optional(),
    title: z.string().min(1),
    description: z.string().min(1),
    maxClaimAmount: z.number().positive().optional(),
    allowedCategories: z.array(z.number().int().positive()).optional(),
    requiresReceiptOver: z.number().positive().optional(),
    status: z.enum(["active", "inactive", "draft"]).optional(),
  }),
});

const updatePolicyValidationSchema = z.object({
  body: createPolicyValidationSchema.shape.body.partial(),
});

const createExpenseClaimValidationSchema = z.object({
  body: z.object({
    managerId: z.number().int().positive().optional(),
    departmentId: z.number().int().positive().optional(),
    policyId: z.number().int().positive().optional(),
    transactionId: z.number().int().positive().optional(),
    categoryId: z.number().int().positive().optional(),
    currencyId: z.number().int().positive(),
    title: z.string().min(1),
    description: z.string().optional(),
    amount: z.number().positive(),
    reimbursableAmount: z.number().positive().optional(),
  }),
});

const updateExpenseClaimValidationSchema = z.object({
  body: createExpenseClaimValidationSchema.shape.body.partial().extend({
    receiptVerified: z.boolean().optional(),
    status: z.enum(["submitted", "under_review", "approved", "rejected", "reimbursed"]).optional(),
    reimbursementStatus: z.enum(["pending", "processing", "paid", "rejected"]).optional(),
  }),
});

const createClaimReviewValidationSchema = z.object({
  body: z.object({
    action: z.enum(["approve", "reject", "request_changes"]),
    comment: z.string().optional(),
  }),
});

const createReimbursementValidationSchema = z.object({
  body: z.object({
    amount: z.number().positive(),
    method: z.string().min(1),
    reference: z.string().optional(),
    status: z.enum(["pending", "processing", "paid", "rejected"]).optional(),
    processedAt: optionalDate,
  }),
});

const createIntegrationValidationSchema = z.object({
  body: z.object({
    provider: z.string().min(1),
    status: z.enum(["connected", "disconnected", "error"]).optional(),
    config: z.record(z.string(), z.any()).optional(),
    lastSyncAt: optionalDate,
  }),
});

const updateIntegrationValidationSchema = z.object({
  body: createIntegrationValidationSchema.shape.body.partial(),
});

const bootstrapValidationSchema = z.object({
  body: z.object({
    walletName: z.string().optional(),
    currencyCode: z.string().optional(),
  }),
});

const aiAutoCategoryValidationSchema = z.object({
  body: z.object({
    description: z.string().min(1),
    merchantName: z.string().optional(),
    amount: z.number().positive().optional(),
  }),
});

const aiReceiptOcrValidationSchema = z.object({
  body: z.object({
    ocrText: z.string().min(1),
  }),
});

const aiVoiceEntryValidationSchema = z.object({
  body: z.object({
    transcript: z.string().min(1),
  }),
});

const aiChatValidationSchema = z.object({
  body: z.object({
    question: z.string().min(1),
    month: z.number().int().min(1).max(12).optional(),
    year: z.number().int().min(2000).optional(),
  }),
});

export const ExpenseValidation = {
  bootstrapValidationSchema,
  createWalletValidationSchema,
  updateWalletValidationSchema,
  createCategoryValidationSchema,
  updateCategoryValidationSchema,
  createPaymentMethodValidationSchema,
  updatePaymentMethodValidationSchema,
  createTagValidationSchema,
  updateTagValidationSchema,
  createTransactionValidationSchema,
  updateTransactionValidationSchema,
  createBudgetValidationSchema,
  updateBudgetValidationSchema,
  createRecurringTransactionValidationSchema,
  updateRecurringTransactionValidationSchema,
  createBillReminderValidationSchema,
  updateBillReminderValidationSchema,
  createSavingGoalValidationSchema,
  updateSavingGoalValidationSchema,
  createGroupValidationSchema,
  updateGroupValidationSchema,
  createGroupMemberValidationSchema,
  updateGroupMemberValidationSchema,
  createSharedBudgetValidationSchema,
  updateSharedBudgetValidationSchema,
  createSplitExpenseValidationSchema,
  createSubscriptionValidationSchema,
  createCouponValidationSchema,
  updateCouponValidationSchema,
  createPlanValidationSchema,
  updatePlanValidationSchema,
  createSupportTicketValidationSchema,
  updateSupportTicketValidationSchema,
  createDepartmentValidationSchema,
  updateDepartmentValidationSchema,
  createPolicyValidationSchema,
  updatePolicyValidationSchema,
  createExpenseClaimValidationSchema,
  updateExpenseClaimValidationSchema,
  createClaimReviewValidationSchema,
  createReimbursementValidationSchema,
  createIntegrationValidationSchema,
  updateIntegrationValidationSchema,
  aiAutoCategoryValidationSchema,
  aiReceiptOcrValidationSchema,
  aiVoiceEntryValidationSchema,
  aiChatValidationSchema,
};

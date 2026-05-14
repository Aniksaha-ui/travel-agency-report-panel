import { z } from "zod";

const optionalDate = z.string().datetime().or(z.string().date()).optional();
const walletTypeSchema = z.enum(["cash", "bank", "card", "mobile_wallet"]);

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

const createTransactionValidationSchema = z.object({
  body: z.object({
    walletId: z.number().int().positive(),
    categoryId: z.number().int().positive().optional(),
    paymentMethodId: z.number().int().positive().optional(),
    currencyId: z.number().int().positive().optional(),
    transactionType: z.enum(["income", "expense", "transfer", "reimbursement"]),
    amount: z.number().positive(),
    convertedAmount: z.number().positive().optional(),
    exchangeRate: z.number().positive().optional(),
    transactionDate: z.string().datetime().or(z.string().date()),
    dueDate: optionalDate,
    note: z.string().optional(),
    merchantName: z.string().optional(),
    location: z.string().optional(),
    isRecurring: z.boolean().optional(),
    isTaxRelated: z.boolean().optional(),
    receiptScanStatus: z.string().optional(),
    tagIds: z.array(z.number().int().positive()).optional(),
    attachments: z.array(attachmentSchema).optional(),
  }),
});

const updateTransactionValidationSchema = z.object({
  body: createTransactionValidationSchema.shape.body.partial(),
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

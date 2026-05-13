import { Router } from "express";
import validateRequest from "../../middlewares/validateRequest.middleware.js";
import requireRole from "../../middlewares/requireRole.middleware.js";
import { ExpenseController } from "./expense.controller.js";
import { ExpenseValidation } from "./expense.validation.js";

const router = Router();

router.post("/bootstrap", validateRequest(ExpenseValidation.bootstrapValidationSchema), ExpenseController.bootstrapWorkspace);
router.get("/dashboard", ExpenseController.getDashboard);

router.get("/currencies", ExpenseController.getCurrencies);
router.get("/plans", ExpenseController.listPlans);
router.get("/coupons", ExpenseController.listCoupons);

router.get("/wallets", ExpenseController.listWallets);
router.post("/wallets", validateRequest(ExpenseValidation.createWalletValidationSchema), ExpenseController.createWallet);
router.patch("/wallets/:id", validateRequest(ExpenseValidation.updateWalletValidationSchema), ExpenseController.updateWallet);
router.delete("/wallets/:id", ExpenseController.deleteWallet);

router.get("/categories", ExpenseController.listCategories);
router.post("/categories", validateRequest(ExpenseValidation.createCategoryValidationSchema), ExpenseController.createCategory);
router.patch(
  "/categories/:id",
  validateRequest(ExpenseValidation.updateCategoryValidationSchema),
  ExpenseController.updateCategory,
);
router.delete("/categories/:id", ExpenseController.deleteCategory);

router.get("/payment-methods", ExpenseController.listPaymentMethods);
router.post(
  "/payment-methods",
  validateRequest(ExpenseValidation.createPaymentMethodValidationSchema),
  ExpenseController.createPaymentMethod,
);
router.patch(
  "/payment-methods/:id",
  validateRequest(ExpenseValidation.updatePaymentMethodValidationSchema),
  ExpenseController.updatePaymentMethod,
);
router.delete("/payment-methods/:id", ExpenseController.deletePaymentMethod);

router.get("/tags", ExpenseController.listTags);
router.post("/tags", validateRequest(ExpenseValidation.createTagValidationSchema), ExpenseController.createTag);
router.patch("/tags/:id", validateRequest(ExpenseValidation.updateTagValidationSchema), ExpenseController.updateTag);
router.delete("/tags/:id", ExpenseController.deleteTag);

router.get("/transactions", ExpenseController.listTransactions);
router.post(
  "/transactions",
  validateRequest(ExpenseValidation.createTransactionValidationSchema),
  ExpenseController.createTransaction,
);
router.patch(
  "/transactions/:id",
  validateRequest(ExpenseValidation.updateTransactionValidationSchema),
  ExpenseController.updateTransaction,
);
router.delete("/transactions/:id", ExpenseController.deleteTransaction);

router.get("/budgets", ExpenseController.listBudgets);
router.post("/budgets", validateRequest(ExpenseValidation.createBudgetValidationSchema), ExpenseController.createBudget);
router.patch("/budgets/:id", validateRequest(ExpenseValidation.updateBudgetValidationSchema), ExpenseController.updateBudget);
router.delete("/budgets/:id", ExpenseController.deleteBudget);

router.get("/recurring-transactions", ExpenseController.listRecurringTransactions);
router.post(
  "/recurring-transactions",
  validateRequest(ExpenseValidation.createRecurringTransactionValidationSchema),
  ExpenseController.createRecurringTransaction,
);
router.patch(
  "/recurring-transactions/:id",
  validateRequest(ExpenseValidation.updateRecurringTransactionValidationSchema),
  ExpenseController.updateRecurringTransaction,
);
router.delete("/recurring-transactions/:id", ExpenseController.deleteRecurringTransaction);
router.post("/recurring-transactions/:id/run", ExpenseController.runRecurringTransaction);

router.get("/bill-reminders", ExpenseController.listBillReminders);
router.post(
  "/bill-reminders",
  validateRequest(ExpenseValidation.createBillReminderValidationSchema),
  ExpenseController.createBillReminder,
);
router.patch(
  "/bill-reminders/:id",
  validateRequest(ExpenseValidation.updateBillReminderValidationSchema),
  ExpenseController.updateBillReminder,
);

router.get("/saving-goals", ExpenseController.listSavingGoals);
router.post(
  "/saving-goals",
  validateRequest(ExpenseValidation.createSavingGoalValidationSchema),
  ExpenseController.createSavingGoal,
);
router.patch(
  "/saving-goals/:id",
  validateRequest(ExpenseValidation.updateSavingGoalValidationSchema),
  ExpenseController.updateSavingGoal,
);
router.delete("/saving-goals/:id", ExpenseController.deleteSavingGoal);

router.get("/groups", ExpenseController.listGroups);
router.post("/groups", validateRequest(ExpenseValidation.createGroupValidationSchema), ExpenseController.createGroup);
router.get("/groups/:id/report", ExpenseController.getGroupReport);
router.patch("/groups/:id", validateRequest(ExpenseValidation.updateGroupValidationSchema), ExpenseController.updateGroup);
router.post(
  "/groups/:id/members",
  validateRequest(ExpenseValidation.createGroupMemberValidationSchema),
  ExpenseController.addGroupMember,
);
router.patch(
  "/groups/:id/members/:memberId",
  validateRequest(ExpenseValidation.updateGroupMemberValidationSchema),
  ExpenseController.updateGroupMember,
);
router.delete("/groups/:id/members/:memberId", ExpenseController.removeGroupMember);
router.post(
  "/groups/:id/shared-budgets",
  validateRequest(ExpenseValidation.createSharedBudgetValidationSchema),
  ExpenseController.createSharedBudget,
);
router.patch(
  "/shared-budgets/:id",
  validateRequest(ExpenseValidation.updateSharedBudgetValidationSchema),
  ExpenseController.updateSharedBudget,
);

router.get("/split-expenses", ExpenseController.listSplitExpenses);
router.post(
  "/split-expenses",
  validateRequest(ExpenseValidation.createSplitExpenseValidationSchema),
  ExpenseController.createSplitExpense,
);

router.get("/subscriptions", ExpenseController.listSubscriptions);
router.get("/subscriptions/current", ExpenseController.getCurrentSubscription);
router.post(
  "/subscriptions",
  validateRequest(ExpenseValidation.createSubscriptionValidationSchema),
  ExpenseController.createSubscription,
);

router.get("/notifications", ExpenseController.listNotifications);
router.patch("/notifications/:id/read", ExpenseController.markNotificationRead);

router.get("/support-tickets", ExpenseController.listSupportTickets);
router.post(
  "/support-tickets",
  validateRequest(ExpenseValidation.createSupportTicketValidationSchema),
  ExpenseController.createSupportTicket,
);
router.patch(
  "/support-tickets/:id",
  requireRole("admin", "business_admin"),
  validateRequest(ExpenseValidation.updateSupportTicketValidationSchema),
  ExpenseController.updateSupportTicket,
);

router.get("/reports/summary", ExpenseController.getSummaryReport);
router.get("/reports/category", ExpenseController.getCategoryReport);
router.get("/reports/monthly", ExpenseController.getMonthlyReport);
router.get("/reports/yearly", ExpenseController.getYearlyReport);
router.get("/reports/payment-method", ExpenseController.getPaymentMethodReport);
router.get("/reports/tax", ExpenseController.getTaxReport);
router.get("/reports/health-score", ExpenseController.getHealthScoreReport);
router.get("/reports/budget-planner/50-30-20", ExpenseController.getBudgetPlanner503020);
router.get("/reports/export", ExpenseController.exportReport);

router.get("/insights", ExpenseController.listInsights);
router.post("/insights/generate", ExpenseController.generateInsights);
router.post(
  "/ai/auto-category",
  validateRequest(ExpenseValidation.aiAutoCategoryValidationSchema),
  ExpenseController.autoSuggestCategory,
);
router.post(
  "/ai/receipt-ocr",
  validateRequest(ExpenseValidation.aiReceiptOcrValidationSchema),
  ExpenseController.scanReceipt,
);
router.post(
  "/ai/voice-entry",
  validateRequest(ExpenseValidation.aiVoiceEntryValidationSchema),
  ExpenseController.parseVoiceEntry,
);
router.get("/ai/spending-analysis", ExpenseController.getSpendingAnalysis);
router.get("/ai/future-expense-prediction", ExpenseController.getFutureExpensePrediction);
router.get("/ai/unusual-transactions", ExpenseController.getUnusualTransactions);
router.get("/ai/why-more-this-month", ExpenseController.explainMonthlySpike);
router.post("/ai/chat", validateRequest(ExpenseValidation.aiChatValidationSchema), ExpenseController.chatAssistant);

router.get("/departments", ExpenseController.listDepartments);
router.post(
  "/departments",
  requireRole("admin", "business_admin", "manager"),
  validateRequest(ExpenseValidation.createDepartmentValidationSchema),
  ExpenseController.createDepartment,
);
router.patch(
  "/departments/:id",
  requireRole("admin", "business_admin", "manager"),
  validateRequest(ExpenseValidation.updateDepartmentValidationSchema),
  ExpenseController.updateDepartment,
);

router.get("/policies", ExpenseController.listPolicies);
router.post(
  "/policies",
  requireRole("admin", "business_admin", "manager"),
  validateRequest(ExpenseValidation.createPolicyValidationSchema),
  ExpenseController.createPolicy,
);
router.patch(
  "/policies/:id",
  requireRole("admin", "business_admin", "manager"),
  validateRequest(ExpenseValidation.updatePolicyValidationSchema),
  ExpenseController.updatePolicy,
);

router.get("/claims", ExpenseController.listExpenseClaims);
router.post(
  "/claims",
  validateRequest(ExpenseValidation.createExpenseClaimValidationSchema),
  ExpenseController.createExpenseClaim,
);
router.patch(
  "/claims/:id",
  validateRequest(ExpenseValidation.updateExpenseClaimValidationSchema),
  ExpenseController.updateExpenseClaim,
);
router.post(
  "/claims/:id/review",
  requireRole("admin", "business_admin", "manager"),
  validateRequest(ExpenseValidation.createClaimReviewValidationSchema),
  ExpenseController.reviewExpenseClaim,
);
router.post(
  "/claims/:id/reimburse",
  requireRole("admin", "business_admin", "manager"),
  validateRequest(ExpenseValidation.createReimbursementValidationSchema),
  ExpenseController.reimburseExpenseClaim,
);

router.get("/reimbursements", ExpenseController.listReimbursements);

router.get("/integrations", ExpenseController.listIntegrations);
router.post(
  "/integrations",
  requireRole("admin", "business_admin", "manager"),
  validateRequest(ExpenseValidation.createIntegrationValidationSchema),
  ExpenseController.createIntegration,
);
router.patch(
  "/integrations/:id",
  requireRole("admin", "business_admin", "manager"),
  validateRequest(ExpenseValidation.updateIntegrationValidationSchema),
  ExpenseController.updateIntegration,
);

router.get("/admin/dashboard", requireRole("admin", "business_admin"), ExpenseController.getAdminDashboard);
router.get("/admin/users", requireRole("admin", "business_admin"), ExpenseController.getAdminUsers);
router.get("/admin/analytics", requireRole("admin", "business_admin"), ExpenseController.getAdminAnalytics);
router.get("/admin/payments", requireRole("admin", "business_admin"), ExpenseController.getAdminPayments);
router.post(
  "/admin/plans",
  requireRole("admin", "business_admin"),
  validateRequest(ExpenseValidation.createPlanValidationSchema),
  ExpenseController.createPlan,
);
router.patch(
  "/admin/plans/:id",
  requireRole("admin", "business_admin"),
  validateRequest(ExpenseValidation.updatePlanValidationSchema),
  ExpenseController.updatePlan,
);
router.post(
  "/admin/coupons",
  requireRole("admin", "business_admin"),
  validateRequest(ExpenseValidation.createCouponValidationSchema),
  ExpenseController.createCoupon,
);
router.patch(
  "/admin/coupons/:id",
  requireRole("admin", "business_admin"),
  validateRequest(ExpenseValidation.updateCouponValidationSchema),
  ExpenseController.updateCoupon,
);

export default router;

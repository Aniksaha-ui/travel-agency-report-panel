import { Request, Response } from "express";
import catchAsync from "../../utils/catchAsync.js";
import sendResponse from "../../utils/sendResponse.js";
import { ExpenseService } from "./expense.service.js";

const getAuthUser = (req: Request) => (req as Request & { user: { id: number | string; role?: string } }).user;

const sendSuccess = <T>(
  res: Response,
  message: string,
  payload: {
    data: T;
    meta?: {
      page: number;
      limit: number;
      total: number;
      totalPage: number;
    };
  },
) =>
  sendResponse(res, {
    success: true,
    message,
    data: payload.data,
    meta: payload.meta,
  });

export const ExpenseController = {
  bootstrapWorkspace: catchAsync(async (req: Request, res: Response) => {
    const data = await ExpenseService.bootstrapWorkspace(getAuthUser(req), req.body);
    sendSuccess(res, "Expense workspace bootstrapped successfully", { data });
  }),

  getDashboard: catchAsync(async (req: Request, res: Response) => {
    const data = await ExpenseService.getDashboard(getAuthUser(req));
    sendSuccess(res, "Expense dashboard fetched successfully", { data });
  }),

  getCurrencies: catchAsync(async (_req: Request, res: Response) => {
    const data = await ExpenseService.getCurrencies();
    sendSuccess(res, "Currencies fetched successfully", { data });
  }),

  listPlans: catchAsync(async (_req: Request, res: Response) => {
    const data = await ExpenseService.listPlans();
    sendSuccess(res, "Subscription plans fetched successfully", { data });
  }),

  createPlan: catchAsync(async (req: Request, res: Response) => {
    const data = await ExpenseService.createPlan(req.body);
    sendSuccess(res, "Subscription plan created successfully", { data });
  }),

  updatePlan: catchAsync(async (req: Request, res: Response) => {
    const data = await ExpenseService.updatePlan(Number(req.params.id), req.body);
    sendSuccess(res, "Subscription plan updated successfully", { data });
  }),

  listCoupons: catchAsync(async (_req: Request, res: Response) => {
    const data = await ExpenseService.listCoupons();
    sendSuccess(res, "Coupons fetched successfully", { data });
  }),

  createCoupon: catchAsync(async (req: Request, res: Response) => {
    const data = await ExpenseService.createCoupon(req.body);
    sendSuccess(res, "Coupon created successfully", { data });
  }),

  updateCoupon: catchAsync(async (req: Request, res: Response) => {
    const data = await ExpenseService.updateCoupon(Number(req.params.id), req.body);
    sendSuccess(res, "Coupon updated successfully", { data });
  }),

  listWallets: catchAsync(async (req: Request, res: Response) => {
    const data = await ExpenseService.listWallets(getAuthUser(req));
    sendSuccess(res, "Wallets fetched successfully", { data });
  }),

  createWallet: catchAsync(async (req: Request, res: Response) => {
    const data = await ExpenseService.createWallet(getAuthUser(req), req.body);
    sendSuccess(res, "Wallet created successfully", { data });
  }),

  updateWallet: catchAsync(async (req: Request, res: Response) => {
    const data = await ExpenseService.updateWallet(getAuthUser(req), Number(req.params.id), req.body);
    sendSuccess(res, "Wallet updated successfully", { data });
  }),

  deleteWallet: catchAsync(async (req: Request, res: Response) => {
    await ExpenseService.deleteWallet(getAuthUser(req), Number(req.params.id));
    sendSuccess(res, "Wallet deleted successfully", { data: null });
  }),

  listCategories: catchAsync(async (req: Request, res: Response) => {
    const data = await ExpenseService.listCategories(getAuthUser(req), req.query);
    sendSuccess(res, "Categories fetched successfully", { data });
  }),

  createCategory: catchAsync(async (req: Request, res: Response) => {
    const data = await ExpenseService.createCategory(getAuthUser(req), req.body);
    sendSuccess(res, "Category created successfully", { data });
  }),

  updateCategory: catchAsync(async (req: Request, res: Response) => {
    const data = await ExpenseService.updateCategory(getAuthUser(req), Number(req.params.id), req.body);
    sendSuccess(res, "Category updated successfully", { data });
  }),

  deleteCategory: catchAsync(async (req: Request, res: Response) => {
    await ExpenseService.deleteCategory(getAuthUser(req), Number(req.params.id));
    sendSuccess(res, "Category deleted successfully", { data: null });
  }),

  listPaymentMethods: catchAsync(async (req: Request, res: Response) => {
    const data = await ExpenseService.listPaymentMethods(getAuthUser(req));
    sendSuccess(res, "Payment methods fetched successfully", { data });
  }),

  createPaymentMethod: catchAsync(async (req: Request, res: Response) => {
    const data = await ExpenseService.createPaymentMethod(getAuthUser(req), req.body);
    sendSuccess(res, "Payment method created successfully", { data });
  }),

  updatePaymentMethod: catchAsync(async (req: Request, res: Response) => {
    const data = await ExpenseService.updatePaymentMethod(getAuthUser(req), Number(req.params.id), req.body);
    sendSuccess(res, "Payment method updated successfully", { data });
  }),

  deletePaymentMethod: catchAsync(async (req: Request, res: Response) => {
    await ExpenseService.deletePaymentMethod(getAuthUser(req), Number(req.params.id));
    sendSuccess(res, "Payment method deleted successfully", { data: null });
  }),

  listTags: catchAsync(async (req: Request, res: Response) => {
    const data = await ExpenseService.listTags(getAuthUser(req));
    sendSuccess(res, "Tags fetched successfully", { data });
  }),

  createTag: catchAsync(async (req: Request, res: Response) => {
    const data = await ExpenseService.createTag(getAuthUser(req), req.body);
    sendSuccess(res, "Tag created successfully", { data });
  }),

  updateTag: catchAsync(async (req: Request, res: Response) => {
    const data = await ExpenseService.updateTag(getAuthUser(req), Number(req.params.id), req.body);
    sendSuccess(res, "Tag updated successfully", { data });
  }),

  deleteTag: catchAsync(async (req: Request, res: Response) => {
    await ExpenseService.deleteTag(getAuthUser(req), Number(req.params.id));
    sendSuccess(res, "Tag deleted successfully", { data: null });
  }),

  listTransactions: catchAsync(async (req: Request, res: Response) => {
    const result = await ExpenseService.listTransactions(getAuthUser(req), req.query);
    sendSuccess(res, "Transactions fetched successfully", result);
  }),

  createTransaction: catchAsync(async (req: Request, res: Response) => {
    const data = await ExpenseService.createTransaction(getAuthUser(req), req.body);
    sendSuccess(res, "Transaction created successfully", { data });
  }),

  updateTransaction: catchAsync(async (req: Request, res: Response) => {
    const data = await ExpenseService.updateTransaction(getAuthUser(req), Number(req.params.id), req.body);
    sendSuccess(res, "Transaction updated successfully", { data });
  }),

  deleteTransaction: catchAsync(async (req: Request, res: Response) => {
    await ExpenseService.deleteTransaction(getAuthUser(req), Number(req.params.id));
    sendSuccess(res, "Transaction deleted successfully", { data: null });
  }),

  listBudgets: catchAsync(async (req: Request, res: Response) => {
    const data = await ExpenseService.listBudgets(getAuthUser(req));
    sendSuccess(res, "Budgets fetched successfully", { data });
  }),

  createBudget: catchAsync(async (req: Request, res: Response) => {
    const data = await ExpenseService.createBudget(getAuthUser(req), req.body);
    sendSuccess(res, "Budget created successfully", { data });
  }),

  updateBudget: catchAsync(async (req: Request, res: Response) => {
    const data = await ExpenseService.updateBudget(getAuthUser(req), Number(req.params.id), req.body);
    sendSuccess(res, "Budget updated successfully", { data });
  }),

  deleteBudget: catchAsync(async (req: Request, res: Response) => {
    await ExpenseService.deleteBudget(getAuthUser(req), Number(req.params.id));
    sendSuccess(res, "Budget deleted successfully", { data: null });
  }),

  listRecurringTransactions: catchAsync(async (req: Request, res: Response) => {
    const data = await ExpenseService.listRecurringTransactions(getAuthUser(req));
    sendSuccess(res, "Recurring transactions fetched successfully", { data });
  }),

  createRecurringTransaction: catchAsync(async (req: Request, res: Response) => {
    const data = await ExpenseService.createRecurringTransaction(getAuthUser(req), req.body);
    sendSuccess(res, "Recurring transaction created successfully", { data });
  }),

  updateRecurringTransaction: catchAsync(async (req: Request, res: Response) => {
    const data = await ExpenseService.updateRecurringTransaction(
      getAuthUser(req),
      Number(req.params.id),
      req.body,
    );
    sendSuccess(res, "Recurring transaction updated successfully", { data });
  }),

  deleteRecurringTransaction: catchAsync(async (req: Request, res: Response) => {
    await ExpenseService.deleteRecurringTransaction(getAuthUser(req), Number(req.params.id));
    sendSuccess(res, "Recurring transaction deleted successfully", { data: null });
  }),

  runRecurringTransaction: catchAsync(async (req: Request, res: Response) => {
    const data = await ExpenseService.runRecurringTransaction(getAuthUser(req), Number(req.params.id));
    sendSuccess(res, "Recurring transaction processed successfully", { data });
  }),

  listBillReminders: catchAsync(async (req: Request, res: Response) => {
    const data = await ExpenseService.listBillReminders(getAuthUser(req));
    sendSuccess(res, "Bill reminders fetched successfully", { data });
  }),

  createBillReminder: catchAsync(async (req: Request, res: Response) => {
    const data = await ExpenseService.createBillReminder(getAuthUser(req), req.body);
    sendSuccess(res, "Bill reminder created successfully", { data });
  }),

  updateBillReminder: catchAsync(async (req: Request, res: Response) => {
    const data = await ExpenseService.updateBillReminder(getAuthUser(req), Number(req.params.id), req.body);
    sendSuccess(res, "Bill reminder updated successfully", { data });
  }),

  listSavingGoals: catchAsync(async (req: Request, res: Response) => {
    const data = await ExpenseService.listSavingGoals(getAuthUser(req));
    sendSuccess(res, "Saving goals fetched successfully", { data });
  }),

  createSavingGoal: catchAsync(async (req: Request, res: Response) => {
    const data = await ExpenseService.createSavingGoal(getAuthUser(req), req.body);
    sendSuccess(res, "Saving goal created successfully", { data });
  }),

  updateSavingGoal: catchAsync(async (req: Request, res: Response) => {
    const data = await ExpenseService.updateSavingGoal(getAuthUser(req), Number(req.params.id), req.body);
    sendSuccess(res, "Saving goal updated successfully", { data });
  }),

  deleteSavingGoal: catchAsync(async (req: Request, res: Response) => {
    await ExpenseService.deleteSavingGoal(getAuthUser(req), Number(req.params.id));
    sendSuccess(res, "Saving goal deleted successfully", { data: null });
  }),

  listGroups: catchAsync(async (req: Request, res: Response) => {
    const data = await ExpenseService.listGroups(getAuthUser(req));
    sendSuccess(res, "Groups fetched successfully", { data });
  }),

  createGroup: catchAsync(async (req: Request, res: Response) => {
    const data = await ExpenseService.createGroup(getAuthUser(req), req.body);
    sendSuccess(res, "Group created successfully", { data });
  }),

  updateGroup: catchAsync(async (req: Request, res: Response) => {
    const data = await ExpenseService.updateGroup(getAuthUser(req), Number(req.params.id), req.body);
    sendSuccess(res, "Group updated successfully", { data });
  }),

  addGroupMember: catchAsync(async (req: Request, res: Response) => {
    const data = await ExpenseService.addGroupMember(getAuthUser(req), Number(req.params.id), req.body);
    sendSuccess(res, "Group member added successfully", { data });
  }),

  updateGroupMember: catchAsync(async (req: Request, res: Response) => {
    const data = await ExpenseService.updateGroupMember(
      getAuthUser(req),
      Number(req.params.id),
      Number(req.params.memberId),
      req.body,
    );
    sendSuccess(res, "Group member updated successfully", { data });
  }),

  removeGroupMember: catchAsync(async (req: Request, res: Response) => {
    await ExpenseService.removeGroupMember(getAuthUser(req), Number(req.params.id), Number(req.params.memberId));
    sendSuccess(res, "Group member removed successfully", { data: null });
  }),

  createSharedBudget: catchAsync(async (req: Request, res: Response) => {
    const data = await ExpenseService.createSharedBudget(getAuthUser(req), Number(req.params.id), req.body);
    sendSuccess(res, "Shared budget created successfully", { data });
  }),

  updateSharedBudget: catchAsync(async (req: Request, res: Response) => {
    const data = await ExpenseService.updateSharedBudget(getAuthUser(req), Number(req.params.id), req.body);
    sendSuccess(res, "Shared budget updated successfully", { data });
  }),

  createSplitExpense: catchAsync(async (req: Request, res: Response) => {
    const data = await ExpenseService.createSplitExpense(getAuthUser(req), req.body);
    sendSuccess(res, "Split expense created successfully", { data });
  }),

  listSplitExpenses: catchAsync(async (req: Request, res: Response) => {
    const data = await ExpenseService.listSplitExpenses(getAuthUser(req));
    sendSuccess(res, "Split expenses fetched successfully", { data });
  }),

  getGroupReport: catchAsync(async (req: Request, res: Response) => {
    const data = await ExpenseService.getGroupReport(getAuthUser(req), Number(req.params.id));
    sendSuccess(res, "Group report fetched successfully", { data });
  }),

  listSubscriptions: catchAsync(async (req: Request, res: Response) => {
    const data = await ExpenseService.listSubscriptions(getAuthUser(req));
    sendSuccess(res, "Subscriptions fetched successfully", { data });
  }),

  getCurrentSubscription: catchAsync(async (req: Request, res: Response) => {
    const data = await ExpenseService.getCurrentSubscription(getAuthUser(req));
    sendSuccess(res, "Current subscription fetched successfully", { data });
  }),

  createSubscription: catchAsync(async (req: Request, res: Response) => {
    const data = await ExpenseService.createSubscription(getAuthUser(req), req.body);
    sendSuccess(res, "Subscription created successfully", { data });
  }),

  listNotifications: catchAsync(async (req: Request, res: Response) => {
    const data = await ExpenseService.listNotifications(getAuthUser(req));
    sendSuccess(res, "Notifications fetched successfully", { data });
  }),

  markNotificationRead: catchAsync(async (req: Request, res: Response) => {
    const data = await ExpenseService.markNotificationRead(getAuthUser(req), Number(req.params.id));
    sendSuccess(res, "Notification marked as read", { data });
  }),

  listSupportTickets: catchAsync(async (req: Request, res: Response) => {
    const data = await ExpenseService.listSupportTickets(getAuthUser(req));
    sendSuccess(res, "Support tickets fetched successfully", { data });
  }),

  createSupportTicket: catchAsync(async (req: Request, res: Response) => {
    const data = await ExpenseService.createSupportTicket(getAuthUser(req), req.body);
    sendSuccess(res, "Support ticket created successfully", { data });
  }),

  updateSupportTicket: catchAsync(async (req: Request, res: Response) => {
    const data = await ExpenseService.updateSupportTicket(Number(req.params.id), req.body);
    sendSuccess(res, "Support ticket updated successfully", { data });
  }),

  getSummaryReport: catchAsync(async (req: Request, res: Response) => {
    const data = await ExpenseService.getSummaryReport(getAuthUser(req), req.query);
    sendSuccess(res, "Summary report fetched successfully", { data });
  }),

  getCategoryReport: catchAsync(async (req: Request, res: Response) => {
    const data = await ExpenseService.getCategoryReport(getAuthUser(req), req.query);
    sendSuccess(res, "Category report fetched successfully", { data });
  }),

  getMonthlyReport: catchAsync(async (req: Request, res: Response) => {
    const data = await ExpenseService.getMonthlyReport(getAuthUser(req), req.query);
    sendSuccess(res, "Monthly report fetched successfully", { data });
  }),

  getYearlyReport: catchAsync(async (req: Request, res: Response) => {
    const data = await ExpenseService.getYearlyReport(getAuthUser(req), req.query);
    sendSuccess(res, "Yearly report fetched successfully", { data });
  }),

  getPaymentMethodReport: catchAsync(async (req: Request, res: Response) => {
    const data = await ExpenseService.getPaymentMethodReport(getAuthUser(req), req.query);
    sendSuccess(res, "Payment method report fetched successfully", { data });
  }),

  getTaxReport: catchAsync(async (req: Request, res: Response) => {
    const data = await ExpenseService.getTaxReport(getAuthUser(req), req.query);
    sendSuccess(res, "Tax report fetched successfully", { data });
  }),

  getHealthScoreReport: catchAsync(async (req: Request, res: Response) => {
    const data = await ExpenseService.getHealthScoreReport(getAuthUser(req), req.query);
    sendSuccess(res, "Financial health score fetched successfully", { data });
  }),

  getBudgetPlanner503020: catchAsync(async (req: Request, res: Response) => {
    const data = await ExpenseService.getBudgetPlanner503020(getAuthUser(req), req.query);
    sendSuccess(res, "50/30/20 budget planner fetched successfully", { data });
  }),

  exportReport: catchAsync(async (req: Request, res: Response) => {
    const data = await ExpenseService.exportReport(getAuthUser(req), req.query);
    sendSuccess(res, "Report export prepared successfully", { data });
  }),

  autoSuggestCategory: catchAsync(async (req: Request, res: Response) => {
    const data = await ExpenseService.autoSuggestCategory(getAuthUser(req), req.body);
    sendSuccess(res, "AI category suggestion generated successfully", { data });
  }),

  scanReceipt: catchAsync(async (req: Request, res: Response) => {
    const data = await ExpenseService.scanReceipt(getAuthUser(req), req.body);
    sendSuccess(res, "Receipt OCR processed successfully", { data });
  }),

  parseVoiceEntry: catchAsync(async (req: Request, res: Response) => {
    const data = await ExpenseService.parseVoiceEntry(getAuthUser(req), req.body);
    sendSuccess(res, "Voice expense entry parsed successfully", { data });
  }),

  getSpendingAnalysis: catchAsync(async (req: Request, res: Response) => {
    const data = await ExpenseService.getSpendingAnalysis(getAuthUser(req), req.query);
    sendSuccess(res, "Spending analysis fetched successfully", { data });
  }),

  getFutureExpensePrediction: catchAsync(async (req: Request, res: Response) => {
    const data = await ExpenseService.getFutureExpensePrediction(getAuthUser(req));
    sendSuccess(res, "Future expense prediction fetched successfully", { data });
  }),

  getUnusualTransactions: catchAsync(async (req: Request, res: Response) => {
    const data = await ExpenseService.getUnusualTransactions(getAuthUser(req), req.query);
    sendSuccess(res, "Unusual transactions fetched successfully", { data });
  }),

  generateInsights: catchAsync(async (req: Request, res: Response) => {
    const data = await ExpenseService.generateInsights(getAuthUser(req), req.query);
    sendSuccess(res, "AI insights generated successfully", { data });
  }),

  listInsights: catchAsync(async (req: Request, res: Response) => {
    const data = await ExpenseService.listInsights(getAuthUser(req));
    sendSuccess(res, "AI insights fetched successfully", { data });
  }),

  explainMonthlySpike: catchAsync(async (req: Request, res: Response) => {
    const data = await ExpenseService.explainMonthlySpike(getAuthUser(req), req.query);
    sendSuccess(res, "Monthly spending explanation fetched successfully", { data });
  }),

  chatAssistant: catchAsync(async (req: Request, res: Response) => {
    const data = await ExpenseService.chatAssistant(getAuthUser(req), req.body);
    sendSuccess(res, "AI assistant response generated successfully", { data });
  }),

  listDepartments: catchAsync(async (req: Request, res: Response) => {
    const data = await ExpenseService.listDepartments(getAuthUser(req));
    sendSuccess(res, "Departments fetched successfully", { data });
  }),

  createDepartment: catchAsync(async (req: Request, res: Response) => {
    const data = await ExpenseService.createDepartment(getAuthUser(req), req.body);
    sendSuccess(res, "Department created successfully", { data });
  }),

  updateDepartment: catchAsync(async (req: Request, res: Response) => {
    const data = await ExpenseService.updateDepartment(getAuthUser(req), Number(req.params.id), req.body);
    sendSuccess(res, "Department updated successfully", { data });
  }),

  listPolicies: catchAsync(async (req: Request, res: Response) => {
    const data = await ExpenseService.listPolicies(getAuthUser(req));
    sendSuccess(res, "Company policies fetched successfully", { data });
  }),

  createPolicy: catchAsync(async (req: Request, res: Response) => {
    const data = await ExpenseService.createPolicy(getAuthUser(req), req.body);
    sendSuccess(res, "Company policy created successfully", { data });
  }),

  updatePolicy: catchAsync(async (req: Request, res: Response) => {
    const data = await ExpenseService.updatePolicy(getAuthUser(req), Number(req.params.id), req.body);
    sendSuccess(res, "Company policy updated successfully", { data });
  }),

  listExpenseClaims: catchAsync(async (req: Request, res: Response) => {
    const data = await ExpenseService.listExpenseClaims(getAuthUser(req));
    sendSuccess(res, "Expense claims fetched successfully", { data });
  }),

  createExpenseClaim: catchAsync(async (req: Request, res: Response) => {
    const data = await ExpenseService.createExpenseClaim(getAuthUser(req), req.body);
    sendSuccess(res, "Expense claim created successfully", { data });
  }),

  updateExpenseClaim: catchAsync(async (req: Request, res: Response) => {
    const data = await ExpenseService.updateExpenseClaim(getAuthUser(req), Number(req.params.id), req.body);
    sendSuccess(res, "Expense claim updated successfully", { data });
  }),

  reviewExpenseClaim: catchAsync(async (req: Request, res: Response) => {
    const data = await ExpenseService.reviewExpenseClaim(getAuthUser(req), Number(req.params.id), req.body);
    sendSuccess(res, "Expense claim reviewed successfully", { data });
  }),

  reimburseExpenseClaim: catchAsync(async (req: Request, res: Response) => {
    const data = await ExpenseService.reimburseExpenseClaim(getAuthUser(req), Number(req.params.id), req.body);
    sendSuccess(res, "Expense claim reimbursement processed successfully", { data });
  }),

  listReimbursements: catchAsync(async (req: Request, res: Response) => {
    const data = await ExpenseService.listReimbursements(getAuthUser(req));
    sendSuccess(res, "Reimbursements fetched successfully", { data });
  }),

  listIntegrations: catchAsync(async (req: Request, res: Response) => {
    const data = await ExpenseService.listIntegrations(getAuthUser(req));
    sendSuccess(res, "Accounting integrations fetched successfully", { data });
  }),

  createIntegration: catchAsync(async (req: Request, res: Response) => {
    const data = await ExpenseService.createIntegration(getAuthUser(req), req.body);
    sendSuccess(res, "Accounting integration created successfully", { data });
  }),

  updateIntegration: catchAsync(async (req: Request, res: Response) => {
    const data = await ExpenseService.updateIntegration(getAuthUser(req), Number(req.params.id), req.body);
    sendSuccess(res, "Accounting integration updated successfully", { data });
  }),

  getAdminDashboard: catchAsync(async (_req: Request, res: Response) => {
    const data = await ExpenseService.getAdminDashboard();
    sendSuccess(res, "Admin dashboard fetched successfully", { data });
  }),

  getAdminUsers: catchAsync(async (req: Request, res: Response) => {
    const result = await ExpenseService.getAdminUsers(req.query);
    sendSuccess(res, "Admin user list fetched successfully", result);
  }),

  getAdminAnalytics: catchAsync(async (_req: Request, res: Response) => {
    const data = await ExpenseService.getAdminAnalytics();
    sendSuccess(res, "Usage analytics fetched successfully", { data });
  }),

  getAdminPayments: catchAsync(async (_req: Request, res: Response) => {
    const data = await ExpenseService.getAdminPayments();
    sendSuccess(res, "Subscription payments fetched successfully", { data });
  }),
};

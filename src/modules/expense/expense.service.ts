import { prisma } from "../../prisma/prisma.client.js";
import serializeData from "../../utils/serializeData.js";

type TQuery = Record<string, unknown>;
type TAuthUser = {
  id: number | string;
  role?: string;
};

const POSITIVE_TRANSACTION_TYPES = ["income", "reimbursement"];
const NEGATIVE_TRANSACTION_TYPES = ["expense", "transfer"];
const ADMIN_ROLES = ["admin", "business_admin"];
const MANAGER_ROLES = ["admin", "business_admin", "manager"];

const DEFAULT_CATEGORIES = [
  { name: "Salary", type: "income", icon: "wallet", color: "#1d8348" },
  { name: "Freelance", type: "income", icon: "briefcase", color: "#117864" },
  { name: "Food", type: "expense", icon: "utensils", color: "#d35400" },
  { name: "Groceries", type: "expense", icon: "shopping-cart", color: "#ca6f1e" },
  { name: "Transport", type: "expense", icon: "bus", color: "#2471a3" },
  { name: "Rent", type: "expense", icon: "home", color: "#8e44ad" },
  { name: "Utilities", type: "expense", icon: "bolt", color: "#f1c40f" },
  { name: "Shopping", type: "expense", icon: "bag", color: "#c0392b" },
  { name: "Health", type: "expense", icon: "heart", color: "#cb4335" },
  { name: "Entertainment", type: "expense", icon: "film", color: "#7d3c98" },
  { name: "Savings", type: "expense", icon: "piggy-bank", color: "#16a085" },
];

const DEFAULT_TAGS = [
  { name: "essential", color: "#1f618d" },
  { name: "personal", color: "#7d3c98" },
  { name: "family", color: "#148f77" },
  { name: "business", color: "#ca6f1e" },
];

const httpError = (message: string, statusCode = 400, code = "BAD_REQUEST") => {
  const error = new Error(message) as Error & {
    statusCode?: number;
    code?: string;
  };

  error.statusCode = statusCode;
  error.code = code;

  return error;
};

const toBigIntId = (value: number | string | bigint) => BigInt(value);
const toOptionalBigIntId = (value?: number | string | bigint | null) =>
  value === undefined || value === null ? undefined : BigInt(value);
const toOptionalDate = (value?: string | Date | null) =>
  value ? new Date(value) : undefined;
const toDate = (value: string | Date) => new Date(value);
const toNumber = (value: unknown, fallback = 0) => {
  if (value === undefined || value === null || value === "") {
    return fallback;
  }

  if (
    typeof value === "object" &&
    value !== null &&
    "toString" in value &&
    typeof (value as { toString: () => string }).toString === "function"
  ) {
    const parsed = Number((value as { toString: () => string }).toString());
    return Number.isFinite(parsed) ? parsed : fallback;
  }

  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
};
const asJsonValue = (value: unknown) => value as any;

const assertDateRange = (
  startDate?: string | Date | null,
  endDate?: string | Date | null,
  message = "End date must be on or after the start date",
) => {
  if (!startDate || !endDate) {
    return;
  }

  const start = new Date(startDate);
  const end = new Date(endDate);

  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
    return;
  }

  if (start.getTime() > end.getTime()) {
    throw httpError(message, 400, "VALIDATION_ERROR");
  }
};

const isAdminRole = (role?: string) => ADMIN_ROLES.includes(role || "");
const isManagerRole = (role?: string) => MANAGER_ROLES.includes(role || "");

const getUserId = (user: TAuthUser) => Number(user.id);
const hasOwn = (value: Record<string, unknown>, key: string) =>
  Object.prototype.hasOwnProperty.call(value, key);
const getPayloadValue = (payload: Record<string, unknown>, ...keys: string[]) => {
  for (const key of keys) {
    if (hasOwn(payload, key)) {
      return payload[key];
    }
  }

  return undefined;
};

const normaliseWalletBalanceFields = <T extends Record<string, unknown>>(wallet: T) => ({
  ...wallet,
  initial_balance: toNumber(wallet.initial_balance),
  current_balance: toNumber(wallet.current_balance),
}) as T;

const normaliseCurrencyRecord = <T extends Record<string, unknown>>(currency: T) => ({
  ...currency,
  decimalPlaces: currency.decimal_places,
  isActive: currency.is_active,
  createdAt: currency.created_at,
  updatedAt: currency.updated_at,
}) as T & {
  decimalPlaces: unknown;
  isActive: unknown;
  createdAt: unknown;
  updatedAt: unknown;
};

const normaliseCategoryRecord = <T extends Record<string, unknown>>(category: T) => ({
  ...category,
  userId: category.user_id,
  parentId: category.parent_id,
  isTaxDeductible: category.is_tax_deductible,
  createdAt: category.created_at,
  updatedAt: category.updated_at,
}) as T & {
  userId: unknown;
  parentId: unknown;
  isTaxDeductible: unknown;
  createdAt: unknown;
  updatedAt: unknown;
};

const normalisePaymentMethodRecord = <T extends Record<string, unknown>>(paymentMethod: T) => ({
  ...paymentMethod,
  userId: paymentMethod.user_id,
  createdAt: paymentMethod.created_at,
  updatedAt: paymentMethod.updated_at,
}) as T & {
  userId: unknown;
  createdAt: unknown;
  updatedAt: unknown;
};

const normaliseTagRecord = <T extends Record<string, unknown>>(tag: T) => ({
  ...tag,
  userId: tag.user_id,
  createdAt: tag.created_at,
  updatedAt: tag.updated_at,
}) as T & {
  userId: unknown;
  createdAt: unknown;
  updatedAt: unknown;
};

const normaliseAttachmentRecord = <T extends Record<string, unknown>>(attachment: T) => ({
  ...attachment,
  transactionId: attachment.transaction_id,
  fileUrl: attachment.file_url,
  fileName: attachment.file_name,
  fileType: attachment.file_type,
  fileSize: attachment.file_size,
  uploadedAt: attachment.uploaded_at,
}) as T & {
  transactionId: unknown;
  fileUrl: unknown;
  fileName: unknown;
  fileType: unknown;
  fileSize: unknown;
  uploadedAt: unknown;
};

const normaliseTransactionTagRecord = <T extends Record<string, unknown>>(transactionTag: T) => ({
  ...transactionTag,
  transactionId: transactionTag.transaction_id,
  tagId: transactionTag.tag_id,
  tag:
    transactionTag.tag && typeof transactionTag.tag === "object"
      ? normaliseTagRecord(transactionTag.tag as Record<string, unknown>)
      : transactionTag.tag,
}) as T & {
  transactionId: unknown;
  tagId: unknown;
  tag: unknown;
};

const normaliseWalletRelation = <T extends Record<string, unknown>>(wallet: T) => {
  const normalisedWallet = normaliseWalletBalanceFields(wallet);

  return {
    ...normalisedWallet,
    userId: normalisedWallet.user_id,
    initialBalance: normalisedWallet.initial_balance,
    currentBalance: normalisedWallet.current_balance,
    currencyId: normalisedWallet.currency_id,
    createdAt: normalisedWallet.created_at,
    updatedAt: normalisedWallet.updated_at,
    currency:
      normalisedWallet.currency && typeof normalisedWallet.currency === "object"
        ? normaliseCurrencyRecord(normalisedWallet.currency as Record<string, unknown>)
        : normalisedWallet.currency,
  } as T & {
    userId: unknown;
    initialBalance: unknown;
    currentBalance: unknown;
    currencyId: unknown;
    createdAt: unknown;
    updatedAt: unknown;
    currency: unknown;
  };
};

const normaliseTransactionRecord = <T extends Record<string, unknown>>(transaction: T) => {
  const attachments = Array.isArray(transaction.attachments)
    ? transaction.attachments.map((attachment) =>
        normaliseAttachmentRecord(attachment as Record<string, unknown>),
      )
    : transaction.attachments;
  const tags = Array.isArray(transaction.tags)
    ? transaction.tags.map((tag) => normaliseTransactionTagRecord(tag as Record<string, unknown>))
    : transaction.tags;
  const paymentMethod =
    transaction.payment_method && typeof transaction.payment_method === "object"
      ? normalisePaymentMethodRecord(transaction.payment_method as Record<string, unknown>)
      : transaction.payment_method;

  return {
    ...transaction,
    userId: transaction.user_id,
    walletId: transaction.wallet_id,
    categoryId: transaction.category_id,
    paymentMethodId: transaction.payment_method_id,
    currencyId: transaction.currency_id,
    transactionType: transaction.transaction_type,
    convertedAmount: transaction.converted_amount,
    exchangeRate: transaction.exchange_rate,
    transactionDate: transaction.transaction_date,
    dueDate: transaction.due_date,
    merchantName: transaction.merchant_name,
    isRecurring: transaction.is_recurring,
    isTaxRelated: transaction.is_tax_related,
    receiptScanStatus: transaction.receipt_scan_status,
    createdAt: transaction.created_at,
    updatedAt: transaction.updated_at,
    wallet:
      transaction.wallet && typeof transaction.wallet === "object"
        ? normaliseWalletRelation(transaction.wallet as Record<string, unknown>)
        : transaction.wallet,
    category:
      transaction.category && typeof transaction.category === "object"
        ? normaliseCategoryRecord(transaction.category as Record<string, unknown>)
        : transaction.category,
    payment_method: paymentMethod,
    paymentMethod,
    currency:
      transaction.currency && typeof transaction.currency === "object"
        ? normaliseCurrencyRecord(transaction.currency as Record<string, unknown>)
        : transaction.currency,
    attachments,
    tags,
    tagIds: Array.isArray(tags)
      ? tags
          .map((tag) => (tag as Record<string, unknown>).tagId ?? (tag as Record<string, unknown>).tag_id)
          .filter((tagId) => tagId !== undefined)
      : [],
  } as T & {
    userId: unknown;
    walletId: unknown;
    categoryId: unknown;
    paymentMethodId: unknown;
    currencyId: unknown;
    transactionType: unknown;
    convertedAmount: unknown;
    exchangeRate: unknown;
    transactionDate: unknown;
    dueDate: unknown;
    merchantName: unknown;
    isRecurring: unknown;
    isTaxRelated: unknown;
    receiptScanStatus: unknown;
    createdAt: unknown;
    updatedAt: unknown;
    wallet: unknown;
    category: unknown;
    payment_method: unknown;
    paymentMethod: unknown;
    currency: unknown;
    attachments: unknown;
    tags: unknown;
    tagIds: unknown[];
  };
};

const readWalletPayload = (payload: Record<string, unknown>) => {
  const hasName = hasOwn(payload, "name");
  const hasType = hasOwn(payload, "type");
  const hasStatus = hasOwn(payload, "status");
  const hasCurrencyId = hasOwn(payload, "currencyId") || hasOwn(payload, "currency_id");
  const hasInitialBalance = hasOwn(payload, "initialBalance") || hasOwn(payload, "initial_balance");
  const hasCurrentBalance = hasOwn(payload, "currentBalance") || hasOwn(payload, "current_balance");

  return {
    hasName,
    hasType,
    hasStatus,
    hasCurrencyId,
    hasInitialBalance,
    hasCurrentBalance,
    name: getPayloadValue(payload, "name"),
    type: getPayloadValue(payload, "type"),
    status: getPayloadValue(payload, "status"),
    currencyId: getPayloadValue(payload, "currencyId", "currency_id"),
    initialBalance: getPayloadValue(payload, "initialBalance", "initial_balance"),
    currentBalance: getPayloadValue(payload, "currentBalance", "current_balance"),
  };
};

const getPagination = (query: TQuery, defaultLimit = 10) => {
  const page = Math.max(Number(query.page) || 1, 1);
  const limit = Math.max(Number(query.limit) || defaultLimit, 1);

  return {
    page,
    limit,
    skip: (page - 1) * limit,
  };
};

const buildMeta = (page: number, limit: number, total: number) => ({
  page,
  limit,
  total,
  totalPage: Math.max(Math.ceil(total / limit), 1),
});

const startOfDay = (date = new Date()) => {
  const value = new Date(date);
  value.setHours(0, 0, 0, 0);
  return value;
};

const endOfDay = (date = new Date()) => {
  const value = new Date(date);
  value.setHours(23, 59, 59, 999);
  return value;
};

const getMonthRange = (year?: number, month?: number) => {
  const now = new Date();
  const safeYear = year || now.getFullYear();
  const safeMonth = month || now.getMonth() + 1;
  const start = new Date(safeYear, safeMonth - 1, 1, 0, 0, 0, 0);
  const end = new Date(safeYear, safeMonth, 0, 23, 59, 59, 999);

  return { start, end, year: safeYear, month: safeMonth };
};

const getYearRange = (year?: number) => {
  const safeYear = year || new Date().getFullYear();
  return {
    start: new Date(safeYear, 0, 1, 0, 0, 0, 0),
    end: new Date(safeYear, 11, 31, 23, 59, 59, 999),
    year: safeYear,
  };
};

const addRecurringInterval = (date: Date, frequency: string, intervalCount: number) => {
  const value = new Date(date);

  if (frequency === "daily") {
    value.setDate(value.getDate() + intervalCount);
  } else if (frequency === "weekly") {
    value.setDate(value.getDate() + 7 * intervalCount);
  } else if (frequency === "monthly") {
    value.setMonth(value.getMonth() + intervalCount);
  } else if (frequency === "yearly") {
    value.setFullYear(value.getFullYear() + intervalCount);
  }

  return value;
};

const getQueryDateRange = (query: TQuery) => {
  if (query.startDate || query.endDate) {
    return {
      start: query.startDate ? startOfDay(new Date(String(query.startDate))) : new Date("2000-01-01"),
      end: query.endDate ? endOfDay(new Date(String(query.endDate))) : endOfDay(new Date()),
    };
  }

  const month = query.month ? Number(query.month) : undefined;
  const year = query.year ? Number(query.year) : undefined;
  return getMonthRange(year, month);
};

const classifyBudgetBucket = (categoryName?: string | null) => {
  const value = (categoryName || "").toLowerCase();

  if (["rent", "utilities", "transport", "health", "groceries", "insurance"].some((item) => value.includes(item))) {
    return "needs";
  }

  if (["savings", "investment", "emergency"].some((item) => value.includes(item))) {
    return "savings";
  }

  return "wants";
};

const renderDelimitedContent = (rows: Record<string, unknown>[], delimiter: string) => {
  if (!rows.length) {
    return "";
  }

  const headers = Object.keys(rows[0]);
  const body = rows.map((row) =>
    headers
      .map((header) => {
        const rawValue = row[header];
        const value = rawValue instanceof Date ? rawValue.toISOString() : String(rawValue ?? "");
        return `"${value.replace(/"/g, '""')}"`;
      })
      .join(delimiter),
  );

  return [headers.join(delimiter), ...body].join("\n");
};

const createUsageEvent = async (
  userId: bigint | undefined,
  eventType: string,
  entityType?: string,
  entityId?: bigint,
  metadata?: Record<string, unknown>,
) => {
  await prisma.usage_events.create({
    data: {
      user_id: userId,
      event_type: eventType,
      entity_type: entityType,
      entity_id: entityId,
      metadata: asJsonValue(metadata),
    },
  });
};

const createNotification = async (
  userId: bigint,
  title: string,
  message: string,
  type: string,
  referenceType?: string,
  referenceId?: bigint,
) => {
  await prisma.expense_notifications.create({
    data: {
      user_id: userId,
      title,
      message,
      type,
      reference_type: referenceType,
      reference_id: referenceId,
    },
  });
};

const getScopedWallet = async (userId: number, walletId: number) => {
  const wallet = await prisma.wallets.findFirst({
    where: {
      id: toBigIntId(walletId),
      user_id: toBigIntId(userId),
    },
  });

  if (!wallet) {
    throw httpError("Wallet not found", 404, "NOT_FOUND");
  }

  return wallet;
};

const getScopedCategory = async (userId: number, categoryId: number) => {
  const category = await prisma.categories.findFirst({
    where: {
      id: toBigIntId(categoryId),
      OR: [{ user_id: null }, { user_id: toBigIntId(userId) }],
    },
  });

  if (!category) {
    throw httpError("Category not found", 404, "NOT_FOUND");
  }

  return category;
};

const getScopedPaymentMethod = async (userId: number, paymentMethodId: number) => {
  const paymentMethod = await prisma.payment_methods.findFirst({
    where: {
      id: toBigIntId(paymentMethodId),
      OR: [{ user_id: null }, { user_id: toBigIntId(userId) }],
    },
  });

  if (!paymentMethod) {
    throw httpError("Payment method not found", 404, "NOT_FOUND");
  }

  return paymentMethod;
};

const getScopedTransaction = async (userId: number, transactionId: number) => {
  const transaction = await prisma.expense_transactions.findFirst({
    where: {
      id: toBigIntId(transactionId),
      user_id: toBigIntId(userId),
    },
    include: {
      attachments: true,
      tags: {
        include: {
          tag: true,
        },
      },
      wallet: {
        include: {
          currency: true,
        },
      },
      category: true,
      payment_method: true,
      currency: true,
    },
  });

  if (!transaction) {
    throw httpError("Transaction not found", 404, "NOT_FOUND");
  }

  return transaction;
};

const refreshWalletBalance = async (walletId: bigint) => {
  const wallet = await prisma.wallets.findUnique({
    where: { id: walletId },
  });

  if (!wallet) {
    return null;
  }

  const transactions = await prisma.expense_transactions.findMany({
    where: { wallet_id: walletId },
    select: {
      amount: true,
      converted_amount: true,
      transaction_type: true,
    },
  });

  const netAmount = transactions.reduce((sum, item) => {
    const value = toNumber(item.converted_amount, toNumber(item.amount));

    if (POSITIVE_TRANSACTION_TYPES.includes(item.transaction_type)) {
      return sum + value;
    }

    if (NEGATIVE_TRANSACTION_TYPES.includes(item.transaction_type)) {
      return sum - value;
    }

    return sum;
  }, toNumber(wallet.initial_balance));

  return prisma.wallets.update({
    where: { id: walletId },
    data: { current_balance: netAmount },
  });
};

const refreshBudgetSpent = async (budgetId: bigint) => {
  const budget = await prisma.budgets.findUnique({
    where: { id: budgetId },
  });

  if (!budget) {
    return null;
  }

  const aggregate = await prisma.expense_transactions.aggregate({
    where: {
      user_id: budget.user_id,
      transaction_type: "expense",
      transaction_date: {
        gte: budget.start_date,
        lte: budget.end_date,
      },
      ...(budget.category_id ? { category_id: budget.category_id } : {}),
    },
    _sum: {
      amount: true,
    },
  });

  const spentAmount = Number(aggregate._sum.amount || 0);

  const updatedBudget = await prisma.budgets.update({
    where: { id: budgetId },
    data: {
      spent_amount: spentAmount,
    },
  });

  const alertThreshold = Number(updatedBudget.amount) * (updatedBudget.alert_percentage / 100);
  if (spentAmount >= alertThreshold) {
    await createNotification(
      updatedBudget.user_id,
      "Budget warning",
      `${updatedBudget.title || "Budget"} has reached ${spentAmount.toFixed(2)} of ${Number(updatedBudget.amount).toFixed(2)}.`,
      "budget_warning",
      "budget",
      updatedBudget.id,
    );
  }

  return updatedBudget;
};

const refreshAllUserBudgets = async (userId: bigint) => {
  const budgets = await prisma.budgets.findMany({
    where: {
      user_id: userId,
      status: "active",
    },
    select: { id: true },
  });

  await Promise.all(budgets.map((budget) => refreshBudgetSpent(budget.id)));
};

const ensurePlanLimit = async (userId: number, entity: "wallets" | "familyMembers" | "businessMembers") => {
  const subscription = await prisma.user_subscriptions.findFirst({
    where: {
      user_id: toBigIntId(userId),
      status: "active",
    },
    orderBy: {
      created_at: "desc",
    },
    include: {
      plan: true,
    },
  });

  if (!subscription) {
    return;
  }

  if (entity === "wallets") {
    const count = await prisma.wallets.count({
      where: {
        user_id: toBigIntId(userId),
      },
    });

    if (count >= subscription.plan.max_wallets) {
      throw httpError(`Your ${subscription.plan.name} plan allows up to ${subscription.plan.max_wallets} wallets.`, 403, "PLAN_LIMIT_EXCEEDED");
    }
  }
};

const suggestCategory = async (userId: number, description: string, merchantName?: string) => {
  const normalized = `${description} ${merchantName || ""}`.toLowerCase();
  const categories = await prisma.categories.findMany({
    where: {
      OR: [{ user_id: null }, { user_id: toBigIntId(userId) }],
      type: "expense",
    },
  });

  const keywordMap: Record<string, string[]> = {
    Food: ["food", "restaurant", "lunch", "dinner", "breakfast", "coffee"],
    Groceries: ["grocery", "super shop", "market", "bazar"],
    Transport: ["bus", "uber", "pathao", "fuel", "transport", "rickshaw"],
    Rent: ["rent", "house", "apartment"],
    Utilities: ["electricity", "gas", "water", "internet", "bill", "subscription"],
    Shopping: ["shopping", "mall", "dress", "shoes", "amazon"],
    Health: ["doctor", "medicine", "hospital", "pharmacy"],
    Entertainment: ["movie", "netflix", "spotify", "game"],
  };

  const directMatch = categories.find((category) =>
    keywordMap[category.name]?.some((keyword) => normalized.includes(keyword)),
  );

  if (directMatch) {
    return directMatch;
  }

  if (merchantName) {
    const priorTransaction = await prisma.expense_transactions.findFirst({
      where: {
        user_id: toBigIntId(userId),
        merchant_name: {
          equals: merchantName,
        },
        category_id: {
          not: null,
        },
      },
      orderBy: {
        created_at: "desc",
      },
      include: {
        category: true,
      },
    });

    if (priorTransaction?.category) {
      return priorTransaction.category;
    }
  }

  return categories.find((category) => category.name === "Shopping") || categories[0] || null;
};

const fetchDetailedTransaction = async (transactionId: bigint) => {
  const transaction = await prisma.expense_transactions.findUnique({
    where: { id: transactionId },
    include: {
      attachments: true,
      tags: {
        include: {
          tag: true,
        },
      },
      wallet: {
        include: {
          currency: true,
        },
      },
      category: true,
      payment_method: true,
      currency: true,
    },
  });

  const serialisedTransaction = serializeData(transaction);
  return serialisedTransaction ? normaliseTransactionRecord(serialisedTransaction) : null;
};

const getTransactionsForRange = async (userId: number, start: Date, end: Date) => {
  return prisma.expense_transactions.findMany({
    where: {
      user_id: toBigIntId(userId),
      transaction_date: {
        gte: start,
        lte: end,
      },
    },
    include: {
      category: true,
      payment_method: true,
      currency: true,
      wallet: {
        include: {
          currency: true,
        },
      },
      tags: {
        include: {
          tag: true,
        },
      },
      attachments: true,
    },
    orderBy: {
      transaction_date: "desc",
    },
  });
};

const buildOverviewMetrics = (
  transactions: Array<{ amount: number | bigint | { toString: () => string }; transaction_type: string }>,
) => {
  return transactions.reduce(
    (accumulator, item) => {
      const amount = Number(item.amount);

      if (POSITIVE_TRANSACTION_TYPES.includes(item.transaction_type)) {
        accumulator.totalIncome += amount;
      }

      if (NEGATIVE_TRANSACTION_TYPES.includes(item.transaction_type)) {
        accumulator.totalExpense += amount;
      }

      return accumulator;
    },
    { totalIncome: 0, totalExpense: 0 },
  );
};

const getHealthScore = async (userId: number, month?: number, year?: number) => {
  const { start, end } = getMonthRange(year, month);
  const transactions = await getTransactionsForRange(userId, start, end);
  const budgets = await prisma.budgets.findMany({
    where: {
      user_id: toBigIntId(userId),
      status: "active",
    },
  });

  const { totalIncome, totalExpense } = buildOverviewMetrics(transactions);
  const savingsRate = totalIncome > 0 ? ((totalIncome - totalExpense) / totalIncome) * 100 : 0;
  const budgetUtilization =
    budgets.length > 0
      ? budgets.reduce((sum, budget) => sum + Math.min(Number(budget.spent_amount) / Number(budget.amount), 1), 0) /
        budgets.length
      : 0.5;
  const score = Math.max(0, Math.min(100, Math.round(savingsRate * 0.6 + (1 - budgetUtilization) * 40)));

  return {
    score,
    savingsRate: Number(savingsRate.toFixed(2)),
    budgetUtilization: Number((budgetUtilization * 100).toFixed(2)),
    summary:
      score >= 75
        ? "Healthy financial position with strong savings and budget discipline."
        : score >= 50
          ? "Stable financial position with room to improve spending efficiency."
          : "Financial health needs attention, especially around savings and spending control.",
  };
};

const generateMonthlyComparison = async (userId: number, month?: number, year?: number) => {
  const current = getMonthRange(year, month);
  const previous = getMonthRange(
    current.month === 1 ? current.year - 1 : current.year,
    current.month === 1 ? 12 : current.month - 1,
  );

  const [currentTransactions, previousTransactions] = await Promise.all([
    getTransactionsForRange(userId, current.start, current.end),
    getTransactionsForRange(userId, previous.start, previous.end),
  ]);

  const currentMetrics = buildOverviewMetrics(currentTransactions);
  const previousMetrics = buildOverviewMetrics(previousTransactions);

  const currentByCategory = currentTransactions
    .filter((item) => item.transaction_type === "expense")
    .reduce<Record<string, number>>((accumulator, item) => {
      const key = item.category?.name || "Uncategorized";
      accumulator[key] = (accumulator[key] || 0) + Number(item.amount);
      return accumulator;
    }, {});

  const previousByCategory = previousTransactions
    .filter((item) => item.transaction_type === "expense")
    .reduce<Record<string, number>>((accumulator, item) => {
      const key = item.category?.name || "Uncategorized";
      accumulator[key] = (accumulator[key] || 0) + Number(item.amount);
      return accumulator;
    }, {});

  const deltas = Object.keys({ ...currentByCategory, ...previousByCategory })
    .map((key) => ({
      category: key,
      current: Number((currentByCategory[key] || 0).toFixed(2)),
      previous: Number((previousByCategory[key] || 0).toFixed(2)),
      difference: Number(((currentByCategory[key] || 0) - (previousByCategory[key] || 0)).toFixed(2)),
    }))
    .sort((a, b) => b.difference - a.difference);

  return {
    current: {
      month: current.month,
      year: current.year,
      ...currentMetrics,
      balance: Number((currentMetrics.totalIncome - currentMetrics.totalExpense).toFixed(2)),
    },
    previous: {
      month: previous.month,
      year: previous.year,
      ...previousMetrics,
      balance: Number((previousMetrics.totalIncome - previousMetrics.totalExpense).toFixed(2)),
    },
    topCategoryIncreases: deltas.slice(0, 5),
  };
};

export const ExpenseService = {
  bootstrapWorkspace: async (user: TAuthUser, payload: Record<string, unknown>) => {
    const userId = getUserId(user);

    const [planCount, categoryCount, tagCount] = await Promise.all([
      prisma.plans.count(),
      prisma.categories.count({
        where: { user_id: toBigIntId(userId) },
      }),
      prisma.tags.count({
        where: { user_id: toBigIntId(userId) },
      }),
    ]);

    if (!planCount) {
      await prisma.plans.createMany({
        data: [
          {
            code: "FREE",
            name: "Free",
            description: "Basic expense tracking plan",
            price: 0,
            billing_cycle: "monthly",
            max_wallets: 2,
            max_family_members: 0,
            max_business_members: 0,
          },
          {
            code: "PRO",
            name: "Pro",
            description: "AI insights, OCR and advanced reports",
            price: 9.99,
            billing_cycle: "monthly",
            max_wallets: 10,
            max_family_members: 2,
            max_business_members: 2,
            ai_enabled: true,
            ocr_enabled: true,
            receipt_upload_enabled: true,
            advanced_reports_enabled: true,
          },
          {
            code: "FAMILY",
            name: "Family",
            description: "Shared budgets for household use",
            price: 14.99,
            billing_cycle: "monthly",
            max_wallets: 15,
            max_family_members: 8,
            max_business_members: 0,
            ai_enabled: true,
            ocr_enabled: true,
            receipt_upload_enabled: true,
            advanced_reports_enabled: true,
          },
          {
            code: "BUSINESS",
            name: "Business",
            description: "Approvals, reimbursements and policies",
            price: 29.99,
            billing_cycle: "monthly",
            max_wallets: 25,
            max_family_members: 0,
            max_business_members: 50,
            ai_enabled: true,
            ocr_enabled: true,
            receipt_upload_enabled: true,
            advanced_reports_enabled: true,
          },
        ],
      });
    }

    if (!categoryCount) {
      await prisma.categories.createMany({
        data: DEFAULT_CATEGORIES.map((category) => ({
          user_id: toBigIntId(userId),
          name: category.name,
          slug: category.name.toLowerCase().replace(/\s+/g, "-"),
          type: category.type as "income" | "expense",
          icon: category.icon,
          color: category.color,
        })),
        skipDuplicates: true,
      });
    }

    if (!tagCount) {
      await prisma.tags.createMany({
        data: DEFAULT_TAGS.map((tag) => ({
          user_id: toBigIntId(userId),
          name: tag.name,
          color: tag.color,
        })),
        skipDuplicates: true,
      });
    }

    const freePlan = await prisma.plans.findFirst({
      where: { code: "FREE" },
    });

    const currentSubscription = await prisma.user_subscriptions.findFirst({
      where: {
        user_id: toBigIntId(userId),
        status: "active",
      },
      orderBy: {
        created_at: "desc",
      },
      include: {
        plan: true,
      },
    });

    let createdWallet = null;

    if (!currentSubscription && freePlan) {
      await prisma.user_subscriptions.create({
        data: {
          user_id: toBigIntId(userId),
          plan_id: freePlan.id,
          start_date: new Date(),
          status: "active",
          payment_status: "paid",
          amount_paid: 0,
        },
      });
    }

    if (payload.walletName) {
      const existingWalletCount = await prisma.wallets.count({
        where: { user_id: toBigIntId(userId) },
      });

      if (!existingWalletCount) {
        const currency =
          (payload.currencyCode
            ? await prisma.currencies.findFirst({
                where: {
                  code: String(payload.currencyCode).toUpperCase(),
                },
              })
            : null) ||
          (await prisma.currencies.findFirst({
            where: { code: "BDT" },
          })) ||
          (await prisma.currencies.findFirst({
            orderBy: { id: "asc" },
          }));

        if (currency) {
          createdWallet = await prisma.wallets.create({
            data: {
              user_id: toBigIntId(userId),
              name: String(payload.walletName),
              type: "cash",
              initial_balance: 0,
              current_balance: 0,
              currency_id: currency.id,
            },
          });
        }
      }
    }

    await createUsageEvent(toBigIntId(userId), "workspace_bootstrap");

    return serializeData({
      subscription:
        (await prisma.user_subscriptions.findFirst({
          where: {
            user_id: toBigIntId(userId),
            status: "active",
          },
          include: {
            plan: true,
          },
          orderBy: {
            created_at: "desc",
          },
        })) || null,
      createdWallet,
      referenceCounts: {
        categories: await prisma.categories.count({
          where: { user_id: toBigIntId(userId) },
        }),
        tags: await prisma.tags.count({
          where: { user_id: toBigIntId(userId) },
        }),
      },
    });
  },

  getCurrencies: async () => {
    return serializeData(
      await prisma.currencies.findMany({
        where: {
          is_active: true,
        },
        orderBy: {
          code: "asc",
        },
      }),
    );
  },

  listPlans: async () => {
    return serializeData(
      await prisma.plans.findMany({
        orderBy: [{ price: "asc" }, { name: "asc" }],
      }),
    );
  },

  createPlan: async (payload: Record<string, unknown>) => {
    const plan = await prisma.plans.create({
      data: {
        code: String(payload.code).toUpperCase(),
        name: String(payload.name),
        description: payload.description ? String(payload.description) : undefined,
        price: toNumber(payload.price),
        billing_cycle: String(payload.billingCycle) as "monthly" | "yearly",
        max_wallets: Number(payload.maxWallets || 1),
        max_family_members: Number(payload.maxFamilyMembers || 0),
        max_business_members: Number(payload.maxBusinessMembers || 0),
        ai_enabled: Boolean(payload.aiEnabled),
        ocr_enabled: Boolean(payload.ocrEnabled),
        receipt_upload_enabled: Boolean(payload.receiptUploadEnabled),
        advanced_reports_enabled: Boolean(payload.advancedReportsEnabled),
        status: String(payload.status || "active"),
      },
    });

    return serializeData(plan);
  },

  updatePlan: async (planId: number, payload: Record<string, unknown>) => {
    const existingPlan = await prisma.plans.findUnique({
      where: { id: toBigIntId(planId) },
    });

    if (!existingPlan) {
      throw httpError("Plan not found", 404, "NOT_FOUND");
    }

    const plan = await prisma.plans.update({
      where: { id: toBigIntId(planId) },
      data: {
        ...(payload.code ? { code: String(payload.code).toUpperCase() } : {}),
        ...(payload.name ? { name: String(payload.name) } : {}),
        ...(payload.description !== undefined ? { description: payload.description ? String(payload.description) : null } : {}),
        ...(payload.price !== undefined ? { price: toNumber(payload.price) } : {}),
        ...(payload.billingCycle ? { billing_cycle: String(payload.billingCycle) as "monthly" | "yearly" } : {}),
        ...(payload.maxWallets !== undefined ? { max_wallets: Number(payload.maxWallets) } : {}),
        ...(payload.maxFamilyMembers !== undefined ? { max_family_members: Number(payload.maxFamilyMembers) } : {}),
        ...(payload.maxBusinessMembers !== undefined ? { max_business_members: Number(payload.maxBusinessMembers) } : {}),
        ...(payload.aiEnabled !== undefined ? { ai_enabled: Boolean(payload.aiEnabled) } : {}),
        ...(payload.ocrEnabled !== undefined ? { ocr_enabled: Boolean(payload.ocrEnabled) } : {}),
        ...(payload.receiptUploadEnabled !== undefined ? { receipt_upload_enabled: Boolean(payload.receiptUploadEnabled) } : {}),
        ...(payload.advancedReportsEnabled !== undefined ? { advanced_reports_enabled: Boolean(payload.advancedReportsEnabled) } : {}),
        ...(payload.status ? { status: String(payload.status) } : {}),
      },
    });

    return serializeData(plan);
  },

  listCoupons: async () => {
    return serializeData(
      await prisma.coupons.findMany({
        orderBy: {
          created_at: "desc",
        },
      }),
    );
  },

  createCoupon: async (payload: Record<string, unknown>) => {
    assertDateRange(
      payload.startDate as string | Date | null | undefined,
      payload.endDate as string | Date | null | undefined,
    );

    const coupon = await prisma.coupons.create({
      data: {
        code: String(payload.code).toUpperCase(),
        title: String(payload.title),
        description: payload.description ? String(payload.description) : undefined,
        discount_type: String(payload.discountType) as "flat" | "percentage",
        discount_value: toNumber(payload.discountValue),
        max_discount_amount: payload.maxDiscountAmount !== undefined ? toNumber(payload.maxDiscountAmount) : undefined,
        usage_limit: payload.usageLimit !== undefined ? Number(payload.usageLimit) : undefined,
        start_date: toOptionalDate(payload.startDate as string),
        end_date: toOptionalDate(payload.endDate as string),
        status: String(payload.status || "active"),
      },
    });

    return serializeData(coupon);
  },

  updateCoupon: async (couponId: number, payload: Record<string, unknown>) => {
    const coupon = await prisma.coupons.findUnique({
      where: { id: toBigIntId(couponId) },
    });

    if (!coupon) {
      throw httpError("Coupon not found", 404, "NOT_FOUND");
    }

    assertDateRange(
      (payload.startDate as string | Date | null | undefined) ?? coupon.start_date,
      (payload.endDate as string | Date | null | undefined) ?? coupon.end_date,
    );

    const updatedCoupon = await prisma.coupons.update({
      where: { id: toBigIntId(couponId) },
      data: {
        ...(payload.code ? { code: String(payload.code).toUpperCase() } : {}),
        ...(payload.title ? { title: String(payload.title) } : {}),
        ...(payload.description !== undefined ? { description: payload.description ? String(payload.description) : null } : {}),
        ...(payload.discountType ? { discount_type: String(payload.discountType) as "flat" | "percentage" } : {}),
        ...(payload.discountValue !== undefined ? { discount_value: toNumber(payload.discountValue) } : {}),
        ...(payload.maxDiscountAmount !== undefined ? { max_discount_amount: toNumber(payload.maxDiscountAmount) } : {}),
        ...(payload.usageLimit !== undefined ? { usage_limit: Number(payload.usageLimit) } : {}),
        ...(payload.startDate !== undefined ? { start_date: toOptionalDate(payload.startDate as string) ?? null } : {}),
        ...(payload.endDate !== undefined ? { end_date: toOptionalDate(payload.endDate as string) ?? null } : {}),
        ...(payload.status ? { status: String(payload.status) } : {}),
      },
    });

    return serializeData(updatedCoupon);
  },

  listWallets: async (user: TAuthUser) => {
    const userId = getUserId(user);

    const wallets = await prisma.wallets.findMany({
      where: {
        user_id: toBigIntId(userId),
      },
      include: {
        currency: true,
      },
      orderBy: {
        created_at: "desc",
      },
    });

    return serializeData(wallets).map((wallet) => normaliseWalletBalanceFields(wallet));
  },

  createWallet: async (user: TAuthUser, payload: Record<string, unknown>) => {
    const userId = getUserId(user);
    await ensurePlanLimit(userId, "wallets");
    const walletPayload = readWalletPayload(payload);

    const currency = await prisma.currencies.findUnique({
      where: {
        id: toBigIntId(Number(walletPayload.currencyId)),
      },
    });

    if (!currency) {
      throw httpError("Currency not found", 404, "NOT_FOUND");
    }

    const wallet = await prisma.wallets.create({
      data: {
        user_id: toBigIntId(userId),
        name: String(walletPayload.name),
        type: String(walletPayload.type) as "cash" | "bank" | "card" | "mobile_wallet",
        initial_balance: toNumber(walletPayload.initialBalance, 0),
        current_balance:
          walletPayload.hasCurrentBalance
            ? toNumber(walletPayload.currentBalance)
            : toNumber(walletPayload.initialBalance, 0),
        currency_id: currency.id,
      },
      include: {
        currency: true,
      },
    });

    await createUsageEvent(toBigIntId(userId), "wallet_created", "wallet", wallet.id);

    return normaliseWalletBalanceFields(serializeData(wallet));
  },

  updateWallet: async (user: TAuthUser, walletId: number, payload: Record<string, unknown>) => {
    const userId = getUserId(user);
    const existingWallet = await getScopedWallet(userId, walletId);
    const walletPayload = readWalletPayload(payload);

    if (
      !walletPayload.hasName
      && !walletPayload.hasType
      && !walletPayload.hasStatus
      && !walletPayload.hasCurrencyId
      && !walletPayload.hasInitialBalance
      && !walletPayload.hasCurrentBalance
    ) {
      throw httpError("No wallet fields were provided for update", 400, "VALIDATION_ERROR");
    }

    if (walletPayload.hasCurrencyId) {
      const currency = await prisma.currencies.findUnique({
        where: {
          id: toBigIntId(Number(walletPayload.currencyId)),
        },
      });

      if (!currency) {
        throw httpError("Currency not found", 404, "NOT_FOUND");
      }
    }

    const shouldRefreshDerivedBalance
      = walletPayload.hasInitialBalance && !walletPayload.hasCurrentBalance;

    const wallet = await prisma.wallets.update({
      where: { id: toBigIntId(walletId) },
      data: {
        ...(walletPayload.hasName ? { name: String(walletPayload.name) } : {}),
        ...(walletPayload.hasType
          ? { type: String(walletPayload.type) as "cash" | "bank" | "card" | "mobile_wallet" }
          : {}),
        ...(walletPayload.hasInitialBalance ? { initial_balance: toNumber(walletPayload.initialBalance) } : {}),
        ...(walletPayload.hasCurrentBalance ? { current_balance: toNumber(walletPayload.currentBalance) } : {}),
        ...(walletPayload.hasCurrencyId ? { currency_id: toBigIntId(Number(walletPayload.currencyId)) } : {}),
        ...(walletPayload.hasStatus ? { status: String(walletPayload.status || existingWallet.status) } : {}),
      },
      include: {
        currency: true,
      },
    });

    if (shouldRefreshDerivedBalance) {
      await refreshWalletBalance(wallet.id);
    }

    if (!shouldRefreshDerivedBalance) {
      return normaliseWalletBalanceFields(serializeData(wallet));
    }

    const refreshedWallet = await prisma.wallets.findUnique({
      where: { id: toBigIntId(walletId) },
      include: {
        currency: true,
      },
    });

    return normaliseWalletBalanceFields(serializeData(refreshedWallet || wallet));
  },

  deleteWallet: async (user: TAuthUser, walletId: number) => {
    const userId = getUserId(user);
    await getScopedWallet(userId, walletId);

    const [transactionCount, recurringCount] = await Promise.all([
      prisma.expense_transactions.count({
        where: {
          wallet_id: toBigIntId(walletId),
        },
      }),
      prisma.recurring_transactions.count({
        where: {
          wallet_id: toBigIntId(walletId),
        },
      }),
    ]);

    if (transactionCount || recurringCount) {
      throw httpError("Wallet cannot be deleted while it has linked transactions or recurring entries.", 400, "DEPENDENCY_EXISTS");
    }

    await prisma.wallets.delete({
      where: { id: toBigIntId(walletId) },
    });
  },

  listCategories: async (user: TAuthUser, query: TQuery) => {
    const userId = getUserId(user);
    const categories = await prisma.categories.findMany({
      where: {
        OR: [{ user_id: null }, { user_id: toBigIntId(userId) }],
        ...(query.type ? { type: String(query.type) as "income" | "expense" } : {}),
        ...(query.search
          ? {
              name: {
                contains: String(query.search),
              },
            }
          : {}),
      },
      include: {
        parent: true,
        children: true,
      },
      orderBy: [{ type: "asc" }, { name: "asc" }],
    });

    return serializeData(categories);
  },

  createCategory: async (user: TAuthUser, payload: Record<string, unknown>) => {
    const userId = getUserId(user);

    if (payload.parentId) {
      await getScopedCategory(userId, Number(payload.parentId));
    }

    const category = await prisma.categories.create({
      data: {
        user_id: toBigIntId(userId),
        name: String(payload.name),
        slug: payload.slug ? String(payload.slug) : String(payload.name).toLowerCase().replace(/\s+/g, "-"),
        type: String(payload.type) as "income" | "expense",
        icon: payload.icon ? String(payload.icon) : undefined,
        color: payload.color ? String(payload.color) : undefined,
        parent_id: toOptionalBigIntId(payload.parentId as number),
        is_tax_deductible: Boolean(payload.isTaxDeductible),
      },
      include: {
        parent: true,
        children: true,
      },
    });

    return serializeData(category);
  },

  updateCategory: async (user: TAuthUser, categoryId: number, payload: Record<string, unknown>) => {
    const userId = getUserId(user);
    const existingCategory = await prisma.categories.findFirst({
      where: {
        id: toBigIntId(categoryId),
        user_id: toBigIntId(userId),
      },
    });

    if (!existingCategory) {
      throw httpError("Category not found", 404, "NOT_FOUND");
    }

    if (payload.parentId) {
      await getScopedCategory(userId, Number(payload.parentId));
    }

    const category = await prisma.categories.update({
      where: {
        id: toBigIntId(categoryId),
      },
      data: {
        ...(payload.name ? { name: String(payload.name) } : {}),
        ...(payload.slug !== undefined ? { slug: payload.slug ? String(payload.slug) : null } : {}),
        ...(payload.type ? { type: String(payload.type) as "income" | "expense" } : {}),
        ...(payload.icon !== undefined ? { icon: payload.icon ? String(payload.icon) : null } : {}),
        ...(payload.color !== undefined ? { color: payload.color ? String(payload.color) : null } : {}),
        ...(payload.parentId !== undefined ? { parent_id: toOptionalBigIntId(payload.parentId as number | null) ?? null } : {}),
        ...(payload.isTaxDeductible !== undefined ? { is_tax_deductible: Boolean(payload.isTaxDeductible) } : {}),
      },
      include: {
        parent: true,
        children: true,
      },
    });

    return serializeData(category);
  },

  deleteCategory: async (user: TAuthUser, categoryId: number) => {
    const userId = getUserId(user);
    const existingCategory = await prisma.categories.findFirst({
      where: {
        id: toBigIntId(categoryId),
        user_id: toBigIntId(userId),
      },
    });

    if (!existingCategory) {
      throw httpError("Category not found", 404, "NOT_FOUND");
    }

    const linkedTransactions = await prisma.expense_transactions.count({
      where: {
        category_id: toBigIntId(categoryId),
      },
    });

    if (linkedTransactions) {
      throw httpError("Category cannot be deleted while transactions are linked to it.", 400, "DEPENDENCY_EXISTS");
    }

    await prisma.categories.delete({
      where: {
        id: toBigIntId(categoryId),
      },
    });
  },

  listPaymentMethods: async (user: TAuthUser) => {
    const userId = getUserId(user);
    return serializeData(
      await prisma.payment_methods.findMany({
        where: {
          OR: [{ user_id: null }, { user_id: toBigIntId(userId) }],
        },
        orderBy: {
          name: "asc",
        },
      }),
    );
  },

  createPaymentMethod: async (user: TAuthUser, payload: Record<string, unknown>) => {
    const userId = getUserId(user);
    const paymentMethod = await prisma.payment_methods.create({
      data: {
        user_id: toBigIntId(userId),
        name: String(payload.name),
        type: String(payload.type),
        provider: payload.provider ? String(payload.provider) : undefined,
      },
    });

    return serializeData(paymentMethod);
  },

  updatePaymentMethod: async (user: TAuthUser, paymentMethodId: number, payload: Record<string, unknown>) => {
    const userId = getUserId(user);
    const paymentMethod = await prisma.payment_methods.findFirst({
      where: {
        id: toBigIntId(paymentMethodId),
        user_id: toBigIntId(userId),
      },
    });

    if (!paymentMethod) {
      throw httpError("Payment method not found", 404, "NOT_FOUND");
    }

    const updated = await prisma.payment_methods.update({
      where: { id: toBigIntId(paymentMethodId) },
      data: {
        ...(payload.name ? { name: String(payload.name) } : {}),
        ...(payload.type ? { type: String(payload.type) } : {}),
        ...(payload.provider !== undefined ? { provider: payload.provider ? String(payload.provider) : null } : {}),
        ...(payload.status ? { status: String(payload.status) } : {}),
      },
    });

    return serializeData(updated);
  },

  deletePaymentMethod: async (user: TAuthUser, paymentMethodId: number) => {
    const userId = getUserId(user);
    const paymentMethod = await prisma.payment_methods.findFirst({
      where: {
        id: toBigIntId(paymentMethodId),
        user_id: toBigIntId(userId),
      },
    });

    if (!paymentMethod) {
      throw httpError("Payment method not found", 404, "NOT_FOUND");
    }

    const usageCount = await prisma.expense_transactions.count({
      where: {
        payment_method_id: toBigIntId(paymentMethodId),
      },
    });

    if (usageCount) {
      throw httpError("Payment method is already used in transactions.", 400, "DEPENDENCY_EXISTS");
    }

    await prisma.payment_methods.delete({
      where: { id: toBigIntId(paymentMethodId) },
    });
  },

  listTags: async (user: TAuthUser) => {
    const userId = getUserId(user);
    return serializeData(
      await prisma.tags.findMany({
        where: {
          user_id: toBigIntId(userId),
        },
        orderBy: {
          name: "asc",
        },
      }),
    );
  },

  createTag: async (user: TAuthUser, payload: Record<string, unknown>) => {
    const userId = getUserId(user);
    const tag = await prisma.tags.create({
      data: {
        user_id: toBigIntId(userId),
        name: String(payload.name),
        color: payload.color ? String(payload.color) : undefined,
      },
    });

    return serializeData(tag);
  },

  updateTag: async (user: TAuthUser, tagId: number, payload: Record<string, unknown>) => {
    const userId = getUserId(user);
    const tag = await prisma.tags.findFirst({
      where: {
        id: toBigIntId(tagId),
        user_id: toBigIntId(userId),
      },
    });

    if (!tag) {
      throw httpError("Tag not found", 404, "NOT_FOUND");
    }

    const updated = await prisma.tags.update({
      where: { id: toBigIntId(tagId) },
      data: {
        ...(payload.name ? { name: String(payload.name) } : {}),
        ...(payload.color !== undefined ? { color: payload.color ? String(payload.color) : null } : {}),
      },
    });

    return serializeData(updated);
  },

  deleteTag: async (user: TAuthUser, tagId: number) => {
    const userId = getUserId(user);
    const tag = await prisma.tags.findFirst({
      where: {
        id: toBigIntId(tagId),
        user_id: toBigIntId(userId),
      },
    });

    if (!tag) {
      throw httpError("Tag not found", 404, "NOT_FOUND");
    }

    await prisma.tags.delete({
      where: { id: toBigIntId(tagId) },
    });
  },

  listTransactions: async (user: TAuthUser, query: TQuery) => {
    const userId = getUserId(user);
    const { page, limit, skip } = getPagination(query, 20);
    const hasDateFilter =
      query.startDate !== undefined ||
      query.endDate !== undefined ||
      query.month !== undefined ||
      query.year !== undefined;

    const where: Record<string, unknown> = {
      user_id: toBigIntId(userId),
    };

    if (hasDateFilter) {
      const dateRange = getQueryDateRange(query);
      where.transaction_date = {
        gte: dateRange.start,
        lte: dateRange.end,
      };
    }

    if (query.search) {
      where.OR = [
        { note: { contains: String(query.search) } },
        { merchant_name: { contains: String(query.search) } },
        { location: { contains: String(query.search) } },
      ];
    }

    if (query.transactionType) {
      where.transaction_type = String(query.transactionType);
    }

    if (query.walletId) {
      where.wallet_id = toBigIntId(Number(query.walletId));
    }

    if (query.categoryId) {
      where.category_id = toBigIntId(Number(query.categoryId));
    }

    if (query.paymentMethodId) {
      where.payment_method_id = toBigIntId(Number(query.paymentMethodId));
    }

    if (query.minAmount || query.maxAmount) {
      where.amount = {
        ...(query.minAmount ? { gte: toNumber(query.minAmount) } : {}),
        ...(query.maxAmount ? { lte: toNumber(query.maxAmount) } : {}),
      };
    }

    if (query.isRecurring !== undefined) {
      where.is_recurring = String(query.isRecurring) === "true";
    }

    if (query.tagId) {
      where.tags = {
        some: {
          tag_id: toBigIntId(Number(query.tagId)),
        },
      };
    }

    const [transactions, total] = await Promise.all([
      prisma.expense_transactions.findMany({
        where,
        include: {
          attachments: true,
          tags: {
            include: {
              tag: true,
            },
          },
          wallet: {
            include: {
              currency: true,
            },
          },
          category: true,
          payment_method: true,
          currency: true,
        },
        orderBy: {
          transaction_date: "desc",
        },
        skip,
        take: limit,
      }),
      prisma.expense_transactions.count({ where }),
    ]);

    return {
      meta: buildMeta(page, limit, total),
      data: serializeData(transactions).map((transaction) => normaliseTransactionRecord(transaction)),
    };
  },

  createTransaction: async (user: TAuthUser, payload: Record<string, unknown>) => {
    const userId = getUserId(user);
    const wallet = await getScopedWallet(userId, Number(payload.walletId));

    let categoryId = payload.categoryId ? Number(payload.categoryId) : undefined;
    const paymentMethodId = payload.paymentMethodId ? Number(payload.paymentMethodId) : undefined;

    if (categoryId) {
      await getScopedCategory(userId, categoryId);
    } else if (payload.transactionType === "expense" && (payload.note || payload.merchantName)) {
      const suggestedCategory = await suggestCategory(
        userId,
        String(payload.note || ""),
        payload.merchantName ? String(payload.merchantName) : undefined,
      );

      categoryId = suggestedCategory ? Number(suggestedCategory.id) : undefined;
    }

    if (paymentMethodId) {
      await getScopedPaymentMethod(userId, paymentMethodId);
    }

    if (payload.currencyId) {
      const currency = await prisma.currencies.findUnique({
        where: {
          id: toBigIntId(Number(payload.currencyId)),
        },
      });

      if (!currency) {
        throw httpError("Currency not found", 404, "NOT_FOUND");
      }
    }

    const createdTransaction = await prisma.$transaction(async (tx) => {
      const transaction = await tx.expense_transactions.create({
        data: {
          user_id: toBigIntId(userId),
          wallet_id: wallet.id,
          category_id: toOptionalBigIntId(categoryId),
          payment_method_id: toOptionalBigIntId(paymentMethodId),
          currency_id: toOptionalBigIntId(payload.currencyId as number) || wallet.currency_id,
          transaction_type: String(payload.transactionType) as "income" | "expense" | "transfer" | "reimbursement",
          amount: toNumber(payload.amount),
          converted_amount:
            payload.convertedAmount !== undefined && payload.convertedAmount !== null
              ? toNumber(payload.convertedAmount)
              : undefined,
          exchange_rate:
            payload.exchangeRate !== undefined && payload.exchangeRate !== null
              ? toNumber(payload.exchangeRate)
              : undefined,
          transaction_date: toDate(payload.transactionDate as string),
          due_date: toOptionalDate(payload.dueDate as string),
          note: payload.note ? String(payload.note) : undefined,
          merchant_name: payload.merchantName ? String(payload.merchantName) : undefined,
          location: payload.location ? String(payload.location) : undefined,
          is_recurring: Boolean(payload.isRecurring),
          is_tax_related: Boolean(payload.isTaxRelated),
          receipt_scan_status: payload.receiptScanStatus ? String(payload.receiptScanStatus) : undefined,
        },
      });

      const attachments = Array.isArray(payload.attachments) ? payload.attachments : [];
      if (attachments.length) {
        await tx.transaction_attachments.createMany({
          data: attachments.map((attachment) => ({
            transaction_id: transaction.id,
            file_url: String((attachment as Record<string, unknown>).fileUrl),
            file_name: (attachment as Record<string, unknown>).fileName
              ? String((attachment as Record<string, unknown>).fileName)
              : null,
            file_type: String((attachment as Record<string, unknown>).fileType),
            file_size:
              (attachment as Record<string, unknown>).fileSize !== undefined
                ? Number((attachment as Record<string, unknown>).fileSize)
                : null,
          })),
        });
      }

      const tagIds = Array.isArray(payload.tagIds) ? payload.tagIds : [];
      if (tagIds.length) {
        const tags = await tx.tags.findMany({
          where: {
            id: {
              in: tagIds.map((tagId) => toBigIntId(Number(tagId))),
            },
            user_id: toBigIntId(userId),
          },
        });

        if (tags.length !== tagIds.length) {
          throw httpError("One or more tags are invalid", 400, "INVALID_TAG");
        }

        await tx.transaction_tags.createMany({
          data: tagIds.map((tagId) => ({
            transaction_id: transaction.id,
            tag_id: toBigIntId(Number(tagId)),
          })),
          skipDuplicates: true,
        });
      }

      return transaction;
    });

    await Promise.all([
      refreshWalletBalance(wallet.id),
      refreshAllUserBudgets(toBigIntId(userId)),
      createUsageEvent(toBigIntId(userId), "transaction_created", "transaction", createdTransaction.id),
    ]);

    return fetchDetailedTransaction(createdTransaction.id);
  },

  updateTransaction: async (user: TAuthUser, transactionId: number, payload: Record<string, unknown>) => {
    const userId = getUserId(user);
    const existingTransaction = await getScopedTransaction(userId, transactionId);

    if (payload.walletId) {
      await getScopedWallet(userId, Number(payload.walletId));
    }

    if (payload.categoryId !== undefined && payload.categoryId !== null) {
      await getScopedCategory(userId, Number(payload.categoryId));
    }

    if (payload.paymentMethodId !== undefined && payload.paymentMethodId !== null) {
      await getScopedPaymentMethod(userId, Number(payload.paymentMethodId));
    }

    const previousWalletId = toBigIntId(Number(existingTransaction.wallet_id));

    const updatedTransaction = await prisma.$transaction(async (tx) => {
      const transaction = await tx.expense_transactions.update({
        where: {
          id: toBigIntId(transactionId),
        },
        data: {
          ...(payload.walletId ? { wallet_id: toBigIntId(Number(payload.walletId)) } : {}),
          ...(payload.categoryId !== undefined
            ? {
                category_id: payload.categoryId === null ? null : toBigIntId(Number(payload.categoryId)),
              }
            : {}),
          ...(payload.paymentMethodId !== undefined
            ? {
                payment_method_id:
                  payload.paymentMethodId === null ? null : toBigIntId(Number(payload.paymentMethodId)),
              }
            : {}),
          ...(payload.currencyId ? { currency_id: toBigIntId(Number(payload.currencyId)) } : {}),
          ...(payload.transactionType
            ? {
                transaction_type: String(payload.transactionType) as
                  | "income"
                  | "expense"
                  | "transfer"
                  | "reimbursement",
              }
            : {}),
          ...(payload.amount !== undefined ? { amount: toNumber(payload.amount) } : {}),
          ...(payload.convertedAmount !== undefined
            ? {
                converted_amount:
                  payload.convertedAmount === null || payload.convertedAmount === ""
                    ? null
                    : toNumber(payload.convertedAmount),
              }
            : {}),
          ...(payload.exchangeRate !== undefined
            ? {
                exchange_rate:
                  payload.exchangeRate === null || payload.exchangeRate === ""
                    ? null
                    : toNumber(payload.exchangeRate),
              }
            : {}),
          ...(payload.transactionDate ? { transaction_date: toDate(payload.transactionDate as string) } : {}),
          ...(payload.dueDate !== undefined ? { due_date: toOptionalDate(payload.dueDate as string) ?? null } : {}),
          ...(payload.note !== undefined ? { note: payload.note ? String(payload.note) : null } : {}),
          ...(payload.merchantName !== undefined
            ? { merchant_name: payload.merchantName ? String(payload.merchantName) : null }
            : {}),
          ...(payload.location !== undefined ? { location: payload.location ? String(payload.location) : null } : {}),
          ...(payload.status ? { status: String(payload.status) } : {}),
          ...(payload.isRecurring !== undefined ? { is_recurring: Boolean(payload.isRecurring) } : {}),
          ...(payload.isTaxRelated !== undefined ? { is_tax_related: Boolean(payload.isTaxRelated) } : {}),
          ...(payload.receiptScanStatus !== undefined
            ? { receipt_scan_status: payload.receiptScanStatus ? String(payload.receiptScanStatus) : null }
            : {}),
        },
      });

      if (Array.isArray(payload.attachments)) {
        await tx.transaction_attachments.deleteMany({
          where: {
            transaction_id: transaction.id,
          },
        });

        if (payload.attachments.length) {
          await tx.transaction_attachments.createMany({
            data: payload.attachments.map((attachment) => ({
              transaction_id: transaction.id,
              file_url: String((attachment as Record<string, unknown>).fileUrl),
              file_name: (attachment as Record<string, unknown>).fileName
                ? String((attachment as Record<string, unknown>).fileName)
                : null,
              file_type: String((attachment as Record<string, unknown>).fileType),
              file_size:
                (attachment as Record<string, unknown>).fileSize !== undefined
                  ? Number((attachment as Record<string, unknown>).fileSize)
                  : null,
            })),
          });
        }
      }

      if (Array.isArray(payload.tagIds)) {
        await tx.transaction_tags.deleteMany({
          where: {
            transaction_id: transaction.id,
          },
        });

        if (payload.tagIds.length) {
          await tx.transaction_tags.createMany({
            data: payload.tagIds.map((tagId) => ({
              transaction_id: transaction.id,
              tag_id: toBigIntId(Number(tagId)),
            })),
            skipDuplicates: true,
          });
        }
      }

      return transaction;
    });

    await Promise.all([
      refreshWalletBalance(previousWalletId),
      refreshWalletBalance(updatedTransaction.wallet_id),
      refreshAllUserBudgets(toBigIntId(userId)),
    ]);

    return fetchDetailedTransaction(updatedTransaction.id);
  },

  deleteTransaction: async (user: TAuthUser, transactionId: number) => {
    const userId = getUserId(user);
    const transaction = await getScopedTransaction(userId, transactionId);

    await prisma.expense_transactions.delete({
      where: {
        id: toBigIntId(transactionId),
      },
    });

    await Promise.all([
      refreshWalletBalance(toBigIntId(Number(transaction.wallet_id))),
      refreshAllUserBudgets(toBigIntId(userId)),
    ]);
  },

  listBudgets: async (user: TAuthUser) => {
    const userId = getUserId(user);
    await refreshAllUserBudgets(toBigIntId(userId));

    return serializeData(
      await prisma.budgets.findMany({
        where: {
          user_id: toBigIntId(userId),
        },
        include: {
          category: true,
        },
        orderBy: {
          start_date: "desc",
        },
      }),
    );
  },

  createBudget: async (user: TAuthUser, payload: Record<string, unknown>) => {
    const userId = getUserId(user);

    if (payload.categoryId) {
      await getScopedCategory(userId, Number(payload.categoryId));
    }

    const budget = await prisma.budgets.create({
      data: {
        user_id: toBigIntId(userId),
        category_id: toOptionalBigIntId(payload.categoryId as number),
        title: payload.title ? String(payload.title) : undefined,
        period_type: String(payload.periodType) as "daily" | "weekly" | "monthly" | "yearly",
        amount: toNumber(payload.amount),
        start_date: toDate(payload.startDate as string),
        end_date: toDate(payload.endDate as string),
        alert_percentage: Number(payload.alertPercentage || 80),
      },
      include: {
        category: true,
      },
    });

    await refreshBudgetSpent(budget.id);
    return serializeData(await prisma.budgets.findUnique({ where: { id: budget.id }, include: { category: true } }));
  },

  updateBudget: async (user: TAuthUser, budgetId: number, payload: Record<string, unknown>) => {
    const userId = getUserId(user);
    const budget = await prisma.budgets.findFirst({
      where: {
        id: toBigIntId(budgetId),
        user_id: toBigIntId(userId),
      },
    });

    if (!budget) {
      throw httpError("Budget not found", 404, "NOT_FOUND");
    }

    const updated = await prisma.budgets.update({
      where: { id: toBigIntId(budgetId) },
      data: {
        ...(payload.categoryId !== undefined ? { category_id: toOptionalBigIntId(payload.categoryId as number | null) ?? null } : {}),
        ...(payload.title !== undefined ? { title: payload.title ? String(payload.title) : null } : {}),
        ...(payload.periodType ? { period_type: String(payload.periodType) as "daily" | "weekly" | "monthly" | "yearly" } : {}),
        ...(payload.amount !== undefined ? { amount: toNumber(payload.amount) } : {}),
        ...(payload.startDate ? { start_date: toDate(payload.startDate as string) } : {}),
        ...(payload.endDate ? { end_date: toDate(payload.endDate as string) } : {}),
        ...(payload.alertPercentage !== undefined ? { alert_percentage: Number(payload.alertPercentage) } : {}),
        ...(payload.status ? { status: String(payload.status) as "active" | "archived" } : {}),
      },
      include: {
        category: true,
      },
    });

    await refreshBudgetSpent(updated.id);

    return serializeData(await prisma.budgets.findUnique({ where: { id: updated.id }, include: { category: true } }));
  },

  deleteBudget: async (user: TAuthUser, budgetId: number) => {
    const userId = getUserId(user);
    const budget = await prisma.budgets.findFirst({
      where: {
        id: toBigIntId(budgetId),
        user_id: toBigIntId(userId),
      },
    });

    if (!budget) {
      throw httpError("Budget not found", 404, "NOT_FOUND");
    }

    await prisma.budgets.delete({
      where: { id: toBigIntId(budgetId) },
    });
  },

  listRecurringTransactions: async (user: TAuthUser) => {
    const userId = getUserId(user);
    return serializeData(
      await prisma.recurring_transactions.findMany({
        where: {
          user_id: toBigIntId(userId),
        },
        include: {
          wallet: true,
          category: true,
          payment_method: true,
          currency: true,
        },
        orderBy: {
          next_run_date: "asc",
        },
      }),
    );
  },

  createRecurringTransaction: async (user: TAuthUser, payload: Record<string, unknown>) => {
    const userId = getUserId(user);
    await getScopedWallet(userId, Number(payload.walletId));

    if (payload.categoryId) {
      await getScopedCategory(userId, Number(payload.categoryId));
    }

    if (payload.paymentMethodId) {
      await getScopedPaymentMethod(userId, Number(payload.paymentMethodId));
    }

    const recurringTransaction = await prisma.recurring_transactions.create({
      data: {
        user_id: toBigIntId(userId),
        wallet_id: toBigIntId(Number(payload.walletId)),
        category_id: toOptionalBigIntId(payload.categoryId as number),
        payment_method_id: toOptionalBigIntId(payload.paymentMethodId as number),
        currency_id: toBigIntId(Number(payload.currencyId)),
        title: String(payload.title),
        transaction_type: String(payload.transactionType) as "income" | "expense" | "transfer" | "reimbursement",
        amount: toNumber(payload.amount),
        frequency: String(payload.frequency) as "daily" | "weekly" | "monthly" | "yearly",
        interval_count: Number(payload.intervalCount || 1),
        next_run_date: toDate(payload.nextRunDate as string),
        start_date: toDate(payload.startDate as string),
        end_date: toOptionalDate(payload.endDate as string),
        due_day: payload.dueDay !== undefined ? Number(payload.dueDay) : undefined,
        note: payload.note ? String(payload.note) : undefined,
      },
      include: {
        wallet: true,
        category: true,
        payment_method: true,
        currency: true,
      },
    });

    return serializeData(recurringTransaction);
  },

  updateRecurringTransaction: async (user: TAuthUser, recurringTransactionId: number, payload: Record<string, unknown>) => {
    const userId = getUserId(user);
    const recurringTransaction = await prisma.recurring_transactions.findFirst({
      where: {
        id: toBigIntId(recurringTransactionId),
        user_id: toBigIntId(userId),
      },
    });

    if (!recurringTransaction) {
      throw httpError("Recurring transaction not found", 404, "NOT_FOUND");
    }

    const updated = await prisma.recurring_transactions.update({
      where: { id: toBigIntId(recurringTransactionId) },
      data: {
        ...(payload.walletId ? { wallet_id: toBigIntId(Number(payload.walletId)) } : {}),
        ...(payload.categoryId !== undefined ? { category_id: toOptionalBigIntId(payload.categoryId as number | null) ?? null } : {}),
        ...(payload.paymentMethodId !== undefined
          ? { payment_method_id: toOptionalBigIntId(payload.paymentMethodId as number | null) ?? null }
          : {}),
        ...(payload.currencyId ? { currency_id: toBigIntId(Number(payload.currencyId)) } : {}),
        ...(payload.title ? { title: String(payload.title) } : {}),
        ...(payload.transactionType
          ? {
              transaction_type: String(payload.transactionType) as
                | "income"
                | "expense"
                | "transfer"
                | "reimbursement",
            }
          : {}),
        ...(payload.amount !== undefined ? { amount: toNumber(payload.amount) } : {}),
        ...(payload.frequency ? { frequency: String(payload.frequency) as "daily" | "weekly" | "monthly" | "yearly" } : {}),
        ...(payload.intervalCount !== undefined ? { interval_count: Number(payload.intervalCount) } : {}),
        ...(payload.nextRunDate ? { next_run_date: toDate(payload.nextRunDate as string) } : {}),
        ...(payload.startDate ? { start_date: toDate(payload.startDate as string) } : {}),
        ...(payload.endDate !== undefined ? { end_date: toOptionalDate(payload.endDate as string) ?? null } : {}),
        ...(payload.dueDay !== undefined ? { due_day: payload.dueDay ? Number(payload.dueDay) : null } : {}),
        ...(payload.note !== undefined ? { note: payload.note ? String(payload.note) : null } : {}),
        ...(payload.status ? { status: String(payload.status) } : {}),
      },
      include: {
        wallet: true,
        category: true,
        payment_method: true,
        currency: true,
      },
    });

    return serializeData(updated);
  },

  deleteRecurringTransaction: async (user: TAuthUser, recurringTransactionId: number) => {
    const userId = getUserId(user);
    const recurringTransaction = await prisma.recurring_transactions.findFirst({
      where: {
        id: toBigIntId(recurringTransactionId),
        user_id: toBigIntId(userId),
      },
    });

    if (!recurringTransaction) {
      throw httpError("Recurring transaction not found", 404, "NOT_FOUND");
    }

    await prisma.recurring_transactions.delete({
      where: { id: toBigIntId(recurringTransactionId) },
    });
  },

  runRecurringTransaction: async (user: TAuthUser, recurringTransactionId: number) => {
    const userId = getUserId(user);
    const recurringTransaction = await prisma.recurring_transactions.findFirst({
      where: {
        id: toBigIntId(recurringTransactionId),
        user_id: toBigIntId(userId),
      },
    });

    if (!recurringTransaction) {
      throw httpError("Recurring transaction not found", 404, "NOT_FOUND");
    }

    const createdTransaction = await prisma.expense_transactions.create({
      data: {
        user_id: recurringTransaction.user_id,
        wallet_id: recurringTransaction.wallet_id,
        category_id: recurringTransaction.category_id,
        payment_method_id: recurringTransaction.payment_method_id,
        currency_id: recurringTransaction.currency_id,
        transaction_type: recurringTransaction.transaction_type,
        amount: recurringTransaction.amount,
        transaction_date: recurringTransaction.next_run_date,
        note: recurringTransaction.note,
        is_recurring: true,
      },
    });

    await prisma.recurring_transactions.update({
      where: {
        id: recurringTransaction.id,
      },
      data: {
        last_processed_at: recurringTransaction.next_run_date,
        next_run_date: addRecurringInterval(
          recurringTransaction.next_run_date,
          recurringTransaction.frequency,
          recurringTransaction.interval_count,
        ),
      },
    });

    await Promise.all([
      refreshWalletBalance(recurringTransaction.wallet_id),
      refreshAllUserBudgets(recurringTransaction.user_id),
      createUsageEvent(recurringTransaction.user_id, "recurring_transaction_processed", "transaction", createdTransaction.id),
    ]);

    return fetchDetailedTransaction(createdTransaction.id);
  },

  listBillReminders: async (user: TAuthUser) => {
    const userId = getUserId(user);
    return serializeData(
      await prisma.bill_reminders.findMany({
        where: {
          user_id: toBigIntId(userId),
        },
        include: {
          recurring_transaction: true,
          payment_method: true,
          currency: true,
        },
        orderBy: {
          due_date: "asc",
        },
      }),
    );
  },

  createBillReminder: async (user: TAuthUser, payload: Record<string, unknown>) => {
    const userId = getUserId(user);
    if (payload.paymentMethodId) {
      await getScopedPaymentMethod(userId, Number(payload.paymentMethodId));
    }

    const reminder = await prisma.bill_reminders.create({
      data: {
        user_id: toBigIntId(userId),
        recurring_transaction_id: toOptionalBigIntId(payload.recurringTransactionId as number),
        payment_method_id: toOptionalBigIntId(payload.paymentMethodId as number),
        currency_id: toBigIntId(Number(payload.currencyId)),
        title: String(payload.title),
        amount: toNumber(payload.amount),
        due_date: toDate(payload.dueDate as string),
        reminder_date: toOptionalDate(payload.reminderDate as string),
        note: payload.note ? String(payload.note) : undefined,
      },
      include: {
        recurring_transaction: true,
        payment_method: true,
        currency: true,
      },
    });

    await createNotification(
      toBigIntId(userId),
      "Bill reminder created",
      `${reminder.title} is due on ${reminder.due_date.toISOString().slice(0, 10)}.`,
      "bill_reminder",
      "bill_reminder",
      reminder.id,
    );

    return serializeData(reminder);
  },

  updateBillReminder: async (user: TAuthUser, reminderId: number, payload: Record<string, unknown>) => {
    const userId = getUserId(user);
    const reminder = await prisma.bill_reminders.findFirst({
      where: {
        id: toBigIntId(reminderId),
        user_id: toBigIntId(userId),
      },
    });

    if (!reminder) {
      throw httpError("Bill reminder not found", 404, "NOT_FOUND");
    }

    const updatedReminder = await prisma.bill_reminders.update({
      where: {
        id: toBigIntId(reminderId),
      },
      data: {
        ...(payload.recurringTransactionId !== undefined
          ? { recurring_transaction_id: toOptionalBigIntId(payload.recurringTransactionId as number | null) ?? null }
          : {}),
        ...(payload.paymentMethodId !== undefined
          ? { payment_method_id: toOptionalBigIntId(payload.paymentMethodId as number | null) ?? null }
          : {}),
        ...(payload.currencyId ? { currency_id: toBigIntId(Number(payload.currencyId)) } : {}),
        ...(payload.title ? { title: String(payload.title) } : {}),
        ...(payload.amount !== undefined ? { amount: toNumber(payload.amount) } : {}),
        ...(payload.dueDate ? { due_date: toDate(payload.dueDate as string) } : {}),
        ...(payload.reminderDate !== undefined ? { reminder_date: toOptionalDate(payload.reminderDate as string) ?? null } : {}),
        ...(payload.status ? { status: String(payload.status) as "upcoming" | "due" | "completed" | "cancelled" } : {}),
        ...(payload.isPaid !== undefined ? { is_paid: Boolean(payload.isPaid) } : {}),
        ...(payload.note !== undefined ? { note: payload.note ? String(payload.note) : null } : {}),
      },
      include: {
        recurring_transaction: true,
        payment_method: true,
        currency: true,
      },
    });

    return serializeData(updatedReminder);
  },

  listSavingGoals: async (user: TAuthUser) => {
    const userId = getUserId(user);
    return serializeData(
      await prisma.saving_goals.findMany({
        where: {
          user_id: toBigIntId(userId),
        },
        orderBy: {
          created_at: "desc",
        },
      }),
    );
  },

  createSavingGoal: async (user: TAuthUser, payload: Record<string, unknown>) => {
    const userId = getUserId(user);
    const goal = await prisma.saving_goals.create({
      data: {
        user_id: toBigIntId(userId),
        title: String(payload.title),
        description: payload.description ? String(payload.description) : undefined,
        target_amount: toNumber(payload.targetAmount),
        current_amount: toNumber(payload.currentAmount || 0),
        target_date: toOptionalDate(payload.targetDate as string),
      },
    });

    return serializeData(goal);
  },

  updateSavingGoal: async (user: TAuthUser, goalId: number, payload: Record<string, unknown>) => {
    const userId = getUserId(user);
    const goal = await prisma.saving_goals.findFirst({
      where: {
        id: toBigIntId(goalId),
        user_id: toBigIntId(userId),
      },
    });

    if (!goal) {
      throw httpError("Saving goal not found", 404, "NOT_FOUND");
    }

    const nextAmount =
      payload.incrementAmount !== undefined
        ? Number(goal.current_amount) + toNumber(payload.incrementAmount)
        : payload.currentAmount !== undefined
          ? toNumber(payload.currentAmount)
          : Number(goal.current_amount);

    const updatedGoal = await prisma.saving_goals.update({
      where: { id: toBigIntId(goalId) },
      data: {
        ...(payload.title ? { title: String(payload.title) } : {}),
        ...(payload.description !== undefined ? { description: payload.description ? String(payload.description) : null } : {}),
        ...(payload.targetAmount !== undefined ? { target_amount: toNumber(payload.targetAmount) } : {}),
        current_amount: nextAmount,
        ...(payload.targetDate !== undefined ? { target_date: toOptionalDate(payload.targetDate as string) ?? null } : {}),
        ...(payload.status ? { status: String(payload.status) as "active" | "achieved" | "paused" | "cancelled" } : {}),
      },
    });

    return serializeData(updatedGoal);
  },

  deleteSavingGoal: async (user: TAuthUser, goalId: number) => {
    const userId = getUserId(user);
    const goal = await prisma.saving_goals.findFirst({
      where: {
        id: toBigIntId(goalId),
        user_id: toBigIntId(userId),
      },
    });

    if (!goal) {
      throw httpError("Saving goal not found", 404, "NOT_FOUND");
    }

    await prisma.saving_goals.delete({
      where: { id: toBigIntId(goalId) },
    });
  },

  listGroups: async (user: TAuthUser) => {
    const userId = getUserId(user);
    return serializeData(
      await prisma.groups.findMany({
        where: {
          OR: [
            { owner_user_id: toBigIntId(userId) },
            {
              members: {
                some: {
                  user_id: toBigIntId(userId),
                },
              },
            },
          ],
        },
        include: {
          currency: true,
          members: {
            include: {
              user: true,
            },
          },
          shared_budgets: true,
        },
        orderBy: {
          created_at: "desc",
        },
      }),
    );
  },

  createGroup: async (user: TAuthUser, payload: Record<string, unknown>) => {
    const userId = getUserId(user);
    const group = await prisma.groups.create({
      data: {
        owner_user_id: toBigIntId(userId),
        currency_id: toBigIntId(Number(payload.currencyId)),
        name: String(payload.name),
        type: String(payload.type) as "family" | "household" | "business" | "trip",
        members: {
          create: {
            user_id: toBigIntId(userId),
            role: "owner",
          },
        },
      },
      include: {
        currency: true,
        members: {
          include: {
            user: true,
          },
        },
      },
    });

    return serializeData(group);
  },

  updateGroup: async (user: TAuthUser, groupId: number, payload: Record<string, unknown>) => {
    const userId = getUserId(user);
    const group = await prisma.groups.findFirst({
      where: {
        id: toBigIntId(groupId),
        owner_user_id: toBigIntId(userId),
      },
    });

    if (!group) {
      throw httpError("Group not found", 404, "NOT_FOUND");
    }

    const updatedGroup = await prisma.groups.update({
      where: { id: toBigIntId(groupId) },
      data: {
        ...(payload.name ? { name: String(payload.name) } : {}),
        ...(payload.type ? { type: String(payload.type) as "family" | "household" | "business" | "trip" } : {}),
        ...(payload.currencyId ? { currency_id: toBigIntId(Number(payload.currencyId)) } : {}),
        ...(payload.status ? { status: String(payload.status) } : {}),
      },
      include: {
        currency: true,
        members: {
          include: {
            user: true,
          },
        },
        shared_budgets: true,
      },
    });

    return serializeData(updatedGroup);
  },

  addGroupMember: async (user: TAuthUser, groupId: number, payload: Record<string, unknown>) => {
    const userId = getUserId(user);
    const group = await prisma.groups.findFirst({
      where: {
        id: toBigIntId(groupId),
        owner_user_id: toBigIntId(userId),
      },
    });

    if (!group) {
      throw httpError("Group not found", 404, "NOT_FOUND");
    }

    if (group.type === "family") {
      await ensurePlanLimit(userId, "familyMembers");
    }

    if (group.type === "business") {
      await ensurePlanLimit(userId, "businessMembers");
    }

    const existingUser = await prisma.users.findUnique({
      where: { id: toBigIntId(Number(payload.userId)) },
    });

    if (!existingUser) {
      throw httpError("User not found", 404, "NOT_FOUND");
    }

    const member = await prisma.group_members.create({
      data: {
        group_id: toBigIntId(groupId),
        user_id: toBigIntId(Number(payload.userId)),
        role: String(payload.role || "member") as "owner" | "admin" | "member" | "manager" | "employee",
        spending_limit: payload.spendingLimit !== undefined ? toNumber(payload.spendingLimit) : undefined,
      },
      include: {
        user: true,
      },
    });

    return serializeData(member);
  },

  updateGroupMember: async (
    user: TAuthUser,
    groupId: number,
    memberId: number,
    payload: Record<string, unknown>,
  ) => {
    const userId = getUserId(user);
    const group = await prisma.groups.findFirst({
      where: {
        id: toBigIntId(groupId),
        owner_user_id: toBigIntId(userId),
      },
    });

    if (!group) {
      throw httpError("Group not found", 404, "NOT_FOUND");
    }

    const member = await prisma.group_members.findFirst({
      where: {
        id: toBigIntId(memberId),
        group_id: toBigIntId(groupId),
      },
    });

    if (!member) {
      throw httpError("Group member not found", 404, "NOT_FOUND");
    }

    const updatedMember = await prisma.group_members.update({
      where: { id: toBigIntId(memberId) },
      data: {
        ...(payload.role ? { role: String(payload.role) as "owner" | "admin" | "member" | "manager" | "employee" } : {}),
        ...(payload.spendingLimit !== undefined ? { spending_limit: toNumber(payload.spendingLimit) } : {}),
        ...(payload.status ? { status: String(payload.status) } : {}),
      },
      include: {
        user: true,
      },
    });

    return serializeData(updatedMember);
  },

  removeGroupMember: async (user: TAuthUser, groupId: number, memberId: number) => {
    const userId = getUserId(user);
    const group = await prisma.groups.findFirst({
      where: {
        id: toBigIntId(groupId),
        owner_user_id: toBigIntId(userId),
      },
    });

    if (!group) {
      throw httpError("Group not found", 404, "NOT_FOUND");
    }

    await prisma.group_members.delete({
      where: { id: toBigIntId(memberId) },
    });
  },

  createSharedBudget: async (user: TAuthUser, groupId: number, payload: Record<string, unknown>) => {
    const userId = getUserId(user);
    const group = await prisma.groups.findFirst({
      where: {
        id: toBigIntId(groupId),
        owner_user_id: toBigIntId(userId),
      },
    });

    if (!group) {
      throw httpError("Group not found", 404, "NOT_FOUND");
    }

    const sharedBudget = await prisma.shared_budgets.create({
      data: {
        group_id: toBigIntId(groupId),
        title: String(payload.title),
        amount: toNumber(payload.amount),
        start_date: toDate(payload.startDate as string),
        end_date: toDate(payload.endDate as string),
        alert_percentage: Number(payload.alertPercentage || 80),
      },
    });

    return serializeData(sharedBudget);
  },

  updateSharedBudget: async (user: TAuthUser, sharedBudgetId: number, payload: Record<string, unknown>) => {
    const userId = getUserId(user);
    const sharedBudget = await prisma.shared_budgets.findFirst({
      where: {
        id: toBigIntId(sharedBudgetId),
        group: {
          owner_user_id: toBigIntId(userId),
        },
      },
    });

    if (!sharedBudget) {
      throw httpError("Shared budget not found", 404, "NOT_FOUND");
    }

    const updated = await prisma.shared_budgets.update({
      where: { id: toBigIntId(sharedBudgetId) },
      data: {
        ...(payload.title ? { title: String(payload.title) } : {}),
        ...(payload.amount !== undefined ? { amount: toNumber(payload.amount) } : {}),
        ...(payload.startDate ? { start_date: toDate(payload.startDate as string) } : {}),
        ...(payload.endDate ? { end_date: toDate(payload.endDate as string) } : {}),
        ...(payload.alertPercentage !== undefined ? { alert_percentage: Number(payload.alertPercentage) } : {}),
        ...(payload.status ? { status: String(payload.status) } : {}),
      },
    });

    return serializeData(updated);
  },

  createSplitExpense: async (user: TAuthUser, payload: Record<string, unknown>) => {
    const userId = getUserId(user);
    const groupId = Number(payload.groupId);
    const group = await prisma.groups.findFirst({
      where: {
        id: toBigIntId(groupId),
        OR: [
          { owner_user_id: toBigIntId(userId) },
          {
            members: {
              some: {
                user_id: toBigIntId(userId),
              },
            },
          },
        ],
      },
    });

    if (!group) {
      throw httpError("Group not found", 404, "NOT_FOUND");
    }

    const sourceTransaction = await getScopedTransaction(userId, Number(payload.transactionId));
    const members = Array.isArray(payload.members) ? payload.members : [];
    const shareTotal = members.reduce(
      (sum, member) => sum + toNumber((member as Record<string, unknown>).shareAmount),
      0,
    );

    if (Math.abs(shareTotal - toNumber(payload.totalAmount)) > 0.01) {
      throw httpError("Split expense member shares must equal total amount.", 400, "INVALID_SPLIT");
    }

    const splitExpense = await prisma.split_expenses.create({
      data: {
        transaction_id: toBigIntId(Number(payload.transactionId)),
        group_id: toBigIntId(groupId),
        paid_by_user_id: toBigIntId(Number(payload.paidByUserId)),
        total_amount: toNumber(payload.totalAmount),
        members: {
          create: members.map((member) => ({
            user_id: toBigIntId(Number((member as Record<string, unknown>).userId)),
            share_amount: toNumber((member as Record<string, unknown>).shareAmount),
            paid_status: String((member as Record<string, unknown>).paidStatus || "unpaid") as "paid" | "unpaid",
          })),
        },
      },
      include: {
        transaction: true,
        group: true,
        paid_by_user: true,
        members: {
          include: {
            user: true,
          },
        },
      },
    });

    await createUsageEvent(toBigIntId(userId), "split_expense_created", "split_expense", splitExpense.id, {
      transactionId: Number(sourceTransaction.id),
    });

    return serializeData(splitExpense);
  },

  listSplitExpenses: async (user: TAuthUser) => {
    const userId = getUserId(user);
    return serializeData(
      await prisma.split_expenses.findMany({
        where: {
          OR: [
            {
              paid_by_user_id: toBigIntId(userId),
            },
            {
              members: {
                some: {
                  user_id: toBigIntId(userId),
                },
              },
            },
          ],
        },
        include: {
          transaction: true,
          group: true,
          paid_by_user: true,
          members: {
            include: {
              user: true,
            },
          },
        },
        orderBy: {
          created_at: "desc",
        },
      }),
    );
  },

  getGroupReport: async (user: TAuthUser, groupId: number) => {
    const userId = getUserId(user);
    const group = await prisma.groups.findFirst({
      where: {
        id: toBigIntId(groupId),
        OR: [
          { owner_user_id: toBigIntId(userId) },
          { members: { some: { user_id: toBigIntId(userId) } } },
        ],
      },
      include: {
        currency: true,
        members: {
          include: {
            user: true,
          },
        },
        split_expenses: {
          include: {
            paid_by_user: true,
            members: {
              include: {
                user: true,
              },
            },
          },
        },
      },
    });

    if (!group) {
      throw httpError("Group not found", 404, "NOT_FOUND");
    }

    const totalSpent = group.split_expenses.reduce((sum, item) => sum + Number(item.total_amount), 0);
    const paidBySummary = group.split_expenses.reduce<Record<string, number>>((accumulator, item) => {
      const key = item.paid_by_user.name;
      accumulator[key] = (accumulator[key] || 0) + Number(item.total_amount);
      return accumulator;
    }, {});

    return serializeData({
      group,
      totalSpent: Number(totalSpent.toFixed(2)),
      paidBySummary: Object.entries(paidBySummary).map(([memberName, amount]) => ({
        memberName,
        amount: Number(amount.toFixed(2)),
      })),
    });
  },

  listSubscriptions: async (user: TAuthUser) => {
    const userId = getUserId(user);
    return serializeData(
      await prisma.user_subscriptions.findMany({
        where: {
          user_id: toBigIntId(userId),
        },
        include: {
          plan: true,
          coupon: true,
          payments: true,
        },
        orderBy: {
          created_at: "desc",
        },
      }),
    );
  },

  getCurrentSubscription: async (user: TAuthUser) => {
    const userId = getUserId(user);
    return serializeData(
      await prisma.user_subscriptions.findFirst({
        where: {
          user_id: toBigIntId(userId),
          status: "active",
        },
        include: {
          plan: true,
          coupon: true,
          payments: true,
        },
        orderBy: {
          created_at: "desc",
        },
      }),
    );
  },

  createSubscription: async (user: TAuthUser, payload: Record<string, unknown>) => {
    const userId = getUserId(user);
    const plan = await prisma.plans.findUnique({
      where: {
        id: toBigIntId(Number(payload.planId)),
      },
    });

    if (!plan) {
      throw httpError("Plan not found", 404, "NOT_FOUND");
    }

    let coupon = null;
    let amountPaid = Number(plan.price);

    if (payload.couponCode) {
      coupon = await prisma.coupons.findFirst({
        where: {
          code: String(payload.couponCode).toUpperCase(),
          status: "active",
        },
      });

      if (!coupon) {
        throw httpError("Coupon not found or inactive", 404, "NOT_FOUND");
      }

      if (coupon.discount_type === "percentage") {
        amountPaid -= amountPaid * (Number(coupon.discount_value) / 100);
      } else {
        amountPaid -= Number(coupon.discount_value);
      }

      if (coupon.max_discount_amount) {
        amountPaid = Math.max(Number(plan.price) - Number(coupon.max_discount_amount), amountPaid);
      }

      amountPaid = Math.max(amountPaid, 0);
    }

    const startDate = payload.startDate ? toDate(payload.startDate as string) : new Date();
    const endDate =
      payload.endDate
        ? toDate(payload.endDate as string)
        : plan.billing_cycle === "yearly"
          ? new Date(startDate.getFullYear() + 1, startDate.getMonth(), startDate.getDate())
          : new Date(startDate.getFullYear(), startDate.getMonth() + 1, startDate.getDate());

    const subscription = await prisma.user_subscriptions.create({
      data: {
        user_id: toBigIntId(userId),
        plan_id: plan.id,
        coupon_id: coupon?.id,
        start_date: startDate,
        end_date: endDate,
        status: "active",
        payment_status: amountPaid > 0 ? "paid" : "paid",
        auto_renew: Boolean(payload.autoRenew),
        amount_paid: amountPaid,
        payments: {
          create: {
            amount: amountPaid,
            payment_gateway: String(payload.paymentGateway || "manual"),
            payment_status: "paid",
            paid_at: new Date(),
          },
        },
      },
      include: {
        plan: true,
        coupon: true,
        payments: true,
      },
    });

    if (coupon) {
      await prisma.coupons.update({
        where: { id: coupon.id },
        data: {
          used_count: {
            increment: 1,
          },
        },
      });
    }

    return serializeData(subscription);
  },

  listNotifications: async (user: TAuthUser) => {
    const userId = getUserId(user);
    return serializeData(
      await prisma.expense_notifications.findMany({
        where: {
          user_id: toBigIntId(userId),
        },
        orderBy: {
          created_at: "desc",
        },
      }),
    );
  },

  markNotificationRead: async (user: TAuthUser, notificationId: number) => {
    const userId = getUserId(user);
    const notification = await prisma.expense_notifications.findFirst({
      where: {
        id: toBigIntId(notificationId),
        user_id: toBigIntId(userId),
      },
    });

    if (!notification) {
      throw httpError("Notification not found", 404, "NOT_FOUND");
    }

    return serializeData(
      await prisma.expense_notifications.update({
        where: {
          id: toBigIntId(notificationId),
        },
        data: {
          is_read: true,
        },
      }),
    );
  },

  listSupportTickets: async (user: TAuthUser) => {
    const userId = getUserId(user);
    const where = isAdminRole(user.role)
      ? {}
      : {
          user_id: toBigIntId(userId),
        };

    return serializeData(
      await prisma.support_tickets.findMany({
        where,
        include: {
          user: true,
          assigned_admin: true,
        },
        orderBy: {
          created_at: "desc",
        },
      }),
    );
  },

  createSupportTicket: async (user: TAuthUser, payload: Record<string, unknown>) => {
    const userId = getUserId(user);
    const ticket = await prisma.support_tickets.create({
      data: {
        user_id: toBigIntId(userId),
        subject: String(payload.subject),
        message: String(payload.message),
        priority: String(payload.priority || "medium") as "low" | "medium" | "high" | "urgent",
      },
      include: {
        user: true,
        assigned_admin: true,
      },
    });

    await createNotification(
      toBigIntId(userId),
      "Support ticket created",
      `Ticket "${ticket.subject}" has been opened.`,
      "support_ticket",
      "support_ticket",
      ticket.id,
    );

    return serializeData(ticket);
  },

  updateSupportTicket: async (ticketId: number, payload: Record<string, unknown>) => {
    const ticket = await prisma.support_tickets.findUnique({
      where: {
        id: toBigIntId(ticketId),
      },
    });

    if (!ticket) {
      throw httpError("Support ticket not found", 404, "NOT_FOUND");
    }

    const updatedTicket = await prisma.support_tickets.update({
      where: {
        id: toBigIntId(ticketId),
      },
      data: {
        ...(payload.assignedAdminId !== undefined
          ? { assigned_admin_id: toOptionalBigIntId(payload.assignedAdminId as number | null) ?? null }
          : {}),
        ...(payload.status ? { status: String(payload.status) as "open" | "in_progress" | "resolved" | "closed" } : {}),
        ...(payload.priority ? { priority: String(payload.priority) as "low" | "medium" | "high" | "urgent" } : {}),
        ...(payload.resolutionNote !== undefined
          ? { resolution_note: payload.resolutionNote ? String(payload.resolutionNote) : null }
          : {}),
      },
      include: {
        user: true,
        assigned_admin: true,
      },
    });

    return serializeData(updatedTicket);
  },

  getDashboard: async (user: TAuthUser) => {
    const userId = getUserId(user);
    const todayStart = startOfDay();
    const todayEnd = endOfDay();
    const currentMonth = getMonthRange();

    await refreshAllUserBudgets(toBigIntId(userId));

    const [allTransactions, monthlyTransactions, todayTransactions, budgets, savingGoals, upcomingBills] = await Promise.all([
      prisma.expense_transactions.findMany({
        where: {
          user_id: toBigIntId(userId),
        },
        include: {
          category: true,
          payment_method: true,
          wallet: {
            include: {
              currency: true,
            },
          },
        },
      }),
      getTransactionsForRange(userId, currentMonth.start, currentMonth.end),
      getTransactionsForRange(userId, todayStart, todayEnd),
      prisma.budgets.findMany({
        where: {
          user_id: toBigIntId(userId),
          status: "active",
        },
        include: {
          category: true,
        },
      }),
      prisma.saving_goals.findMany({
        where: {
          user_id: toBigIntId(userId),
        },
      }),
      prisma.bill_reminders.findMany({
        where: {
          user_id: toBigIntId(userId),
          due_date: {
            gte: todayStart,
            lte: new Date(todayEnd.getTime() + 14 * 24 * 60 * 60 * 1000),
          },
          is_paid: false,
        },
        orderBy: {
          due_date: "asc",
        },
      }),
    ]);

    const overall = buildOverviewMetrics(allTransactions);
    const todaySummary = buildOverviewMetrics(todayTransactions);

    const monthlyTrend = Array.from({ length: 6 }).map((_, index) => {
      const baseDate = new Date(currentMonth.year, currentMonth.month - 1 - index, 1);
      const label = `${baseDate.getFullYear()}-${String(baseDate.getMonth() + 1).padStart(2, "0")}`;
      const monthlyItems = allTransactions.filter((item) => {
        const itemDate = new Date(item.transaction_date);
        return itemDate.getFullYear() === baseDate.getFullYear() && itemDate.getMonth() === baseDate.getMonth();
      });
      const metrics = buildOverviewMetrics(monthlyItems as Awaited<ReturnType<typeof getTransactionsForRange>>);
      return {
        month: label,
        income: Number(metrics.totalIncome.toFixed(2)),
        expense: Number(metrics.totalExpense.toFixed(2)),
      };
    }).reverse();

    const categoryWiseChart = monthlyTransactions
      .filter((item) => item.transaction_type === "expense")
      .reduce<Record<string, number>>((accumulator, item) => {
        const key = item.category?.name || "Uncategorized";
        accumulator[key] = (accumulator[key] || 0) + Number(item.amount);
        return accumulator;
      }, {});

    const categoryRows = Object.entries(categoryWiseChart)
      .map(([category, amount]) => ({
        category,
        amount: Number(amount.toFixed(2)),
      }))
      .sort((a, b) => b.amount - a.amount);

    const highestSpendingCategory = categoryRows[0] || null;
    const budgetRemaining = budgets.map((budget) => ({
      id: Number(budget.id),
      title: budget.title || budget.category?.name || "Budget",
      amount: Number(budget.amount),
      spent: Number(budget.spent_amount),
      remaining: Number((Number(budget.amount) - Number(budget.spent_amount)).toFixed(2)),
      utilization: Number(((Number(budget.spent_amount) / Number(budget.amount || 1)) * 100).toFixed(2)),
    }));

    const savingsProgress = savingGoals.map((goal) => ({
      id: Number(goal.id),
      title: goal.title,
      targetAmount: Number(goal.target_amount),
      currentAmount: Number(goal.current_amount),
      progressPercent: Number(((Number(goal.current_amount) / Number(goal.target_amount || 1)) * 100).toFixed(2)),
    }));

    return serializeData({
      totals: {
        income: Number(overall.totalIncome.toFixed(2)),
        expense: Number(overall.totalExpense.toFixed(2)),
        balance: Number((overall.totalIncome - overall.totalExpense).toFixed(2)),
      },
      todaySummary: {
        income: Number(todaySummary.totalIncome.toFixed(2)),
        expense: Number(todaySummary.totalExpense.toFixed(2)),
        balance: Number((todaySummary.totalIncome - todaySummary.totalExpense).toFixed(2)),
      },
      monthlySpendingTrend: monthlyTrend,
      categoryWiseChart: categoryRows,
      highestSpendingCategory,
      budgetRemaining,
      savingsProgress,
      upcomingBills: upcomingBills.map((bill) => ({
        id: Number(bill.id),
        title: bill.title,
        amount: Number(bill.amount),
        dueDate: bill.due_date,
        status: bill.status,
      })),
      recentTransactions: serializeData(monthlyTransactions.slice(0, 5)),
    });
  },

  getSummaryReport: async (user: TAuthUser, query: TQuery) => {
    const userId = getUserId(user);
    const range = getQueryDateRange(query);
    const transactions = await getTransactionsForRange(userId, range.start, range.end);
    const metrics = buildOverviewMetrics(transactions);

    return serializeData({
      period: {
        startDate: range.start,
        endDate: range.end,
      },
      income: Number(metrics.totalIncome.toFixed(2)),
      expense: Number(metrics.totalExpense.toFixed(2)),
      balance: Number((metrics.totalIncome - metrics.totalExpense).toFixed(2)),
      transactionCount: transactions.length,
    });
  },

  getCategoryReport: async (user: TAuthUser, query: TQuery) => {
    const userId = getUserId(user);
    const range = getQueryDateRange(query);
    const transactions = await getTransactionsForRange(userId, range.start, range.end);
    const grouped = transactions
      .filter((item) => item.transaction_type === "expense")
      .reduce<Record<string, { total: number; count: number }>>((accumulator, item) => {
        const key = item.category?.name || "Uncategorized";
        if (!accumulator[key]) {
          accumulator[key] = { total: 0, count: 0 };
        }
        accumulator[key].total += Number(item.amount);
        accumulator[key].count += 1;
        return accumulator;
      }, {});

    return serializeData(
      Object.entries(grouped)
        .map(([category, value]) => ({
          category,
          totalAmount: Number(value.total.toFixed(2)),
          transactionCount: value.count,
          averageAmount: Number((value.total / value.count).toFixed(2)),
        }))
        .sort((a, b) => b.totalAmount - a.totalAmount),
    );
  },

  getMonthlyReport: async (user: TAuthUser, query: TQuery) => {
    const userId = getUserId(user);
    const { start, end, month, year } = getMonthRange(
      query.year ? Number(query.year) : undefined,
      query.month ? Number(query.month) : undefined,
    );
    const transactions = await getTransactionsForRange(userId, start, end);
    const summary = buildOverviewMetrics(transactions);

    return serializeData({
      month,
      year,
      summary: {
        income: Number(summary.totalIncome.toFixed(2)),
        expense: Number(summary.totalExpense.toFixed(2)),
        balance: Number((summary.totalIncome - summary.totalExpense).toFixed(2)),
      },
      categoryBreakdown: await ExpenseService.getCategoryReport(user, { startDate: start, endDate: end }),
      transactions,
    });
  },

  getYearlyReport: async (user: TAuthUser, query: TQuery) => {
    const userId = getUserId(user);
    const { start, end, year } = getYearRange(query.year ? Number(query.year) : undefined);
    const transactions = await getTransactionsForRange(userId, start, end);

    const grouped = Array.from({ length: 12 }).map((_, index) => {
      const currentMonthStart = new Date(year, index, 1, 0, 0, 0, 0);
      const currentMonthEnd = new Date(year, index + 1, 0, 23, 59, 59, 999);
      const monthlyItems = transactions.filter(
        (item) => item.transaction_date >= currentMonthStart && item.transaction_date <= currentMonthEnd,
      );
      const summary = buildOverviewMetrics(monthlyItems as Awaited<ReturnType<typeof getTransactionsForRange>>);
      return {
        month: index + 1,
        income: Number(summary.totalIncome.toFixed(2)),
        expense: Number(summary.totalExpense.toFixed(2)),
        balance: Number((summary.totalIncome - summary.totalExpense).toFixed(2)),
      };
    });

    return serializeData({
      year,
      monthlyBreakdown: grouped,
    });
  },

  getPaymentMethodReport: async (user: TAuthUser, query: TQuery) => {
    const userId = getUserId(user);
    const range = getQueryDateRange(query);
    const transactions = await getTransactionsForRange(userId, range.start, range.end);

    const grouped = transactions.reduce<Record<string, number>>((accumulator, item) => {
      const key = item.payment_method?.name || "Unspecified";
      accumulator[key] = (accumulator[key] || 0) + Number(item.amount);
      return accumulator;
    }, {});

    return serializeData(
      Object.entries(grouped)
        .map(([paymentMethod, totalAmount]) => ({
          paymentMethod,
          totalAmount: Number(totalAmount.toFixed(2)),
        }))
        .sort((a, b) => b.totalAmount - a.totalAmount),
    );
  },

  getTaxReport: async (user: TAuthUser, query: TQuery) => {
    const userId = getUserId(user);
    const range = query.year ? getYearRange(Number(query.year)) : getQueryDateRange(query);
    const transactions = await prisma.expense_transactions.findMany({
      where: {
        user_id: toBigIntId(userId),
        is_tax_related: true,
        transaction_date: {
          gte: range.start,
          lte: range.end,
        },
      },
      include: {
        category: true,
        payment_method: true,
      },
      orderBy: {
        transaction_date: "desc",
      },
    });

    const totalAmount = transactions.reduce((sum, transaction) => sum + Number(transaction.amount), 0);

    return serializeData({
      totalTaxRelatedExpense: Number(totalAmount.toFixed(2)),
      transactions,
    });
  },

  getHealthScoreReport: async (user: TAuthUser, query: TQuery) => {
    return getHealthScore(getUserId(user), query.month ? Number(query.month) : undefined, query.year ? Number(query.year) : undefined);
  },

  getBudgetPlanner503020: async (user: TAuthUser, query: TQuery) => {
    const userId = getUserId(user);
    const { start, end } = getQueryDateRange(query);
    const transactions = await getTransactionsForRange(userId, start, end);
    const income = transactions
      .filter((item) => POSITIVE_TRANSACTION_TYPES.includes(item.transaction_type))
      .reduce((sum, item) => sum + Number(item.amount), 0);

    const actual = transactions
      .filter((item) => item.transaction_type === "expense")
      .reduce(
        (accumulator, item) => {
          const bucket = classifyBudgetBucket(item.category?.name);
          accumulator[bucket] += Number(item.amount);
          return accumulator;
        },
        { needs: 0, wants: 0, savings: 0 },
      );

    return serializeData({
      income: Number(income.toFixed(2)),
      recommended: {
        needs: Number((income * 0.5).toFixed(2)),
        wants: Number((income * 0.3).toFixed(2)),
        savings: Number((income * 0.2).toFixed(2)),
      },
      actual: {
        needs: Number(actual.needs.toFixed(2)),
        wants: Number(actual.wants.toFixed(2)),
        savings: Number(actual.savings.toFixed(2)),
      },
    });
  },

  exportReport: async (user: TAuthUser, query: TQuery) => {
    const type = String(query.type || "monthly");
    const format = String(query.format || "csv").toLowerCase();

    let rows: Record<string, unknown>[] = [];

    if (type === "category") {
      rows = (await ExpenseService.getCategoryReport(user, query)) as Record<string, unknown>[];
    } else if (type === "payment-method") {
      rows = (await ExpenseService.getPaymentMethodReport(user, query)) as Record<string, unknown>[];
    } else if (type === "tax") {
      const report = (await ExpenseService.getTaxReport(user, query)) as { transactions: Record<string, unknown>[] };
      rows = report.transactions;
    } else {
      const report = (await ExpenseService.getMonthlyReport(user, query)) as {
        transactions: Record<string, unknown>[];
      };
      rows = report.transactions;
    }

    const delimiter = format === "excel" ? "\t" : ",";
    const content =
      format === "pdf"
        ? rows.map((row) => JSON.stringify(row)).join("\n")
        : renderDelimitedContent(rows, delimiter);

    return {
      format,
      type,
      fileName: `expense-report-${type}.${format === "excel" ? "tsv" : format === "pdf" ? "txt" : "csv"}`,
      content,
      rowCount: rows.length,
    };
  },

  autoSuggestCategory: async (user: TAuthUser, payload: Record<string, unknown>) => {
    const category = await suggestCategory(
      getUserId(user),
      String(payload.description),
      payload.merchantName ? String(payload.merchantName) : undefined,
    );

    return serializeData({
      category,
      confidence: category ? 0.82 : 0.35,
    });
  },

  scanReceipt: async (user: TAuthUser, payload: Record<string, unknown>) => {
    const text = String(payload.ocrText);
    const amountMatch = text.match(/(?:total|amount|tk|bdt|\$)\s*[:\-]?\s*(\d+(?:\.\d{1,2})?)/i) || text.match(/(\d+(?:\.\d{1,2})?)/);
    const dateMatch = text.match(/(\d{4}[-/]\d{2}[-/]\d{2}|\d{2}[-/]\d{2}[-/]\d{4})/);
    const merchantMatch = text.split("\n").find((line) => line.trim().length > 3);
    const category = await suggestCategory(getUserId(user), text, merchantMatch?.trim());

    return serializeData({
      merchantName: merchantMatch?.trim() || null,
      amount: amountMatch ? Number(amountMatch[1]) : null,
      transactionDate: dateMatch ? new Date(dateMatch[1].replace(/\//g, "-")) : null,
      suggestedCategory: category,
      rawText: text,
    });
  },

  parseVoiceEntry: async (user: TAuthUser, payload: Record<string, unknown>) => {
    const transcript = String(payload.transcript);
    const amountMatch = transcript.match(/(\d+(?:\.\d{1,2})?)/);
    const paymentMethodMatch = transcript.match(/using\s+([a-zA-Z\s]+)/i);
    const category = await suggestCategory(getUserId(user), transcript);

    return serializeData({
      transcript,
      parsed: {
        amount: amountMatch ? Number(amountMatch[1]) : null,
        paymentMethodHint: paymentMethodMatch ? paymentMethodMatch[1].trim() : null,
        transactionType: transcript.toLowerCase().includes("income") ? "income" : "expense",
        suggestedCategory: category,
        transactionDate: transcript.toLowerCase().includes("today") ? new Date() : null,
      },
    });
  },

  getSpendingAnalysis: async (user: TAuthUser, query: TQuery) => {
    const userId = getUserId(user);
    const comparison = await generateMonthlyComparison(
      userId,
      query.month ? Number(query.month) : undefined,
      query.year ? Number(query.year) : undefined,
    );

    const averageDailySpend = Number(
      (comparison.current.totalExpense /
        new Date(comparison.current.year, comparison.current.month, 0).getDate()).toFixed(2),
    );

    return {
      ...comparison,
      averageDailySpend,
      overspending:
        comparison.previous.totalExpense > 0 &&
        comparison.current.totalExpense > comparison.previous.totalExpense,
    };
  },

  getFutureExpensePrediction: async (user: TAuthUser) => {
    const userId = getUserId(user);
    const monthlyAverages = await Promise.all(
      [0, 1, 2].map(async (offset) => {
        const targetMonth = new Date();
        targetMonth.setMonth(targetMonth.getMonth() - offset);
        const range = getMonthRange(targetMonth.getFullYear(), targetMonth.getMonth() + 1);
        const transactions = await getTransactionsForRange(userId, range.start, range.end);
        return buildOverviewMetrics(transactions).totalExpense;
      }),
    );

    const recurringTransactions = await prisma.recurring_transactions.findMany({
      where: {
        user_id: toBigIntId(userId),
        status: "active",
      },
    });

    const recurringMonthlyProjection = recurringTransactions.reduce((sum, item) => {
      if (item.frequency === "monthly") {
        return sum + Number(item.amount);
      }

      if (item.frequency === "weekly") {
        return sum + Number(item.amount) * 4;
      }

      if (item.frequency === "daily") {
        return sum + Number(item.amount) * 30;
      }

      if (item.frequency === "yearly") {
        return sum + Number(item.amount) / 12;
      }

      return sum;
    }, 0);

    const averageHistoricalExpense =
      monthlyAverages.reduce((sum, value) => sum + value, 0) / Math.max(monthlyAverages.length, 1);

    return {
      averageHistoricalExpense: Number(averageHistoricalExpense.toFixed(2)),
      recurringMonthlyProjection: Number(recurringMonthlyProjection.toFixed(2)),
      predictedNextMonthExpense: Number((averageHistoricalExpense * 0.7 + recurringMonthlyProjection * 0.3).toFixed(2)),
    };
  },

  getUnusualTransactions: async (user: TAuthUser, query: TQuery) => {
    const userId = getUserId(user);
    const range = getQueryDateRange(query);
    const transactions = (await getTransactionsForRange(userId, range.start, range.end)).filter(
      (item) => item.transaction_type === "expense",
    );
    const average = transactions.reduce((sum, item) => sum + Number(item.amount), 0) / Math.max(transactions.length, 1);

    return serializeData(
      transactions.filter((item) => Number(item.amount) >= average * 1.75).map((item) => ({
        ...serializeData(item),
        reason: `Expense is significantly higher than your average period spend (${average.toFixed(2)}).`,
      })),
    );
  },

  generateInsights: async (user: TAuthUser, query: TQuery) => {
    const userId = getUserId(user);
    const month = query.month ? Number(query.month) : undefined;
    const year = query.year ? Number(query.year) : undefined;
    const spendingAnalysis = await ExpenseService.getSpendingAnalysis(user, { month, year });
    const healthScore = await getHealthScore(userId, month, year);
    const prediction = await ExpenseService.getFutureExpensePrediction(user);

    const insightPayloads = [
      {
        insight_type: "overspending_alert",
        title: "Overspending alert",
        description: spendingAnalysis.overspending
          ? `Expenses increased from ${spendingAnalysis.previous.totalExpense.toFixed(2)} to ${spendingAnalysis.current.totalExpense.toFixed(2)}.`
          : "No overspending signal detected this month.",
        month: spendingAnalysis.current.month,
        year: spendingAnalysis.current.year,
        confidence_score: 0.86,
        metadata: spendingAnalysis,
      },
      {
        insight_type: "savings_suggestion",
        title: "Monthly saving suggestion",
        description:
          healthScore.score >= 70
            ? "You are maintaining a healthy savings pattern. Consider increasing your emergency fund target."
            : "Reduce discretionary spending categories to improve your monthly savings ratio.",
        month: spendingAnalysis.current.month,
        year: spendingAnalysis.current.year,
        confidence_score: 0.79,
        metadata: healthScore,
      },
      {
        insight_type: "future_expense_prediction",
        title: "Future expense prediction",
        description: `Estimated next month expense is ${prediction.predictedNextMonthExpense.toFixed(2)} based on recent patterns and recurring items.`,
        month: spendingAnalysis.current.month,
        year: spendingAnalysis.current.year,
        confidence_score: 0.74,
        metadata: prediction,
      },
    ];

    await prisma.ai_insights.createMany({
      data: insightPayloads.map((item) => ({
        user_id: toBigIntId(userId),
        ...item,
      })),
    });

    return serializeData(
      await prisma.ai_insights.findMany({
        where: {
          user_id: toBigIntId(userId),
        },
        orderBy: {
          created_at: "desc",
        },
        take: 10,
      }),
    );
  },

  listInsights: async (user: TAuthUser) => {
    const userId = getUserId(user);
    return serializeData(
      await prisma.ai_insights.findMany({
        where: {
          user_id: toBigIntId(userId),
        },
        orderBy: {
          created_at: "desc",
        },
      }),
    );
  },

  explainMonthlySpike: async (user: TAuthUser, query: TQuery) => {
    const comparison = await generateMonthlyComparison(
      getUserId(user),
      query.month ? Number(query.month) : undefined,
      query.year ? Number(query.year) : undefined,
    );

    const topReason = comparison.topCategoryIncreases[0];

    return {
      comparison,
      explanation: topReason
        ? `${topReason.category} increased by ${topReason.difference.toFixed(2)} compared with last month, which is the largest contributor to higher spending.`
        : "No meaningful spending increase was detected compared with last month.",
    };
  },

  chatAssistant: async (user: TAuthUser, payload: Record<string, unknown>) => {
    const question = String(payload.question).toLowerCase();

    if (question.includes("why") && question.includes("spend")) {
      return ExpenseService.explainMonthlySpike(user, payload);
    }

    if (question.includes("predict") || question.includes("next month")) {
      const prediction = await ExpenseService.getFutureExpensePrediction(user);
      return {
        answer: `Your projected next month expense is ${prediction.predictedNextMonthExpense.toFixed(2)}.`,
        data: prediction,
      };
    }

    if (question.includes("save") || question.includes("saving")) {
      const healthScore = await getHealthScore(
        getUserId(user),
        payload.month ? Number(payload.month) : undefined,
        payload.year ? Number(payload.year) : undefined,
      );
      return {
        answer:
          healthScore.score >= 70
            ? "Savings are in a healthy zone. Increasing your goal contributions would be a good next step."
            : "Savings are under pressure. Try trimming wants first and revisit category budgets.",
        data: healthScore,
      };
    }

    const dashboard = await ExpenseService.getDashboard(user);
    return {
      answer: `Current balance is ${dashboard.totals.balance.toFixed(2)}, with ${dashboard.todaySummary.expense.toFixed(2)} spent today.`,
      data: dashboard,
    };
  },

  listDepartments: async (user: TAuthUser) => {
    const userId = getUserId(user);
    const where = isAdminRole(user.role)
      ? {}
      : {
          owner_user_id: toBigIntId(userId),
        };

    return serializeData(
      await prisma.departments.findMany({
        where,
        include: {
          policies: true,
        },
        orderBy: {
          created_at: "desc",
        },
      }),
    );
  },

  createDepartment: async (user: TAuthUser, payload: Record<string, unknown>) => {
    const userId = getUserId(user);
    const department = await prisma.departments.create({
      data: {
        owner_user_id: toBigIntId(userId),
        name: String(payload.name),
        description: payload.description ? String(payload.description) : undefined,
        status: String(payload.status || "active"),
      },
    });

    return serializeData(department);
  },

  updateDepartment: async (user: TAuthUser, departmentId: number, payload: Record<string, unknown>) => {
    const userId = getUserId(user);
    const department = await prisma.departments.findFirst({
      where: {
        id: toBigIntId(departmentId),
        owner_user_id: toBigIntId(userId),
      },
    });

    if (!department) {
      throw httpError("Department not found", 404, "NOT_FOUND");
    }

    const updatedDepartment = await prisma.departments.update({
      where: { id: toBigIntId(departmentId) },
      data: {
        ...(payload.name ? { name: String(payload.name) } : {}),
        ...(payload.description !== undefined ? { description: payload.description ? String(payload.description) : null } : {}),
        ...(payload.status ? { status: String(payload.status) } : {}),
      },
    });

    return serializeData(updatedDepartment);
  },

  listPolicies: async (user: TAuthUser) => {
    const userId = getUserId(user);
    const where = isAdminRole(user.role)
      ? {}
      : {
          user_id: toBigIntId(userId),
        };

    return serializeData(
      await prisma.company_policies.findMany({
        where,
        include: {
          department: true,
          owner: true,
        },
        orderBy: {
          created_at: "desc",
        },
      }),
    );
  },

  createPolicy: async (user: TAuthUser, payload: Record<string, unknown>) => {
    const userId = getUserId(user);
    const policy = await prisma.company_policies.create({
      data: {
        user_id: toBigIntId(userId),
        department_id: toOptionalBigIntId(payload.departmentId as number),
        title: String(payload.title),
        description: String(payload.description),
        max_claim_amount: payload.maxClaimAmount !== undefined ? toNumber(payload.maxClaimAmount) : undefined,
        allowed_categories: payload.allowedCategories ? { ids: payload.allowedCategories } : undefined,
        requires_receipt_over:
          payload.requiresReceiptOver !== undefined ? toNumber(payload.requiresReceiptOver) : undefined,
        status: String(payload.status || "active") as "active" | "inactive" | "draft",
      },
      include: {
        department: true,
        owner: true,
      },
    });

    return serializeData(policy);
  },

  updatePolicy: async (user: TAuthUser, policyId: number, payload: Record<string, unknown>) => {
    const userId = getUserId(user);
    const policy = await prisma.company_policies.findFirst({
      where: {
        id: toBigIntId(policyId),
        user_id: toBigIntId(userId),
      },
    });

    if (!policy) {
      throw httpError("Policy not found", 404, "NOT_FOUND");
    }

    const updatedPolicy = await prisma.company_policies.update({
      where: { id: toBigIntId(policyId) },
      data: {
        ...(payload.departmentId !== undefined
          ? { department_id: toOptionalBigIntId(payload.departmentId as number | null) ?? null }
          : {}),
        ...(payload.title ? { title: String(payload.title) } : {}),
        ...(payload.description ? { description: String(payload.description) } : {}),
        ...(payload.maxClaimAmount !== undefined ? { max_claim_amount: toNumber(payload.maxClaimAmount) } : {}),
        ...(payload.allowedCategories ? { allowed_categories: { ids: payload.allowedCategories } } : {}),
        ...(payload.requiresReceiptOver !== undefined
          ? { requires_receipt_over: toNumber(payload.requiresReceiptOver) }
          : {}),
        ...(payload.status ? { status: String(payload.status) as "active" | "inactive" | "draft" } : {}),
      },
      include: {
        department: true,
        owner: true,
      },
    });

    return serializeData(updatedPolicy);
  },

  listExpenseClaims: async (user: TAuthUser) => {
    const userId = getUserId(user);
    const where = isManagerRole(user.role)
      ? {}
      : {
          user_id: toBigIntId(userId),
        };

    return serializeData(
      await prisma.expense_claims.findMany({
        where,
        include: {
          owner: true,
          manager: true,
          department: true,
          policy: true,
          source_transaction: true,
          category: true,
          currency: true,
          approvals: {
            include: {
              reviewer: true,
            },
          },
          reimbursements: true,
        },
        orderBy: {
          created_at: "desc",
        },
      }),
    );
  },

  createExpenseClaim: async (user: TAuthUser, payload: Record<string, unknown>) => {
    const userId = getUserId(user);

    const claim = await prisma.expense_claims.create({
      data: {
        user_id: toBigIntId(userId),
        manager_id: toOptionalBigIntId(payload.managerId as number),
        department_id: toOptionalBigIntId(payload.departmentId as number),
        policy_id: toOptionalBigIntId(payload.policyId as number),
        transaction_id: toOptionalBigIntId(payload.transactionId as number),
        category_id: toOptionalBigIntId(payload.categoryId as number),
        currency_id: toBigIntId(Number(payload.currencyId)),
        title: String(payload.title),
        description: payload.description ? String(payload.description) : undefined,
        amount: toNumber(payload.amount),
        reimbursable_amount:
          payload.reimbursableAmount !== undefined ? toNumber(payload.reimbursableAmount) : undefined,
        submitted_at: new Date(),
        status: "submitted",
      },
      include: {
        owner: true,
        manager: true,
        department: true,
        policy: true,
        category: true,
        currency: true,
      },
    });

    return serializeData(claim);
  },

  updateExpenseClaim: async (user: TAuthUser, claimId: number, payload: Record<string, unknown>) => {
    const userId = getUserId(user);
    const claim = await prisma.expense_claims.findFirst({
      where: {
        id: toBigIntId(claimId),
        OR: isManagerRole(user.role)
          ? [{ manager_id: toBigIntId(userId) }, { user_id: toBigIntId(userId) }]
          : [{ user_id: toBigIntId(userId) }],
      },
    });

    if (!claim) {
      throw httpError("Expense claim not found", 404, "NOT_FOUND");
    }

    const updatedClaim = await prisma.expense_claims.update({
      where: { id: toBigIntId(claimId) },
      data: {
        ...(payload.managerId !== undefined ? { manager_id: toOptionalBigIntId(payload.managerId as number | null) ?? null } : {}),
        ...(payload.departmentId !== undefined
          ? { department_id: toOptionalBigIntId(payload.departmentId as number | null) ?? null }
          : {}),
        ...(payload.policyId !== undefined ? { policy_id: toOptionalBigIntId(payload.policyId as number | null) ?? null } : {}),
        ...(payload.transactionId !== undefined
          ? { transaction_id: toOptionalBigIntId(payload.transactionId as number | null) ?? null }
          : {}),
        ...(payload.categoryId !== undefined ? { category_id: toOptionalBigIntId(payload.categoryId as number | null) ?? null } : {}),
        ...(payload.currencyId ? { currency_id: toBigIntId(Number(payload.currencyId)) } : {}),
        ...(payload.title ? { title: String(payload.title) } : {}),
        ...(payload.description !== undefined ? { description: payload.description ? String(payload.description) : null } : {}),
        ...(payload.amount !== undefined ? { amount: toNumber(payload.amount) } : {}),
        ...(payload.reimbursableAmount !== undefined ? { reimbursable_amount: toNumber(payload.reimbursableAmount) } : {}),
        ...(payload.status ? { status: String(payload.status) as "submitted" | "under_review" | "approved" | "rejected" | "reimbursed" } : {}),
        ...(payload.reimbursementStatus
          ? { reimbursement_status: String(payload.reimbursementStatus) as "pending" | "processing" | "paid" | "rejected" }
          : {}),
        ...(payload.receiptVerified !== undefined ? { receipt_verified: Boolean(payload.receiptVerified) } : {}),
      },
      include: {
        owner: true,
        manager: true,
        department: true,
        policy: true,
        source_transaction: true,
        category: true,
        currency: true,
        approvals: true,
        reimbursements: true,
      },
    });

    return serializeData(updatedClaim);
  },

  reviewExpenseClaim: async (user: TAuthUser, claimId: number, payload: Record<string, unknown>) => {
    const userId = getUserId(user);
    const claim = await prisma.expense_claims.findUnique({
      where: {
        id: toBigIntId(claimId),
      },
    });

    if (!claim) {
      throw httpError("Expense claim not found", 404, "NOT_FOUND");
    }

    if (!isManagerRole(user.role) && Number(claim.manager_id) !== userId) {
      throw httpError("Only managers or admins can review this claim.", 403, "FORBIDDEN");
    }

    await prisma.claim_approvals.create({
      data: {
        expense_claim_id: toBigIntId(claimId),
        reviewer_user_id: toBigIntId(userId),
        action: String(payload.action) as "approve" | "reject" | "request_changes",
        comment: payload.comment ? String(payload.comment) : undefined,
      },
    });

    const nextStatus =
      payload.action === "approve"
        ? "approved"
        : payload.action === "reject"
          ? "rejected"
          : "under_review";

    const updatedClaim = await prisma.expense_claims.update({
      where: {
        id: toBigIntId(claimId),
      },
      data: {
        status: nextStatus as "submitted" | "under_review" | "approved" | "rejected" | "reimbursed",
        approved_at: payload.action === "approve" ? new Date() : null,
      },
      include: {
        owner: true,
        manager: true,
        department: true,
        policy: true,
        source_transaction: true,
        category: true,
        currency: true,
        approvals: {
          include: {
            reviewer: true,
          },
        },
        reimbursements: true,
      },
    });

    return serializeData(updatedClaim);
  },

  reimburseExpenseClaim: async (user: TAuthUser, claimId: number, payload: Record<string, unknown>) => {
    const userId = getUserId(user);
    const claim = await prisma.expense_claims.findUnique({
      where: {
        id: toBigIntId(claimId),
      },
    });

    if (!claim) {
      throw httpError("Expense claim not found", 404, "NOT_FOUND");
    }

    if (!isManagerRole(user.role)) {
      throw httpError("Only managers or admins can reimburse claims.", 403, "FORBIDDEN");
    }

    const reimbursement = await prisma.reimbursements.create({
      data: {
        expense_claim_id: toBigIntId(claimId),
        processed_by_user_id: toBigIntId(userId),
        amount: toNumber(payload.amount),
        method: String(payload.method),
        reference: payload.reference ? String(payload.reference) : undefined,
        status: String(payload.status || "paid") as "pending" | "processing" | "paid" | "rejected",
        processed_at: toOptionalDate(payload.processedAt as string) || new Date(),
      },
    });

    await prisma.expense_claims.update({
      where: { id: toBigIntId(claimId) },
      data: {
        reimbursement_status: reimbursement.status,
        status: reimbursement.status === "paid" ? "reimbursed" : claim.status,
      },
    });

    return serializeData(reimbursement);
  },

  listReimbursements: async (user: TAuthUser) => {
    const userId = getUserId(user);
    const where = isManagerRole(user.role)
      ? {}
      : {
          expense_claim: {
            user_id: toBigIntId(userId),
          },
        };

    return serializeData(
      await prisma.reimbursements.findMany({
        where,
        include: {
          expense_claim: true,
          processed_by: true,
        },
        orderBy: {
          created_at: "desc",
        },
      }),
    );
  },

  listIntegrations: async (user: TAuthUser) => {
    const userId = getUserId(user);
    return serializeData(
      await prisma.accounting_integrations.findMany({
        where: {
          user_id: toBigIntId(userId),
        },
        orderBy: {
          created_at: "desc",
        },
      }),
    );
  },

  createIntegration: async (user: TAuthUser, payload: Record<string, unknown>) => {
    const userId = getUserId(user);
    const integration = await prisma.accounting_integrations.create({
      data: {
        user_id: toBigIntId(userId),
        provider: String(payload.provider),
        status: String(payload.status || "connected") as "connected" | "disconnected" | "error",
        config: asJsonValue(payload.config),
        last_sync_at: toOptionalDate(payload.lastSyncAt as string),
      },
    });

    return serializeData(integration);
  },

  updateIntegration: async (user: TAuthUser, integrationId: number, payload: Record<string, unknown>) => {
    const userId = getUserId(user);
    const integration = await prisma.accounting_integrations.findFirst({
      where: {
        id: toBigIntId(integrationId),
        user_id: toBigIntId(userId),
      },
    });

    if (!integration) {
      throw httpError("Integration not found", 404, "NOT_FOUND");
    }

    const updated = await prisma.accounting_integrations.update({
      where: {
        id: toBigIntId(integrationId),
      },
      data: {
        ...(payload.provider ? { provider: String(payload.provider) } : {}),
        ...(payload.status ? { status: String(payload.status) as "connected" | "disconnected" | "error" } : {}),
        ...(payload.config !== undefined ? { config: asJsonValue(payload.config) } : {}),
        ...(payload.lastSyncAt !== undefined ? { last_sync_at: toOptionalDate(payload.lastSyncAt as string) ?? null } : {}),
      },
    });

    return serializeData(updated);
  },

  getAdminDashboard: async () => {
    const [userCount, subscriptionCount, openTickets, pendingClaims, payments, planBreakdown] = await Promise.all([
      prisma.users.count(),
      prisma.user_subscriptions.count({
        where: {
          status: "active",
        },
      }),
      prisma.support_tickets.count({
        where: {
          status: {
            in: ["open", "in_progress"],
          },
        },
      }),
      prisma.expense_claims.count({
        where: {
          status: {
            in: ["submitted", "under_review"],
          },
        },
      }),
      prisma.subscription_payments.findMany({
        where: {
          payment_status: "paid",
        },
      }),
      prisma.user_subscriptions.groupBy({
        by: ["plan_id"],
        _count: {
          _all: true,
        },
      }),
    ]);

    const revenue = payments.reduce((sum, payment) => sum + Number(payment.amount), 0);
    const plans = await prisma.plans.findMany();
    const planNameMap = new Map(plans.map((plan) => [String(plan.id), plan.name]));

    return serializeData({
      totalUsers: userCount,
      activeSubscriptions: subscriptionCount,
      openSupportTickets: openTickets,
      pendingExpenseClaims: pendingClaims,
      totalRevenue: Number(revenue.toFixed(2)),
      planBreakdown: planBreakdown.map((item) => ({
        planId: Number(item.plan_id),
        planName: planNameMap.get(String(item.plan_id)) || "Unknown",
        userCount: item._count._all,
      })),
    });
  },

  getAdminUsers: async (query: TQuery) => {
    const { page, limit, skip } = getPagination(query);
    const where = query.search
      ? {
          OR: [
            {
              name: {
                contains: String(query.search),
              },
            },
            {
              email: {
                contains: String(query.search),
              },
            },
          ],
        }
      : {};

    const [users, total] = await Promise.all([
      prisma.users.findMany({
        where,
        skip,
        take: limit,
        orderBy: {
          created_at: "desc",
        },
      }),
      prisma.users.count({ where }),
    ]);

    return {
      meta: buildMeta(page, limit, total),
      data: serializeData(users),
    };
  },

  getAdminAnalytics: async () => {
    const [events, subscriptions, payments] = await Promise.all([
      prisma.usage_events.groupBy({
        by: ["event_type"],
        _count: {
          _all: true,
        },
      }),
      prisma.user_subscriptions.findMany({
        include: {
          plan: true,
        },
      }),
      prisma.subscription_payments.findMany({
        where: {
          payment_status: "paid",
        },
      }),
    ]);

    const mrr = subscriptions
      .filter((subscription) => subscription.status === "active")
      .reduce((sum, subscription) => sum + Number(subscription.amount_paid), 0);

    return serializeData({
      usageEvents: events.map((event) => ({
        eventType: event.event_type,
        count: event._count._all,
      })),
      activePlanDistribution: subscriptions
        .filter((subscription) => subscription.status === "active")
        .reduce<Record<string, number>>((accumulator, subscription) => {
          const key = subscription.plan.name;
          accumulator[key] = (accumulator[key] || 0) + 1;
          return accumulator;
        }, {}),
      monthlyRecurringRevenue: Number(mrr.toFixed(2)),
      lifetimeRevenue: Number(
        payments.reduce((sum, payment) => sum + Number(payment.amount), 0).toFixed(2),
      ),
    });
  },

  getAdminPayments: async () => {
    return serializeData(
      await prisma.subscription_payments.findMany({
        include: {
          subscription: {
            include: {
              user: true,
              plan: true,
            },
          },
        },
        orderBy: {
          created_at: "desc",
        },
      }),
    );
  },
};

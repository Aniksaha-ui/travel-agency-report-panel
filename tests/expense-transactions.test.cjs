const assert = require("node:assert/strict");

const { Decimal } = require("@prisma/client/runtime/library");
const { ExpenseValidation } = require("../dist/modules/expense/expense.validation.js");
const { ExpenseService } = require("../dist/modules/expense/expense.service.js");
const { prisma } = require("../dist/prisma/prisma.client.js");
const serializeData = require("../dist/utils/serializeData.js").default;
const sendResponse = require("../dist/utils/sendResponse.js").default;

const snapshotPrisma = () => ({
  expenseTransactionsFindFirst: prisma.expense_transactions.findFirst,
  expenseTransactionsFindMany: prisma.expense_transactions.findMany,
  expenseTransactionsFindUnique: prisma.expense_transactions.findUnique,
  expenseTransactionsCount: prisma.expense_transactions.count,
  walletsFindUnique: prisma.wallets.findUnique,
  walletsUpdate: prisma.wallets.update,
  budgetsFindMany: prisma.budgets.findMany,
  transaction: prisma.$transaction,
});

const restorePrisma = (snapshot) => {
  prisma.expense_transactions.findFirst = snapshot.expenseTransactionsFindFirst;
  prisma.expense_transactions.findMany = snapshot.expenseTransactionsFindMany;
  prisma.expense_transactions.findUnique = snapshot.expenseTransactionsFindUnique;
  prisma.expense_transactions.count = snapshot.expenseTransactionsCount;
  prisma.wallets.findUnique = snapshot.walletsFindUnique;
  prisma.wallets.update = snapshot.walletsUpdate;
  prisma.budgets.findMany = snapshot.budgetsFindMany;
  prisma.$transaction = snapshot.transaction;
};

const assertTransactionValidationNormalizesFormPayloads = () => {
  const parsed = ExpenseValidation.updateTransactionValidationSchema.parse({
    body: {
      wallet_id: "12",
      category_id: "",
      payment_method_id: "0",
      currency_id: "0",
      transaction_type: "expense",
      amount: "900.5",
      converted_amount: "",
      exchange_rate: "",
      transaction_date: "2026-05-10",
      due_date: "",
      note: "Updated grocery trip",
      is_recurring: "false",
      is_tax_related: "true",
      tag_ids: ["1", "3"],
    },
  });

  assert.deepStrictEqual(parsed.body, {
    amount: 900.5,
    note: "Updated grocery trip",
    walletId: 12,
    categoryId: null,
    paymentMethodId: null,
    currencyId: undefined,
    transactionType: "expense",
    convertedAmount: null,
    exchangeRate: null,
    transactionDate: "2026-05-10",
    dueDate: null,
    merchantName: undefined,
    isRecurring: false,
    isTaxRelated: true,
    receiptScanStatus: undefined,
    tagIds: [1, 3],
  });
};

const assertTransactionValidationRejectsInvalidOptionalFields = () => {
  const parsed = ExpenseValidation.updateTransactionValidationSchema.safeParse({
    body: {
      categoryId: "-1",
      convertedAmount: "-50",
    },
  });

  assert.equal(parsed.success, false);
  assert.deepStrictEqual(
    parsed.error.issues.map((issue) => issue.path.join(".")),
    ["body.categoryId", "body.convertedAmount"],
  );
};

const assertTransactionListUsesFormFriendlyFields = async () => {
  const snapshot = snapshotPrisma();

  try {
    prisma.expense_transactions.findMany = async () => [
      {
        id: 9n,
        user_id: 1n,
        wallet_id: 12n,
        category_id: 4n,
        payment_method_id: 3n,
        currency_id: 1n,
        transaction_type: "expense",
        amount: 900.5,
        converted_amount: null,
        exchange_rate: null,
        transaction_date: new Date("2026-05-10T09:30:00.000Z"),
        due_date: null,
        note: "Updated grocery trip",
        merchant_name: "Agora",
        location: "Dhaka",
        status: "posted",
        is_recurring: false,
        is_tax_related: true,
        receipt_scan_status: null,
        created_at: new Date("2026-05-10T09:31:00.000Z"),
        updated_at: new Date("2026-05-10T09:32:00.000Z"),
        wallet: {
          id: 12n,
          user_id: 1n,
          name: "Main Wallet",
          type: "cash",
          initial_balance: 5000,
          current_balance: 4100,
          currency_id: 1n,
          status: "active",
          created_at: new Date("2026-05-01T00:00:00.000Z"),
          updated_at: new Date("2026-05-10T09:32:00.000Z"),
          currency: {
            id: 1n,
            code: "BDT",
            name: "Bangladeshi Taka",
            symbol: "Tk",
            decimal_places: 2,
            is_active: true,
            created_at: new Date("2026-01-01T00:00:00.000Z"),
            updated_at: new Date("2026-01-01T00:00:00.000Z"),
          },
        },
        category: {
          id: 4n,
          user_id: 1n,
          name: "Groceries",
          slug: "groceries",
          type: "expense",
          icon: "shopping-cart",
          color: "#ca6f1e",
          parent_id: null,
          is_tax_deductible: false,
          status: "active",
          created_at: new Date("2026-01-01T00:00:00.000Z"),
          updated_at: new Date("2026-01-01T00:00:00.000Z"),
        },
        payment_method: {
          id: 3n,
          user_id: 1n,
          name: "Cash",
          type: "cash",
          provider: null,
          status: "active",
          created_at: new Date("2026-01-01T00:00:00.000Z"),
          updated_at: new Date("2026-01-01T00:00:00.000Z"),
        },
        currency: {
          id: 1n,
          code: "BDT",
          name: "Bangladeshi Taka",
          symbol: "Tk",
          decimal_places: 2,
          is_active: true,
          created_at: new Date("2026-01-01T00:00:00.000Z"),
          updated_at: new Date("2026-01-01T00:00:00.000Z"),
        },
        attachments: [
          {
            id: 15n,
            transaction_id: 9n,
            file_url: "https://cdn.example.com/receipt-1.jpg",
            file_name: "receipt-1.jpg",
            file_type: "image/jpeg",
            file_size: 184320,
            uploaded_at: new Date("2026-05-10T09:31:30.000Z"),
          },
        ],
        tags: [
          {
            id: 20n,
            transaction_id: 9n,
            tag_id: 7n,
            tag: {
              id: 7n,
              user_id: 1n,
              name: "family",
              color: "#148f77",
              created_at: new Date("2026-01-01T00:00:00.000Z"),
              updated_at: new Date("2026-01-01T00:00:00.000Z"),
            },
          },
        ],
      },
    ];
    prisma.expense_transactions.count = async () => 1;

    const result = await ExpenseService.listTransactions({ id: 1 }, {});
    const transaction = result.data[0];

    assert.equal(result.meta.total, 1);
    assert.equal(transaction.walletId, 12);
    assert.equal(transaction.categoryId, 4);
    assert.equal(transaction.paymentMethodId, 3);
    assert.equal(transaction.currencyId, 1);
    assert.equal(transaction.transactionType, "expense");
    assert.equal(transaction.transactionDate.toISOString(), "2026-05-10T09:30:00.000Z");
    assert.equal(transaction.merchantName, "Agora");
    assert.equal(transaction.wallet.initialBalance, 5000);
    assert.equal(transaction.wallet.currentBalance, 4100);
    assert.equal(transaction.wallet.currencyId, 1);
    assert.equal(transaction.wallet.currency.decimalPlaces, 2);
    assert.equal(transaction.category.isTaxDeductible, false);
    assert.equal(transaction.paymentMethod.name, "Cash");
    assert.equal(transaction.attachments[0].fileUrl, "https://cdn.example.com/receipt-1.jpg");
    assert.deepStrictEqual(transaction.tagIds, [7]);
    assert.equal(transaction.tags[0].tagId, 7);
    assert.equal(transaction.tags[0].tag.userId, 1);
  } finally {
    restorePrisma(snapshot);
  }
};

const runTransactionUpdateCase = async ({
  transactionsForBalance,
  payload,
  expectedUpdateData,
  expectedBalanceUpdates,
  expectedResult,
}) => {
  const snapshot = snapshotPrisma();
  const updateCalls = [];
  const balanceUpdates = [];

  try {
    prisma.expense_transactions.findFirst = async () => ({
      id: 7n,
      user_id: 1n,
      wallet_id: 10n,
      attachments: [],
      tags: [],
      wallet: { currency: {} },
      category: null,
      payment_method: null,
      currency: {},
    });
    prisma.$transaction = async (callback) =>
      callback({
        expense_transactions: {
          update: async ({ data }) => {
            updateCalls.push(data);
            return { id: 7n, wallet_id: 10n };
          },
        },
      });
    prisma.wallets.findUnique = async () => ({
      id: 10n,
      initial_balance: 30000,
    });
    prisma.expense_transactions.findMany = async () => transactionsForBalance;
    prisma.wallets.update = async ({ data }) => {
      balanceUpdates.push(data.current_balance);
      return { id: 10n, current_balance: data.current_balance };
    };
    prisma.budgets.findMany = async () => [];
    prisma.expense_transactions.findUnique = async () => ({
      id: 7n,
      wallet_id: 10n,
      ...expectedResult,
    });

    const result = await ExpenseService.updateTransaction({ id: 1 }, 7, payload);

    assert.deepStrictEqual(updateCalls[0], expectedUpdateData);
    assert.deepStrictEqual(balanceUpdates, expectedBalanceUpdates);
    assert.equal(result.id, 7);
    assert.equal(result.wallet_id, 10);
    assert.equal(result.walletId, 10);

    for (const [key, value] of Object.entries(expectedResult)) {
      assert.deepStrictEqual(result[key], value);
    }
  } finally {
    restorePrisma(snapshot);
  }
};

const assertTransactionUpdatesClearOptionalFields = async () => {
  await runTransactionUpdateCase({
    transactionsForBalance: [
      {
        amount: 200,
        converted_amount: null,
        transaction_type: "expense",
      },
    ],
    payload: {
      amount: 200,
      categoryId: null,
      paymentMethodId: null,
      convertedAmount: null,
      exchangeRate: null,
      dueDate: null,
    },
    expectedUpdateData: {
      amount: 200,
      category_id: null,
      payment_method_id: null,
      converted_amount: null,
      exchange_rate: null,
      due_date: null,
    },
    expectedBalanceUpdates: [29800, 29800],
    expectedResult: {
      amount: 200,
      converted_amount: null,
      due_date: null,
      category_id: null,
      payment_method_id: null,
      exchange_rate: null,
    },
  });
};

const assertWalletBalancesUseConvertedAmounts = async () => {
  await runTransactionUpdateCase({
    transactionsForBalance: [
      {
        amount: 200,
        converted_amount: 26000,
        transaction_type: "expense",
      },
    ],
    payload: {
      amount: 200,
      convertedAmount: 26000,
      exchangeRate: 130,
    },
    expectedUpdateData: {
      amount: 200,
      converted_amount: 26000,
      exchange_rate: 130,
    },
    expectedBalanceUpdates: [4000, 4000],
    expectedResult: {
      amount: 200,
      converted_amount: 26000,
      exchange_rate: 130,
    },
  });
};

const assertSerializeDataNormalizesPrismaDecimals = () => {
  const result = serializeData({
    price: new Decimal("14.99"),
    nested: [{ amount: new Decimal("29.99") }],
  });

  assert.equal(result.price, 14.99);
  assert.equal(result.nested[0].amount, 29.99);
};

const assertSendResponseNormalizesSharedPayloads = () => {
  const response = {
    statusCode: 200,
    body: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(payload) {
      this.body = payload;
      return this;
    },
  };

  sendResponse(response, {
    success: true,
    statusCode: 201,
    message: "Created",
    meta: {
      page: 1,
      limit: 10,
      total: 1,
      totalPage: 1,
    },
    data: {
      id: 5n,
      price: new Decimal("14.99"),
      nested: [{ amount: new Decimal("29.99") }],
    },
    error: null,
  });

  assert.equal(response.statusCode, 201);
  assert.equal(response.body.data.id, 5);
  assert.equal(response.body.data.price, 14.99);
  assert.equal(response.body.data.nested[0].amount, 29.99);
  assert.equal(response.body.meta.total, 1);
  assert.equal(response.body.error, null);
};

const main = async () => {
  assertSerializeDataNormalizesPrismaDecimals();
  assertSendResponseNormalizesSharedPayloads();
  assertTransactionValidationNormalizesFormPayloads();
  assertTransactionValidationRejectsInvalidOptionalFields();
  await assertTransactionListUsesFormFriendlyFields();
  await assertTransactionUpdatesClearOptionalFields();
  await assertWalletBalancesUseConvertedAmounts();
  console.log("Transaction regression checks passed");
};

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});

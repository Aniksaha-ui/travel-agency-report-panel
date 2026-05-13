import express from "express";
import { prisma } from "./prisma/prisma.client.js";

import { errorMiddleware } from "./middlewares/error.middleware.js";
import userRoute from "./modules/user/user.route.js";
import authRoute from "./modules/auth/auth.route.js";
import authMiddleware from "./middlewares/auth.middleware.js";
import sendResponse from "./utils/sendResponse.js";
import expenseRoute from "./modules/expense/expense.route.js";

const app = express();

app.use((req, res, next) => {
  const requestOrigin = req.headers.origin;

  res.header("Access-Control-Allow-Origin", requestOrigin || "*");
  res.header("Vary", "Origin");
  res.header("Access-Control-Allow-Headers", "Origin, X-Requested-With, Content-Type, Accept, Authorization");
  res.header("Access-Control-Allow-Methods", "GET,POST,PATCH,PUT,DELETE,OPTIONS");

  if (req.method === "OPTIONS") {
    return res.sendStatus(204);
  }

  next();
});

app.use(express.json());

// Routes
app.use("/auth", authRoute);
app.use("/users", userRoute);
app.use("/expenses", authMiddleware, expenseRoute);

app.get("/health", async (_req, res) => {
  const db = await prisma.$queryRaw<Array<{ ok: bigint | number }>>`SELECT 1 AS ok`;
  const okValue = db[0]?.ok;

  sendResponse(res, {
    success: true,
    message: "Health check successful",
    data: {
      status: "ok",
      database: {
        ok: typeof okValue === "bigint" ? Number(okValue) : okValue,
      },
    },
  });
});

app.get("/", (_req, res) => {
  sendResponse(res, {
    success: true,
    message: "Node.js + Express + Prisma backend is ready with modular structure.",
    data: {
      name: "travel-booking-backend-revamp",
    },
  });
});

app.use(errorMiddleware);

export { app };

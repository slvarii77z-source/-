import "dotenv/config";
import crypto from "crypto";
import express from "express";
import type { NextFunction, Request, Response } from "express";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import {
  authenticateAccount,
  findAccountById,
  hasVerifiedPaidPlan,
  markPaymentPaidAndActivatePlan,
  recordAccountPayment,
  registerAccount,
  updateAccountBodyProfile,
  updateAccountFitnessState,
  updateAccountSubscription,
  verifySessionToken,
} from "./src/server/authStore";
import {
  createStripeCheckoutSession,
  isStripeConfigured,
  isStripeWebhookConfigured,
  retrieveStripeCheckoutSession,
  verifyStripeWebhookSignature,
} from "./src/server/paymentService";
import type {
  PaymentMethodChoice,
  PaymentRecord,
  SubscriptionPlan,
  UserBodyProfile,
  UserFitnessState,
} from "./src/types/fitness";
import {
  getPlanPriceUsd,
  isValidPlan,
  SUBSCRIPTION_PLANS,
  validateLoginInput,
  validateRegisterInput,
} from "./src/utils/authValidation";
import {
  sanitizeFitnessState,
  validateBodyInputs,
} from "./src/utils/fitnessLogic";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

interface AuthenticatedRequest extends Request {
  userId?: string;
}

function requireAuth(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  const header = req.headers.authorization || "";
  if (!header.startsWith("Bearer ")) {
    res.status(401).json({ error: "يرجى تسجيل الدخول أولاً." });
    return;
  }
  const token = header.slice(7).trim();
  const verified = verifySessionToken(token);
  if (!verified) {
    res.status(401).json({ error: "انتهت الجلسة، يرجى تسجيل الدخول مجدداً." });
    return;
  }
  req.userId = verified.uid;
  next();
}

function resolveSafeOrigin(req: Request): string {
  const configuredUrl = process.env.APP_URL?.trim();
  if (configuredUrl && /^https?:\/\//i.test(configuredUrl)) {
    try {
      return new URL(configuredUrl).origin;
    } catch {
      // Fallback to host header
    }
  }
  const forwardedHost =
    (typeof req.headers["x-forwarded-host"] === "string"
      ? req.headers["x-forwarded-host"]
      : req.headers.host) || "localhost:3000";
  const safeHost = forwardedHost.split(",")[0].trim().replace(/[^a-zA-Z0-9.:-]/g, "");
  const proto =
    req.headers["x-forwarded-proto"] === "https" || safeHost.includes("run.app")
      ? "https"
      : "http";
  return `${proto}://${safeHost}`;
}

function isValidPaymentMethod(val: unknown): val is PaymentMethodChoice {
  return val === "card" || val === "apple_pay" || val === "google_pay";
}

async function startServer() {
  const app = express();

  // Stripe webhook requires exact raw bytes before express.json()
  app.post(
    "/api/payments/webhook",
    express.raw({ type: "application/json" }),
    (req: Request, res: Response) => {
      const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET?.trim() || "";
      if (!isStripeWebhookConfigured() || !webhookSecret) {
        res.status(503).json({ error: "Stripe webhook secret is not configured." });
        return;
      }

      const rawBody = Buffer.isBuffer(req.body)
        ? req.body
        : Buffer.from(typeof req.body === "string" ? req.body : "");
      const sigHeader =
        typeof req.headers["stripe-signature"] === "string"
          ? req.headers["stripe-signature"]
          : undefined;

      const valid = verifyStripeWebhookSignature({
        rawBody,
        signatureHeader: sigHeader,
        webhookSecret,
      });

      if (!valid) {
        res.status(400).json({ error: "Invalid Stripe signature." });
        return;
      }

      try {
        const event = JSON.parse(rawBody.toString("utf-8")) as {
          type?: string;
          data?: {
            object?: {
              id?: string;
              payment_status?: string;
              client_reference_id?: string | null;
              metadata?: Record<string, string>;
            };
          };
        };

        if (event.type === "checkout.session.completed") {
          const obj = event.data?.object;
          const userId = obj?.metadata?.userId || obj?.client_reference_id || "";
          const plan = obj?.metadata?.plan;
          if (
            userId &&
            (plan === "pro" || plan === "vip") &&
            obj?.payment_status === "paid"
          ) {
            markPaymentPaidAndActivatePlan({
              userId,
              plan,
              stripeSessionId: obj.id,
            });
          }
        }

        res.json({ received: true });
      } catch {
        res.status(400).json({ error: "Malformed webhook payload." });
      }
    }
  );

  app.use(express.json());

  app.get("/api/health", (_req: Request, res: Response) => {
    res.json({ ok: true });
  });

  app.get("/api/payments/config", (_req: Request, res: Response) => {
    res.json({
      stripeConfigured: isStripeConfigured(),
      currency: "USD",
      plans: SUBSCRIPTION_PLANS.map((p) => ({
        id: p.id,
        priceUsd: p.priceUsd,
      })),
    });
  });

  app.post("/api/auth/register", (req: Request, res: Response) => {
    const body = req.body as {
      name?: string;
      email?: string;
      password?: string;
      plan?: string;
      bodyProfile?: UserBodyProfile;
      fitnessState?: UserFitnessState;
    };

    const name = typeof body.name === "string" ? body.name : "";
    const email = typeof body.email === "string" ? body.email : "";
    const password = typeof body.password === "string" ? body.password : "";
    const plan = typeof body.plan === "string" ? body.plan : "free";

    const check = validateRegisterInput({ name, email, password, plan });
    if (!check.valid) {
      res.status(400).json({ error: check.error });
      return;
    }

    let safeBodyProfile: UserBodyProfile | undefined;
    if (body.bodyProfile) {
      const bp = body.bodyProfile;
      const bodyCheck = validateBodyInputs({
        weightKg: Number(bp.weightKg),
        heightCm: Number(bp.heightCm),
        age: Number(bp.age),
      });
      if (
        bodyCheck.valid &&
        (bp.gender === "male" || bp.gender === "female") &&
        (bp.goal === "cut" || bp.goal === "maintain" || bp.goal === "bulk") &&
        (bp.activity === "light" || bp.activity === "moderate" || bp.activity === "active")
      ) {
        safeBodyProfile = {
          gender: bp.gender,
          weightKg: Number(bp.weightKg),
          heightCm: Number(bp.heightCm),
          age: Number(bp.age),
          goal: bp.goal,
          activity: bp.activity,
        };
      }
    }

    const safeFitnessState = sanitizeFitnessState(body.fitnessState) ?? undefined;

    const requestedPlan = plan as SubscriptionPlan;
    // Paid plans (pro $3, vip $10) activate only after completing payment checkout
    const initialPlan: SubscriptionPlan = "free";

    try {
      const result = registerAccount({
        name,
        email,
        password,
        plan: initialPlan,
        bodyProfile: safeBodyProfile,
        fitnessState: safeFitnessState,
      });
      res.status(201).json({
        ...result,
        requiresPaymentForPlan: requestedPlan !== "free" ? requestedPlan : null,
      });
    } catch (err) {
      if (err instanceof Error && err.message === "EMAIL_EXISTS") {
        res.status(409).json({
          error: "هذا البريد الإلكتروني مسجل مسبقاً. يمكنك تسجيل الدخول مباشرة.",
        });
        return;
      }
      res.status(500).json({ error: "تعذر إنشاء الحساب حالياً." });
    }
  });

  app.post("/api/auth/login", (req: Request, res: Response) => {
    const body = req.body as { email?: string; password?: string };
    const email = typeof body.email === "string" ? body.email : "";
    const password = typeof body.password === "string" ? body.password : "";

    const check = validateLoginInput({ email, password });
    if (!check.valid) {
      res.status(400).json({ error: check.error });
      return;
    }

    const result = authenticateAccount({ email, password });
    if (!result) {
      res.status(401).json({
        error: "البريد الإلكتروني أو كلمة المرور غير صحيحة.",
      });
      return;
    }
    res.json(result);
  });

  app.get("/api/auth/me", requireAuth, (req: AuthenticatedRequest, res: Response) => {
    const user = req.userId ? findAccountById(req.userId) : null;
    if (!user) {
      res.status(404).json({ error: "الحساب غير موجود." });
      return;
    }
    res.json({ user });
  });

  app.patch(
    "/api/auth/subscription",
    requireAuth,
    (req: AuthenticatedRequest, res: Response) => {
      const { plan } = req.body as { plan?: unknown };
      if (!isValidPlan(plan)) {
        res.status(400).json({ error: "باقة الاشتراك المختارة غير صالحة." });
        return;
      }
      if (
        (plan === "pro" || plan === "vip") &&
        req.userId &&
        !hasVerifiedPaidPlan(req.userId, plan)
      ) {
        res.status(402).json({
          error: "يرجى إتمام الدفع لهذه الباقة أولاً لتفعيلها.",
          requiresPayment: true,
        });
        return;
      }
      const updated = req.userId
        ? updateAccountSubscription(req.userId, plan)
        : null;
      if (!updated) {
        res.status(404).json({ error: "الحساب غير موجود." });
        return;
      }
      res.json({ user: updated });
    }
  );

  app.get(
    "/api/payments/history",
    requireAuth,
    (req: AuthenticatedRequest, res: Response) => {
      const user = req.userId ? findAccountById(req.userId) : null;
      if (!user) {
        res.status(404).json({ error: "الحساب غير موجود." });
        return;
      }
      res.json({ payments: user.payments ?? [] });
    }
  );

  app.post(
    "/api/payments/create-checkout-session",
    requireAuth,
    async (req: AuthenticatedRequest, res: Response) => {
      const { plan, method } = req.body as {
        plan?: unknown;
        method?: unknown;
      };
      if (plan !== "pro" && plan !== "vip") {
        res.status(400).json({ error: "يرجى اختيار باقة مدفوعة (Pro أو VIP)." });
        return;
      }
      const safeMethod: PaymentMethodChoice = isValidPaymentMethod(method)
        ? method
        : "card";
      const user = req.userId ? findAccountById(req.userId) : null;
      if (!user) {
        res.status(404).json({ error: "الحساب غير موجود." });
        return;
      }

      const amountUsd = getPlanPriceUsd(plan);

      if (!isStripeConfigured()) {
        res.status(200).json({
          mode: "stripe_setup_required",
          stripeConfigured: false,
          plan,
          amountUsd,
          currency: "USD",
          message:
            "مفتاح Stripe (STRIPE_SECRET_KEY) غير مضاف في إعدادات الخادم بعد.",
        });
        return;
      }

      try {
        const origin = resolveSafeOrigin(req);
        const session = await createStripeCheckoutSession({
          userId: user.id,
          userEmail: user.email,
          plan,
          method: safeMethod,
          origin,
        });

        const pendingPayment: PaymentRecord = {
          id: `pay-${crypto.randomUUID()}`,
          userId: user.id,
          plan,
          amountUsd,
          currency: "USD",
          provider: "stripe",
          method: safeMethod,
          status: "pending",
          stripeSessionId: session.id,
          createdAt: Date.now(),
        };

        const updatedUser = recordAccountPayment(user.id, pendingPayment);
        res.json({
          mode: "stripe",
          stripeConfigured: true,
          checkoutUrl: session.url,
          sessionId: session.id,
          payment: pendingPayment,
          user: updatedUser,
        });
      } catch (err) {
        res.status(502).json({
          error:
            err instanceof Error
              ? err.message
              : "تعذر إنشاء جلسة الدفع عبر Stripe.",
        });
      }
    }
  );

  app.post(
    "/api/payments/verify-session",
    requireAuth,
    async (req: AuthenticatedRequest, res: Response) => {
      const { sessionId } = req.body as { sessionId?: unknown };
      if (typeof sessionId !== "string" || !sessionId.trim()) {
        res.status(400).json({ error: "معرف جلسة الدفع مفقود." });
        return;
      }
      if (!isStripeConfigured()) {
        res.status(503).json({ error: "بوابة الدفع Stripe غير مفعلة." });
        return;
      }

      try {
        const session = await retrieveStripeCheckoutSession(sessionId.trim());
        const sessionOwner =
          session.metadata?.userId || session.client_reference_id || "";
        if (!req.userId || sessionOwner !== req.userId) {
          res.status(403).json({ error: "لا تملك صلاحية التحقق من هذه الفاتورة." });
          return;
        }
        if (session.payment_status !== "paid") {
          res.status(402).json({ error: "لم يكتمل الدفع بعد في Stripe." });
          return;
        }

        const plan =
          session.metadata?.plan === "vip"
            ? "vip"
            : session.metadata?.plan === "pro"
            ? "pro"
            : null;
        if (!plan) {
          res.status(400).json({ error: "تعذر تحديد الباقة من جلسة الدفع." });
          return;
        }

        const activated = markPaymentPaidAndActivatePlan({
          userId: req.userId,
          plan,
          stripeSessionId: session.id,
        });
        if (!activated) {
          res.status(404).json({ error: "الحساب غير موجود." });
          return;
        }
        res.json({
          verified: true,
          user: activated.user,
          payment: activated.payment,
        });
      } catch (err) {
        res.status(400).json({
          error:
            err instanceof Error
              ? err.message
              : "تعذر التحقق من عملية الدفع.",
        });
      }
    }
  );

  // Preview-only sandbox confirmation strictly disabled whenever STRIPE_SECRET_KEY is configured
  app.post(
    "/api/payments/sandbox-confirm",
    requireAuth,
    (req: AuthenticatedRequest, res: Response) => {
      if (isStripeConfigured()) {
        res.status(403).json({
          error: "بوابة Stripe الحقيقية مفعلة؛ يرجى إتمام الدفع عبر Stripe Checkout.",
        });
        return;
      }

      const { plan, method } = req.body as {
        plan?: unknown;
        method?: unknown;
      };
      if (plan !== "pro" && plan !== "vip") {
        res.status(400).json({ error: "الباقة المطلوبة غير صالحة." });
        return;
      }
      if (!req.userId) {
        res.status(401).json({ error: "يرجى تسجيل الدخول أولاً." });
        return;
      }

      const safeMethod: PaymentMethodChoice = isValidPaymentMethod(method)
        ? method
        : "card";
      const amountUsd = getPlanPriceUsd(plan);
      const payment: PaymentRecord = {
        id: `pay-${crypto.randomUUID()}`,
        userId: req.userId,
        plan,
        amountUsd,
        currency: "USD",
        provider: "sandbox",
        method: safeMethod,
        status: "paid",
        createdAt: Date.now(),
        paidAt: Date.now(),
      };

      recordAccountPayment(req.userId, payment);
      const activated = markPaymentPaidAndActivatePlan({
        userId: req.userId,
        plan,
        paymentId: payment.id,
      });

      if (!activated) {
        res.status(404).json({ error: "الحساب غير موجود." });
        return;
      }

      res.json({
        verified: true,
        mode: "sandbox",
        user: activated.user,
        payment: activated.payment,
      });
    }
  );

  app.put(
    "/api/auth/profile",
    requireAuth,
    (req: AuthenticatedRequest, res: Response) => {
      const bp = req.body as Partial<UserBodyProfile>;
      const bodyCheck = validateBodyInputs({
        weightKg: Number(bp.weightKg),
        heightCm: Number(bp.heightCm),
        age: Number(bp.age),
      });
      if (
        !bodyCheck.valid ||
        (bp.gender !== "male" && bp.gender !== "female") ||
        (bp.goal !== "cut" && bp.goal !== "maintain" && bp.goal !== "bulk") ||
        (bp.activity !== "light" &&
          bp.activity !== "moderate" &&
          bp.activity !== "active")
      ) {
        res.status(400).json({ error: bodyCheck.error || "بيانات الجسم غير صالحة." });
        return;
      }

      const safeProfile: UserBodyProfile = {
        gender: bp.gender,
        weightKg: Number(bp.weightKg),
        heightCm: Number(bp.heightCm),
        age: Number(bp.age),
        goal: bp.goal,
        activity: bp.activity,
      };

      const updated = req.userId
        ? updateAccountBodyProfile(req.userId, safeProfile)
        : null;
      if (!updated) {
        res.status(404).json({ error: "الحساب غير موجود." });
        return;
      }
      res.json({ user: updated });
    }
  );

  app.put(
    "/api/auth/fitness-state",
    requireAuth,
    (req: AuthenticatedRequest, res: Response) => {
      const safeState = sanitizeFitnessState(req.body);
      if (!safeState) {
        res.status(400).json({ error: "بيانات التمارين والوجبات غير صالحة." });
        return;
      }
      const updated = req.userId
        ? updateAccountFitnessState(req.userId, safeState)
        : null;
      if (!updated) {
        res.status(404).json({ error: "الحساب غير موجود." });
        return;
      }
      res.json({ user: updated });
    }
  );

  const isProd = process.env.NODE_ENV === "production";
  if (!isProd) {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, "dist");
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get("*", (_req: Request, res: Response) => {
        res.sendFile(path.join(distDir, "index.html"));
      });
    }
  }

  const port = Number(process.env.PORT) || 3000;
  app.listen(port, "0.0.0.0", () => {
    console.log(`Server listening on http://0.0.0.0:${port}`);
  });
}

startServer().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});

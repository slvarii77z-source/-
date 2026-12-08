import crypto from "crypto";
import fs from "fs";
import path from "path";
import type {
  PaymentRecord,
  SubscriptionPlan,
  UserAccountPublic,
  UserBodyProfile,
  UserFitnessState,
} from "../types/fitness";

interface StoredAccount {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  plan: SubscriptionPlan;
  createdAt: number;
  bodyProfile?: UserBodyProfile;
  fitnessState?: UserFitnessState;
  payments?: PaymentRecord[];
}

const DATA_DIR = path.resolve(process.cwd(), ".data");
const ACCOUNTS_FILE = path.resolve(DATA_DIR, "accounts.json");
const SESSION_SECRET =
  process.env.SESSION_SECRET?.trim() || crypto.randomBytes(32).toString("hex");

function ensureSafeAccountsPath(): string {
  if (!ACCOUNTS_FILE.startsWith(DATA_DIR + path.sep)) {
    throw new Error("Invalid storage path");
  }
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  return ACCOUNTS_FILE;
}

function readAccounts(): StoredAccount[] {
  try {
    const filePath = ensureSafeAccountsPath();
    if (!fs.existsSync(filePath)) return [];
    const raw = fs.readFileSync(filePath, "utf-8");
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as StoredAccount[]) : [];
  } catch {
    return [];
  }
}

function writeAccounts(accounts: StoredAccount[]): void {
  const filePath = ensureSafeAccountsPath();
  fs.writeFileSync(filePath, JSON.stringify(accounts, null, 2), "utf-8");
}

function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(":");
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  if (!salt || !keyHex) return false;
  const keyBuf = Buffer.from(keyHex, "hex");
  const derivedBuf = crypto.scryptSync(password, salt, 64);
  if (keyBuf.length !== derivedBuf.length) return false;
  return crypto.timingSafeEqual(keyBuf, derivedBuf);
}

export function toPublicAccount(acc: StoredAccount): UserAccountPublic {
  return {
    id: acc.id,
    name: acc.name,
    email: acc.email,
    plan: acc.plan,
    createdAt: acc.createdAt,
    bodyProfile: acc.bodyProfile,
    fitnessState: acc.fitnessState,
    payments: Array.isArray(acc.payments) ? acc.payments : [],
  };
}

export function signSessionToken(userId: string): string {
  const exp = Date.now() + 1000 * 60 * 60 * 24 * 7; // 7 days
  const payload = Buffer.from(JSON.stringify({ uid: userId, exp })).toString(
    "base64url"
  );
  const sig = crypto
    .createHmac("sha256", SESSION_SECRET)
    .update(payload)
    .digest("base64url");
  return `${payload}.${sig}`;
}

export function verifySessionToken(token: string): { uid: string } | null {
  try {
    const parts = token.split(".");
    if (parts.length !== 2) return null;
    const [payload, sig] = parts;
    const expectedSig = crypto
      .createHmac("sha256", SESSION_SECRET)
      .update(payload)
      .digest("base64url");
    const sigBuf = Buffer.from(sig);
    const expectedBuf = Buffer.from(expectedSig);
    if (
      sigBuf.length !== expectedBuf.length ||
      !crypto.timingSafeEqual(sigBuf, expectedBuf)
    ) {
      return null;
    }
    const decoded = JSON.parse(
      Buffer.from(payload, "base64url").toString("utf-8")
    ) as { uid?: string; exp?: number };
    if (!decoded.uid || !decoded.exp || decoded.exp < Date.now()) {
      return null;
    }
    return { uid: decoded.uid };
  } catch {
    return null;
  }
}

export function registerAccount(input: {
  name: string;
  email: string;
  password: string;
  plan: SubscriptionPlan;
  bodyProfile?: UserBodyProfile;
  fitnessState?: UserFitnessState;
}): { user: UserAccountPublic; token: string } {
  const normalizedEmail = input.email.trim().toLowerCase();
  const accounts = readAccounts();
  if (accounts.some((a) => a.email === normalizedEmail)) {
    throw new Error("EMAIL_EXISTS");
  }

  const newAccount: StoredAccount = {
    id: `usr-${crypto.randomUUID()}`,
    name: input.name.trim(),
    email: normalizedEmail,
    passwordHash: hashPassword(input.password),
    plan: input.plan,
    createdAt: Date.now(),
    bodyProfile: input.bodyProfile,
    fitnessState: input.fitnessState,
  };

  accounts.push(newAccount);
  writeAccounts(accounts);
  return {
    user: toPublicAccount(newAccount),
    token: signSessionToken(newAccount.id),
  };
}

export function authenticateAccount(input: {
  email: string;
  password: string;
}): { user: UserAccountPublic; token: string } | null {
  const normalizedEmail = input.email.trim().toLowerCase();
  const accounts = readAccounts();
  const match = accounts.find((a) => a.email === normalizedEmail);
  if (!match || !verifyPassword(input.password, match.passwordHash)) {
    return null;
  }
  return {
    user: toPublicAccount(match),
    token: signSessionToken(match.id),
  };
}

export function findAccountById(userId: string): UserAccountPublic | null {
  const accounts = readAccounts();
  const match = accounts.find((a) => a.id === userId);
  return match ? toPublicAccount(match) : null;
}

export function updateAccountSubscription(
  userId: string,
  plan: SubscriptionPlan
): UserAccountPublic | null {
  const accounts = readAccounts();
  const idx = accounts.findIndex((a) => a.id === userId);
  if (idx === -1) return null;
  accounts[idx] = { ...accounts[idx], plan };
  writeAccounts(accounts);
  return toPublicAccount(accounts[idx]);
}

export function updateAccountBodyProfile(
  userId: string,
  bodyProfile: UserBodyProfile
): UserAccountPublic | null {
  const accounts = readAccounts();
  const idx = accounts.findIndex((a) => a.id === userId);
  if (idx === -1) return null;
  accounts[idx] = { ...accounts[idx], bodyProfile };
  writeAccounts(accounts);
  return toPublicAccount(accounts[idx]);
}

export function updateAccountFitnessState(
  userId: string,
  fitnessState: UserFitnessState
): UserAccountPublic | null {
  const accounts = readAccounts();
  const idx = accounts.findIndex((a) => a.id === userId);
  if (idx === -1) return null;
  accounts[idx] = { ...accounts[idx], fitnessState };
  writeAccounts(accounts);
  return toPublicAccount(accounts[idx]);
}

export function recordAccountPayment(
  userId: string,
  payment: PaymentRecord
): UserAccountPublic | null {
  const accounts = readAccounts();
  const idx = accounts.findIndex((a) => a.id === userId);
  if (idx === -1) return null;
  const existing = Array.isArray(accounts[idx].payments)
    ? accounts[idx].payments!
    : [];
  const nextPayments = [payment, ...existing].slice(0, 50);
  accounts[idx] = { ...accounts[idx], payments: nextPayments };
  writeAccounts(accounts);
  return toPublicAccount(accounts[idx]);
}

export function markPaymentPaidAndActivatePlan(params: {
  userId: string;
  plan: SubscriptionPlan;
  stripeSessionId?: string;
  paymentId?: string;
}): { user: UserAccountPublic; payment?: PaymentRecord } | null {
  const accounts = readAccounts();
  const idx = accounts.findIndex((a) => a.id === params.userId);
  if (idx === -1) return null;

  const currentPayments = Array.isArray(accounts[idx].payments)
    ? [...accounts[idx].payments!]
    : [];

  let matchedPayment: PaymentRecord | undefined;
  const now = Date.now();
  const updatedPayments = currentPayments.map((p) => {
    const matchesBySession =
      params.stripeSessionId && p.stripeSessionId === params.stripeSessionId;
    const matchesById = params.paymentId && p.id === params.paymentId;
    if (matchesBySession || matchesById) {
      if (p.status === "paid") {
        matchedPayment = p;
        return p;
      }
      matchedPayment = { ...p, status: "paid", paidAt: now };
      return matchedPayment;
    }
    return p;
  });

  accounts[idx] = {
    ...accounts[idx],
    plan: params.plan,
    payments: updatedPayments,
  };
  writeAccounts(accounts);
  return { user: toPublicAccount(accounts[idx]), payment: matchedPayment };
}

export function hasVerifiedPaidPlan(
  userId: string,
  plan: Exclude<SubscriptionPlan, "free">
): boolean {
  const accounts = readAccounts();
  const match = accounts.find((a) => a.id === userId);
  if (!match || !Array.isArray(match.payments)) return false;
  return match.payments.some((p) => p.plan === plan && p.status === "paid");
}


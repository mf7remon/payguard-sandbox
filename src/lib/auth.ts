import { randomBytes } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "./prisma";
import { sha256 } from "./hash";
import { hashPassword, verifyPassword } from "./password";
import { PaymentError } from "./ledger";
import { Prisma } from "../generated/prisma/client";

const COOKIE = "payguard_session";
const SESSION_SECONDS = 24 * 60 * 60;
export const OPENING_DEMO_CREDIT = "10000.00";

export const loginSchema = z.object({
  email: z.string().trim().max(254).email().transform(v => v.toLowerCase()),
  password: z.string().min(1).max(128),
});
export const registrationSchema = z.object({
  name: z.string().trim().min(2).max(80),
  email: z.string().trim().max(254).email().transform(v => v.toLowerCase()),
  password: z.string().min(8).max(128),
});

export type AccountIdentity = {
  id: string;
  name: string;
  email: string;
  role: "OPERATOR" | "CUSTOMER";
  walletId: string | null;
};

export function publicAccount(account: AccountIdentity): AccountIdentity {
  return { id: account.id, name: account.name, email: account.email, role: account.role, walletId: account.walletId };
}

// Cookies protect the session; same-origin checks cover browser mutation requests.
export function assertSameOrigin(request: NextRequest) {
  if (request.headers.get("sec-fetch-site") === "cross-site") throw new PaymentError(403, "Cross-site request denied.");
  const origin = request.headers.get("origin");
  if (origin) {
    try {
      const expected = request.headers.get("host") ?? request.nextUrl.host;
      if (new URL(origin).host !== expected) throw new Error("origin");
    } catch {
      throw new PaymentError(403, "Origin is not permitted.");
    }
  }
}
function tokenFrom(request: NextRequest) {
  const token = request.cookies.get(COOKIE)?.value;
  return token && /^[a-f0-9]{64}$/.test(token) ? token : null;
}
export async function getAccount(request: NextRequest): Promise<AccountIdentity | null> {
  const token = tokenFrom(request);
  if (!token) return null;
  const session = await prisma.authSession.findUnique({
    where: { tokenHash: sha256(token) },
    include: { account: true },
  });
  if (!session || session.expiresAt.getTime() <= Date.now()) return null;
  return publicAccount(session.account);
}
export async function requireAccount(request: NextRequest): Promise<AccountIdentity> {
  if (request.method !== "GET") assertSameOrigin(request);
  const account = await getAccount(request);
  if (!account) throw new PaymentError(401, "Please sign in to continue.");
  return account;
}
export async function requireOperator(request: NextRequest): Promise<AccountIdentity> {
  const account = await requireAccount(request);
  if (account.role !== "OPERATOR") throw new PaymentError(403, "Operator access required.");
  return account;
}
export function ensureWalletAccess(account: AccountIdentity, walletId: string) {
  if (account.role !== "OPERATOR" && account.walletId !== walletId) {
    throw new PaymentError(403, "You may send money only from your own wallet.");
  }
}
// Derive a non-authenticating, per-sign-in risk marker from the verified
// HttpOnly session token. No raw cookie, session hash or client-supplied IP is stored.
export function customerRiskSignals(request: NextRequest) {
  const token = tokenFrom(request);
  if (!token) throw new PaymentError(401, "Please sign in to continue.");
  return {
    deviceId: "session-" + sha256("payguard-risk-session:" + token).slice(0, 32),
    ipAddress: "unverified-network",
  };
}

export async function revokeSession(request: NextRequest) {
  const previous = tokenFrom(request);
  if (previous) await prisma.authSession.deleteMany({ where: { tokenHash: sha256(previous) } });
}
function setSessionCookie(response: NextResponse, token: string, maxAge: number) {
  response.cookies.set(COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge,
  });
  response.headers.set("Cache-Control", "no-store");
}
export async function sessionResponse(request: NextRequest, account: AccountIdentity) {
  await revokeSession(request);
  const token = randomBytes(32).toString("hex");
  const expiresAt = new Date(Date.now() + SESSION_SECONDS * 1000);
  await prisma.authSession.create({ data: { accountId: account.id, tokenHash: sha256(token), expiresAt } });
  const response = NextResponse.json({ success: true, account: publicAccount(account) });
  setSessionCookie(response, token, SESSION_SECONDS);
  return response;
}
export async function logoutResponse(request: NextRequest) {
  await revokeSession(request);
  const response = NextResponse.json({ success: true });
  setSessionCookie(response, "", 0);
  return response;
}
export async function authenticate(email: string, password: string) {
  const account = await prisma.account.findUnique({ where: { email } });
  // Derive a dummy password hash too so missing accounts follow the same expensive path.
  const valid = await verifyPassword(password, account?.passwordHash ?? ("0".repeat(32) + ":" + "0".repeat(128)));
  if (!account || !valid) throw new PaymentError(401, "Email or password is incorrect.");
  return publicAccount(account);
}
export async function createCustomer(input: z.infer<typeof registrationSchema>) {
  if (input.email === "operator@payguard.test") throw new PaymentError(409, "This email is reserved for the operator.");
  const passwordHash = await hashPassword(input.password);
  try {
    const account = await prisma.$transaction(async (tx) => {
      const wallet = await tx.wallet.create({ data: {
        name: input.name,
        phone: "PG-" + randomBytes(8).toString("hex").toUpperCase(),
        balance: OPENING_DEMO_CREDIT,
        openingBalance: OPENING_DEMO_CREDIT,
        avgTxAmount: "1000.00",
      } });
      return tx.account.create({ data: {
        name: input.name, email: input.email, passwordHash,
        role: "CUSTOMER", walletId: wallet.id,
      } });
    });
    return publicAccount(account);
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      throw new PaymentError(409, "This email already has an account. Sign in or use a different demo email.");
    }
    throw error;
  }
}
export function authError(error: unknown) {
  if (error instanceof PaymentError) return NextResponse.json({ success: false, message: error.message }, { status: error.statusCode, headers: { "Cache-Control": "no-store" } });
  console.error("PayGuard account request failed:", error);
  return NextResponse.json({ success: false, message: "Account service is temporarily unavailable." }, { status: 500, headers: { "Cache-Control": "no-store" } });
}

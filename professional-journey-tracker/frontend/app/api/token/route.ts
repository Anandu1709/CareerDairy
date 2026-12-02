/**
 * POST /api/token
 *
 * Server-side route handler: verifies the current Auth.js session, then
 * issues a short-lived HS256 JWT that the browser sends to FastAPI.
 *
 * The JWT contains { email, exp } and is signed with AUTH_SECRET.
 * The browser never sees AUTH_SECRET — it only receives the signed token.
 */
import { auth } from "@/auth";
import { SignJWT } from "jose";
import { NextResponse } from "next/server";

const secret = new TextEncoder().encode(
  process.env.AUTH_SECRET ?? "change-me"
);
const allowedEmail = process.env.ALLOWED_EMAIL ?? "";

export async function POST() {
  const session = await auth();

  if (!session?.user?.email) {
    return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  }

  if (session.user.email !== allowedEmail) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const token = await new SignJWT({ email: session.user.email })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("15m")
    .sign(secret);

  return NextResponse.json({ token });
}

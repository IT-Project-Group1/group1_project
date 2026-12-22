import { NextResponse } from "next/server";
import Stripe from "stripe";
import { getAppUrl, getStripeSecretKey } from "@/lib/config";
import { LiveKeyRefusedError } from "@/lib/config/stripe-guard";
import { clampAmountEur, isLocale } from "@/lib/payments/checkout";
import { onlineTesting } from "@/lib/config/environment";

/**
 * Stripe TEST-mode Checkout Session (payments only, no Connect).
 * getStripeSecretKey() refuses anything that is not an sk_test_ key.
 */
export async function POST(request: Request) {
  if (onlineTesting()) return NextResponse.json({ error: { code: "not-found" } }, { status: 404 });
  let input: { amountEur?: unknown; locale?: unknown } = {};
  try {
    input = (await request.json()) as typeof input;
  } catch {
    // fall through with defaults
  }

  let secretKey: string;
  try {
    secretKey = getStripeSecretKey();
  } catch (err) {
    const status = err instanceof LiveKeyRefusedError ? 500 : 503;
    return NextResponse.json({ error: { code: "stripe_not_configured", message: (err as Error).message } }, { status });
  }

  const amountEur = clampAmountEur(input.amountEur);
  const locale = isLocale(input.locale) ? input.locale : "en";
  const base = getAppUrl();

  const stripe = new Stripe(secretKey);
  const session = await stripe.checkout.sessions.create({
    mode: "payment",
    line_items: [
      {
        quantity: 1,
        price_data: {
          currency: "eur",
          unit_amount: Math.round(amountEur * 100),
          product_data: { name: "Test donation (course sandbox)" },
        },
      },
    ],
    success_url: `${base}/${locale}/examples/stripe/success?session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${base}/${locale}/examples/stripe/cancel`,
  });

  return NextResponse.json({ url: session.url, id: session.id });
}

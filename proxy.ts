// Next.js 16 calls middleware "proxy". It only handles locale routing here.
import createMiddleware from "next-intl/middleware";
import { routing } from "./i18n/routing";
import { NextResponse, type NextRequest } from "next/server";
import { onlineTesting } from "@/lib/config/environment";

const localeProxy = createMiddleware(routing);
export default function proxy(request: NextRequest) {
  if (onlineTesting() && /^\/(en|nl|de-AT)\/examples(?:\/|$)/.test(request.nextUrl.pathname)) return new NextResponse(null, { status: 404 });
  return localeProxy(request);
}

export const config = {
  // Everything except API routes, Next internals and files with an extension.
  matcher: ["/((?!api|_next|.*\\..*).*)"],
};

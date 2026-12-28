import { NextResponse } from "next/server";

export function middleware(request) {
  const { hostname, protocol } = request.nextUrl;
  const isLocalHost =
    hostname === "localhost" ||
    hostname === "127.0.0.1" ||
    hostname === "::1" ||
    hostname === "[::1]";

  if (protocol !== "http:" || isLocalHost) {
    return NextResponse.next();
  }

  const destination = request.nextUrl.clone();
  destination.protocol = "https:";
  return NextResponse.redirect(destination, 308);
}

export const config = {
  matcher: "/:path*",
};

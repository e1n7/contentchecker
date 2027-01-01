import "./globals.css";
import "goey-toast/styles.css";
import Script from "next/script";
import { headers } from "next/headers";

const PRODUCTION_URL = "https://contentchecker.dpdns.org/";
const ICON_VERSION = "content-checker-2026-12-24-1";
const DESCRIPTION =
  "An independent tool that compares draft text with selected reference word lists. Results are informational and do not predict moderation decisions.";

export async function generateMetadata() {
  const host = (await headers()).get("host") || "";
  const isPreviewHost =
    host.includes(".workers.dev") ||
    host.startsWith("localhost") ||
    host.startsWith("127.0.0.1");

  return {
    metadataBase: new URL(PRODUCTION_URL),
    title: "Content Checker",
    description: DESCRIPTION,
    applicationName: "Content Checker",
    verification: {
      google: "oVc4XURq9_XBWe5UTFacCfLp61dTBx3aWCGSzDF0jrA",
    },
    alternates: {
      canonical: PRODUCTION_URL,
    },
    icons: {
      icon: [
        {
          url: `/favicon.ico?v=${ICON_VERSION}`,
          type: "image/x-icon",
          sizes: "any",
        },
        {
          url: `/icon.svg?v=${ICON_VERSION}`,
          type: "image/svg+xml",
          sizes: "any",
          media: "(prefers-color-scheme: light)",
        },
        {
          url: `/favicon-dark.svg?v=${ICON_VERSION}`,
          type: "image/svg+xml",
          sizes: "any",
          media: "(prefers-color-scheme: dark)",
        },
      ],
      apple: [
        {
          url: `/apple-icon.png?v=${ICON_VERSION}`,
          sizes: "180x180",
          type: "image/png",
        },
      ],
    },
    robots: {
      index: !isPreviewHost,
      follow: !isPreviewHost,
      googleBot: {
        index: !isPreviewHost,
        follow: !isPreviewHost,
      },
    },
    openGraph: {
      type: "website",
      url: PRODUCTION_URL,
      title: "Content Checker",
      description: DESCRIPTION,
      siteName: "Content Checker",
      locale: "en_US",
      images: [
        {
          url: "/og-image.png",
          width: 1200,
          height: 630,
          alt: "Content Checker, an independent word-list checker",
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: "Content Checker",
      description: DESCRIPTION,
      images: ["/og-image.png"],
    },
  };
}

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>
        <Script
          id="google-tag-manager"
          src="https://www.googletagmanager.com/gtm.js?id=GTM-NF5KSVH5"
          strategy="beforeInteractive"
          async
        />
        <Script
          id="google-tag-manager-k69qm5p6"
          src="https://www.googletagmanager.com/gtm.js?id=GTM-K69QM5P6"
          strategy="beforeInteractive"
          async
        />
        <Script id="google-tag-manager-data-layer" strategy="beforeInteractive">
          {`window.dataLayer = window.dataLayer || []; function gtag(){dataLayer.push(arguments);} gtag('js', new Date());`}
        </Script>
        {children}
      </body>
    </html>
  );
}

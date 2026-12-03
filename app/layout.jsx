import "./globals.css";
import "goey-toast/styles.css";
import Script from "next/script";

export const metadata = {
  metadataBase: new URL("https://contentchecker.dpdns.org"),
  title: "Independent Brainly Ban-Word Checker | Content Checker",
  description:
    "An independent tool that compares draft text with selected reference word lists. Results are informational and do not predict moderation decisions.",
  applicationName: "Content Checker",
  alternates: {
    canonical: "https://contentchecker.dpdns.org",
  },
  openGraph: {
    type: "website",
    url: "https://contentchecker.dpdns.org",
    title: "Independent Brainly Ban-Word Checker | Content Checker",
    description:
      "An independent tool that compares draft text with selected reference word lists. Results are informational and do not predict moderation decisions.",
    siteName: "Content Checker",
    locale: "en_US",
    images: [
      {
        url: "/og-image.png",
        width: 1200,
        height: 630,
        alt: "Content Checker, an independent word-list checker for Brainly drafts",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Independent Brainly Ban-Word Checker | Content Checker",
    description:
      "An independent tool that compares draft text with selected reference word lists. Results are informational and do not predict moderation decisions.",
    images: ["/og-image.png"],
  },
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>
        {children}
        <Script id="google-tag-manager-data-layer" strategy="beforeInteractive">
          {`window.dataLayer = window.dataLayer || []; function gtag(){dataLayer.push(arguments);} gtag('js', new Date());`}
        </Script>
        <Script
          id="google-tag-manager"
          src="https://www.googletagmanager.com/gtm.js?id=GTM-NM9LTT44"
          strategy="afterInteractive"
          async
        />
      </body>
    </html>
  );
}

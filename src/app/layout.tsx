import type { Metadata } from "next";
import localFont from "next/font/local";
import "@mantine/core/styles.css";
import "@mantine/notifications/styles.css";
import "@mantine/code-highlight/styles.css";
import "./hljs-adaptive.css";
import "./globals.css";
import { NuqsAdapter } from "nuqs/adapters/next/app";

import { ColorSchemeScript, mantineHtmlProps } from "@mantine/core";
import Provider from "./providers";

const sans = localFont({
  src: "./dm-sans.woff2",
  weight: "100 900",
  variable: "--font-sans",
});

const description =
  "Configure a Monero node and services, then deploy with an install script or Docker Compose.";

export const metadata: Metadata = {
  title: "Monero Suite",
  description,

  robots: "index, follow",
  generator: "Next.js",
  keywords: "Monero, Monero Suite, docker, compose, generator, docker-compose",
  metadataBase: new URL("https://monerosuite.org"),

  openGraph: {
    type: "website",
    locale: "en_US",
    url: "https://monerosuite.org",
    title: "Monero Suite",
    description,
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" {...mantineHtmlProps} className={sans.variable}>
      <head>
        <ColorSchemeScript defaultColorScheme="dark" />
      </head>
      <body>
        <NuqsAdapter>
          <Provider>{children}</Provider>
        </NuqsAdapter>
      </body>
    </html>
  );
}

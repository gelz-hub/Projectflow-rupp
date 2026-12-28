import type { Metadata } from "next";
import { Archivo } from "next/font/google";
import "./globals.css";
import { Toaster as SonnerToaster } from "@/components/ui/sonner";
import { ThemeProvider } from "@/components/theme-provider";
import { ErrorBoundary } from "@/components/error-boundary";

// Variable font: the width axis draws the wide display titles.
const archivo = Archivo({
  variable: "--font-archivo",
  subsets: ["latin"],
  axes: ["wdth"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "ProjectFlow, Royal University of Phnom Penh",
  description:
    "The Royal University of Phnom Penh's internal project and academic hub — news, research, projects, events, and analytics.",
  keywords: [
    "RUPP",
    "Royal University of Phnom Penh",
    "Cambodia",
    "research",
    "students",
    "projects",
  ],
  authors: [{ name: "RUPP ProjectFlow" }],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body
        className={`${archivo.variable} antialiased bg-background text-foreground`}
      >
        <ThemeProvider
          attribute="class"
          forcedTheme="light"
          disableTransitionOnChange={false}
        >
          <ErrorBoundary>{children}</ErrorBoundary>
          <SonnerToaster closeButton position="bottom-right" />
        </ThemeProvider>
      </body>
    </html>
  );
}

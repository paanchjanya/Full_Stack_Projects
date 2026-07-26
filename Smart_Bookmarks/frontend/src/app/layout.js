import { ToastProvider } from "@/components/ui/Toast";
import AppShell from "@/components/dashboard/AppShell";
import "./globals.css";

export const metadata = {
  title: "Smart Bookmarks - The Intelligent Read-It-Later Service",
  description: "A production-grade read-it-later application featuring automated web scraping, natural-language auto-tagging, similarity topic clustering, and active session security audits.",
};

export const viewport = {
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>
        <ToastProvider>
          <AppShell>{children}</AppShell>
        </ToastProvider>
      </body>
    </html>
  );
}

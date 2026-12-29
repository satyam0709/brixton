import { Plus_Jakarta_Sans } from "next/font/google";
import { resolveSiteUrl } from "@/lib/seo/metadata";
import "./globals.css";

const brandSans = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-brand-sans",
  display: "swap",
});

export const metadata = {
  metadataBase: new URL(resolveSiteUrl()),
  title: "Brixton Power Pvt Ltd | Brass & Metal Manufacturing Catalogue",
  description:
    "Brixton Power Pvt Ltd — B2B manufacturer and exporter of precision-engineered brass and metal components.",
};

export default function RootLayout({ children }) {
  return (
    <html
      lang="en"
      className={`${brandSans.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <body
        className="min-h-full flex flex-col bg-brand-white text-brand-navy font-sans"
        suppressHydrationWarning
      >
        {children}
      </body>
    </html>
  );
}

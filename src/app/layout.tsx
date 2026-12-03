import type { Metadata } from "next";
import { League_Spartan, Nunito, Noto_Sans_JP, Noto_Sans_SC } from "next/font/google";
import "./globals.css";

const leagueSpartan = League_Spartan({
  variable: "--font-league-spartan",
  subsets: ["latin"],
  weight: ["600", "700", "800"],
});

const nunito = Nunito({
  variable: "--font-nunito",
  subsets: ["latin"],
  weight: ["400", "600", "700"],
});

const notoSansJp = Noto_Sans_JP({
  variable: "--font-noto-sans-jp",
  subsets: ["latin"],
  weight: ["400", "500", "700"],
});

const notoSansSc = Noto_Sans_SC({
  variable: "--font-noto-sans-sc",
  subsets: ["latin"],
  weight: ["400", "500", "700"],
});

export const metadata: Metadata = {
  title: {
    default: "MichiEdu Product Demo",
    template: "%s · MichiEdu Demo",
  },
  description:
    "Independent product demonstration for MichiEdu — multilingual tutoring, lesson booking, LINE reminders, and Stripe billing.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${leagueSpartan.variable} ${nunito.variable} ${notoSansJp.variable} ${notoSansSc.variable} h-full`}
    >
      <body className="min-h-full">{children}</body>
    </html>
  );
}

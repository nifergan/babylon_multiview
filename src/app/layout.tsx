import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "BABYLON TACTICAL MULTIVIEW // RECON GRID",
  description: "Tactical multiview monitoring dashboard inspired by Babylon A.D.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full overflow-hidden">
      <body className="h-full w-full overflow-hidden bg-[#0a0a0c] text-zinc-200 antialiased font-mono">
        {children}
        {/* Subtle global CRT scanline layer */}
        <div className="fixed inset-0 crt-overlay z-50 pointer-events-none opacity-40" />
      </body>
    </html>
  );
}

import "./globals.css";

export const metadata = {
  title: "Network Load Balancer Simulator",
  description:
    "Layer 4 TCP Round Robin Load Balancer operations dashboard with live health monitoring, failover, request simulation, and SQLite logs.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" className="dark scroll-smooth">
      <body className="min-h-screen bg-[#070d19] text-slate-100 antialiased selection:bg-sky-500/25">
        {children}
      </body>
    </html>
  );
}

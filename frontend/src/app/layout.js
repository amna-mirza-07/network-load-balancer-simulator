import "./globals.css";
import { SimulatorProvider } from "../context/SimulatorContext";
import AppShell from "../components/AppShell";

export const metadata = {
  title: "Network Load Balancer Simulator",
  description:
    "Layer 4 TCP Round Robin Load Balancer NOC platform with modular monitoring, real-time numbered request routing, overload queue telemetry, and interactive case studies.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" className="dark scroll-smooth">
      <body className="min-h-screen bg-[#050807] text-slate-100 antialiased selection:bg-emerald-500/30 selection:text-emerald-200">
        <SimulatorProvider>
          <AppShell>{children}</AppShell>
        </SimulatorProvider>
      </body>
    </html>
  );
}

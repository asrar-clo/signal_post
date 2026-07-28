"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const items = [
  { href: "/", label: "Dashboard" },
  { href: "/compose", label: "Compose" },
  { href: "/channels", label: "Channels" },
  { href: "/analytics", label: "Analytics" },
];

export default function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="w-56 shrink-0 border-r border-line bg-panel px-4 py-6 flex flex-col gap-8">
      <div className="px-2">
        <div className="font-tabular font-mono text-signal text-xs tracking-widest">SIGNALPOST</div>
        <div className="text-dim text-xs mt-1">know before you post</div>
      </div>
      <nav className="flex flex-col gap-1">
        {items.map((item) => {
          const active = pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`px-3 py-2 rounded text-sm transition-colors ${
                active ? "bg-signalDim text-signal" : "text-dim hover:text-ink hover:bg-line/40"
              }`}
            >
              {item.label}
            </Link>
          );
        })}
      </nav>
    </aside>
  );
}

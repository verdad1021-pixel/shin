"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const navItems = [
  { href: "/", label: "ダッシュボード", icon: "📊" },
  { href: "/students", label: "名簿・出欠管理", icon: "👥" },
  { href: "/grades", label: "成績管理", icon: "📝" },
  { href: "/schedule", label: "スケジュール", icon: "📅" },
  { href: "/publicity", label: "広報管理", icon: "📰" },
  { href: "/council", label: "生徒会管理", icon: "🏛" },
];

export default function Sidebar() {
  const pathname = usePathname();

  return (
    <aside
      style={{
        width: 240,
        minHeight: "100vh",
        background: "#1e293b",
        color: "#e2e8f0",
        padding: "1.5rem 0",
        position: "fixed",
        left: 0,
        top: 0,
        display: "flex",
        flexDirection: "column",
      }}
    >
      <div style={{ padding: "0 1.25rem", marginBottom: "2rem" }}>
        <h1 style={{ fontSize: "1.125rem", fontWeight: 700, color: "white" }}>
          教師業務サポート
        </h1>
        <p style={{ fontSize: "0.75rem", color: "#94a3b8", marginTop: 4 }}>
          Shin - Teacher&apos;s Assistant
        </p>
      </div>
      <nav style={{ flex: 1 }}>
        {navItems.map((item) => {
          const isActive =
            item.href === "/"
              ? pathname === "/"
              : pathname.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              style={{
                display: "flex",
                alignItems: "center",
                gap: "0.75rem",
                padding: "0.75rem 1.25rem",
                fontSize: "0.875rem",
                color: isActive ? "white" : "#94a3b8",
                background: isActive ? "rgba(59,130,246,0.2)" : "transparent",
                borderLeft: isActive
                  ? "3px solid #3b82f6"
                  : "3px solid transparent",
                textDecoration: "none",
                transition: "all 0.15s",
              }}
            >
              <span style={{ fontSize: "1.125rem" }}>{item.icon}</span>
              {item.label}
            </Link>
          );
        })}
      </nav>
      <div
        style={{
          padding: "1rem 1.25rem",
          borderTop: "1px solid #334155",
          fontSize: "0.75rem",
          color: "#64748b",
        }}
      >
        2026年度
      </div>
    </aside>
  );
}

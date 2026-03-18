"use client";

import { useState, useEffect } from "react";
import { getItem } from "@/lib/storage";
import { ScheduleEvent, Student, AttendanceRecord } from "@/lib/types";
import { sampleEvents, sampleStudents } from "@/lib/sampleData";
import Link from "next/link";

function formatDate(d: Date): string {
  return d.toISOString().split("T")[0];
}

const categoryLabels: Record<string, string> = {
  class: "授業",
  meeting: "会議",
  event: "行事",
  deadline: "締切",
  council: "生徒会",
  publicity: "広報",
  other: "その他",
};

const categoryColors: Record<string, string> = {
  class: "#3b82f6",
  meeting: "#8b5cf6",
  event: "#f59e0b",
  deadline: "#ef4444",
  council: "#22c55e",
  publicity: "#06b6d4",
  other: "#6b7280",
};

export default function Dashboard() {
  const [events, setEvents] = useState<ScheduleEvent[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [attendance, setAttendance] = useState<AttendanceRecord[]>([]);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    const storedEvents = getItem<ScheduleEvent[]>("events", []);
    setEvents(storedEvents.length > 0 ? storedEvents : sampleEvents);
    const storedStudents = getItem<Student[]>("students", []);
    setStudents(storedStudents.length > 0 ? storedStudents : sampleStudents);
    setAttendance(getItem<AttendanceRecord[]>("attendance", []));
  }, []);

  if (!mounted) return null;

  const today = formatDate(new Date());
  const todayEvents = events
    .filter((e) => e.date === today && !e.done)
    .sort((a, b) => (a.time || "").localeCompare(b.time || ""));
  const upcomingEvents = events
    .filter((e) => e.date > today && !e.done)
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(0, 5);
  const overdueEvents = events
    .filter((e) => e.date < today && !e.done)
    .sort((a, b) => a.date.localeCompare(b.date));

  const todayAttendance = attendance.filter((a) => a.date === today);
  const absentToday = todayAttendance.filter((a) => a.status === "absent").length;
  const lateToday = todayAttendance.filter((a) => a.status === "late").length;

  return (
    <div>
      <div style={{ marginBottom: "1.5rem" }}>
        <h1 style={{ fontSize: "1.5rem", fontWeight: 700 }}>ダッシュボード</h1>
        <p style={{ color: "#64748b", fontSize: "0.875rem" }}>
          {new Date().toLocaleDateString("ja-JP", {
            year: "numeric",
            month: "long",
            day: "numeric",
            weekday: "long",
          })}
        </p>
      </div>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
          gap: "1rem",
          marginBottom: "1.5rem",
        }}
      >
        <div className="card">
          <div style={{ fontSize: "0.75rem", color: "#64748b", fontWeight: 600 }}>
            クラス生徒数
          </div>
          <div style={{ fontSize: "2rem", fontWeight: 700 }}>{students.length}</div>
          <div style={{ fontSize: "0.75rem", color: "#64748b" }}>
            {students[0]?.className || "未設定"}
          </div>
        </div>
        <div className="card">
          <div style={{ fontSize: "0.75rem", color: "#64748b", fontWeight: 600 }}>
            本日の欠席
          </div>
          <div
            style={{
              fontSize: "2rem",
              fontWeight: 700,
              color: absentToday > 0 ? "#ef4444" : "#22c55e",
            }}
          >
            {absentToday}名
          </div>
          <div style={{ fontSize: "0.75rem", color: "#64748b" }}>
            遅刻: {lateToday}名
          </div>
        </div>
        <div className="card">
          <div style={{ fontSize: "0.75rem", color: "#64748b", fontWeight: 600 }}>
            今日の予定
          </div>
          <div style={{ fontSize: "2rem", fontWeight: 700 }}>{todayEvents.length}件</div>
        </div>
        <div className="card">
          <div style={{ fontSize: "0.75rem", color: "#64748b", fontWeight: 600 }}>
            期限超過
          </div>
          <div
            style={{
              fontSize: "2rem",
              fontWeight: 700,
              color: overdueEvents.length > 0 ? "#ef4444" : "#22c55e",
            }}
          >
            {overdueEvents.length}件
          </div>
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1.5rem" }}>
        <div className="card">
          <h2 style={{ fontSize: "1rem", fontWeight: 600, marginBottom: "1rem" }}>
            今日の予定
          </h2>
          {todayEvents.length === 0 ? (
            <p style={{ color: "#94a3b8", fontSize: "0.875rem" }}>
              今日の予定はありません
            </p>
          ) : (
            <ul style={{ listStyle: "none", padding: 0, margin: 0 }}>
              {todayEvents.map((ev) => (
                <li
                  key={ev.id}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "0.75rem",
                    padding: "0.5rem 0",
                    borderBottom: "1px solid #f1f5f9",
                  }}
                >
                  <span
                    style={{
                      width: 8,
                      height: 8,
                      borderRadius: "50%",
                      background: categoryColors[ev.category] || "#6b7280",
                      flexShrink: 0,
                    }}
                  />
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: "0.875rem", fontWeight: 500 }}>
                      {ev.title}
                    </div>
                    {ev.description && (
                      <div style={{ fontSize: "0.75rem", color: "#94a3b8" }}>
                        {ev.description}
                      </div>
                    )}
                  </div>
                  {ev.time && (
                    <span style={{ fontSize: "0.75rem", color: "#64748b" }}>
                      {ev.time}
                    </span>
                  )}
                  <span
                    style={{
                      fontSize: "0.625rem",
                      padding: "2px 6px",
                      borderRadius: 4,
                      background: categoryColors[ev.category] + "20",
                      color: categoryColors[ev.category],
                      fontWeight: 600,
                    }}
                  >
                    {categoryLabels[ev.category]}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="card">
          <h2 style={{ fontSize: "1rem", fontWeight: 600, marginBottom: "1rem" }}>
            今後の予定
          </h2>
          {upcomingEvents.length === 0 ? (
            <p style={{ color: "#94a3b8", fontSize: "0.875rem" }}>
              今後の予定はありません
            </p>
          ) : (
            <ul style={{ listStyle: "none", padding: 0, margin: 0 }}>
              {upcomingEvents.map((ev) => (
                <li
                  key={ev.id}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "0.75rem",
                    padding: "0.5rem 0",
                    borderBottom: "1px solid #f1f5f9",
                  }}
                >
                  <span
                    style={{
                      fontSize: "0.75rem",
                      color: "#64748b",
                      minWidth: 70,
                    }}
                  >
                    {new Date(ev.date + "T00:00:00").toLocaleDateString("ja-JP", {
                      month: "short",
                      day: "numeric",
                    })}
                  </span>
                  <span
                    style={{
                      width: 8,
                      height: 8,
                      borderRadius: "50%",
                      background: categoryColors[ev.category] || "#6b7280",
                      flexShrink: 0,
                    }}
                  />
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: "0.875rem" }}>{ev.title}</div>
                  </div>
                  <span
                    style={{
                      fontSize: "0.625rem",
                      padding: "2px 6px",
                      borderRadius: 4,
                      background: categoryColors[ev.category] + "20",
                      color: categoryColors[ev.category],
                      fontWeight: 600,
                    }}
                  >
                    {categoryLabels[ev.category]}
                  </span>
                </li>
              ))}
            </ul>
          )}
          <div style={{ marginTop: "1rem" }}>
            <Link href="/schedule" style={{ fontSize: "0.875rem", color: "#3b82f6" }}>
              すべての予定を見る →
            </Link>
          </div>
        </div>

        {overdueEvents.length > 0 && (
          <div className="card" style={{ borderColor: "#fecaca" }}>
            <h2
              style={{
                fontSize: "1rem",
                fontWeight: 600,
                marginBottom: "1rem",
                color: "#ef4444",
              }}
            >
              期限超過の予定
            </h2>
            <ul style={{ listStyle: "none", padding: 0, margin: 0 }}>
              {overdueEvents.map((ev) => (
                <li
                  key={ev.id}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "0.75rem",
                    padding: "0.5rem 0",
                    borderBottom: "1px solid #fef2f2",
                  }}
                >
                  <span style={{ fontSize: "0.75rem", color: "#ef4444", minWidth: 70 }}>
                    {new Date(ev.date + "T00:00:00").toLocaleDateString("ja-JP", {
                      month: "short",
                      day: "numeric",
                    })}
                  </span>
                  <div style={{ flex: 1, fontSize: "0.875rem" }}>{ev.title}</div>
                </li>
              ))}
            </ul>
          </div>
        )}

        <div className="card">
          <h2 style={{ fontSize: "1rem", fontWeight: 600, marginBottom: "1rem" }}>
            クイックアクセス
          </h2>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "1fr 1fr",
              gap: "0.5rem",
            }}
          >
            <Link href="/students" className="btn-secondary" style={{ textAlign: "center", textDecoration: "none" }}>
              出欠入力
            </Link>
            <Link href="/grades" className="btn-secondary" style={{ textAlign: "center", textDecoration: "none" }}>
              成績入力
            </Link>
            <Link href="/publicity" className="btn-secondary" style={{ textAlign: "center", textDecoration: "none" }}>
              お知らせ作成
            </Link>
            <Link href="/council" className="btn-secondary" style={{ textAlign: "center", textDecoration: "none" }}>
              議事録作成
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

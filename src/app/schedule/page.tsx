"use client";

import { useState, useEffect } from "react";
import { getItem, setItem, generateId } from "@/lib/storage";
import { ScheduleEvent } from "@/lib/types";
import { sampleEvents } from "@/lib/sampleData";

const STORAGE_KEY = "events";

type Category = ScheduleEvent["category"];

const CATEGORY_LABELS: Record<Category, string> = {
  class: "授業",
  meeting: "会議",
  event: "行事",
  deadline: "締切",
  council: "生徒会",
  publicity: "広報",
  other: "その他",
};

const CATEGORY_COLORS: Record<Category, string> = {
  class: "#3b82f6",
  meeting: "#8b5cf6",
  event: "#f59e0b",
  deadline: "#ef4444",
  council: "#22c55e",
  publicity: "#06b6d4",
  other: "#6b7280",
};

const ALL_CATEGORIES: Category[] = ["class", "meeting", "event", "deadline", "council", "publicity", "other"];

const WEEKDAYS = ["日", "月", "火", "水", "木", "金", "土"];

type FormState = {
  title: string;
  date: string;
  endDate: string;
  time: string;
  category: Category;
  description: string;
};

function emptyForm(defaultDate?: string): FormState {
  return {
    title: "",
    date: defaultDate ?? "",
    endDate: "",
    time: "",
    category: "event",
    description: "",
  };
}

function toDateString(year: number, month: number, day: number): string {
  return `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

function formatDateJa(dateStr: string): string {
  const [y, m, d] = dateStr.split("-").map(Number);
  return `${y}年${m}月${d}日`;
}

export default function SchedulePage() {
  const today = new Date();
  const todayStr = toDateString(today.getFullYear(), today.getMonth(), today.getDate());

  const [events, setEvents] = useState<ScheduleEvent[]>([]);
  const [viewYear, setViewYear] = useState(today.getFullYear());
  const [viewMonth, setViewMonth] = useState(today.getMonth()); // 0-based
  const [selectedDate, setSelectedDate] = useState<string | null>(todayStr);
  const [activeCategories, setActiveCategories] = useState<Set<Category>>(new Set(ALL_CATEGORIES));
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState<FormState>(emptyForm(todayStr));
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);

  useEffect(() => {
    const stored = getItem<ScheduleEvent[]>(STORAGE_KEY, []);
    if (stored.length === 0) {
      setEvents(sampleEvents);
      setItem(STORAGE_KEY, sampleEvents);
    } else {
      setEvents(stored);
    }
  }, []);

  function save(updated: ScheduleEvent[]) {
    setEvents(updated);
    setItem(STORAGE_KEY, updated);
  }

  function toggleCategory(cat: Category) {
    setActiveCategories((prev) => {
      const next = new Set(prev);
      if (next.has(cat)) {
        if (next.size === 1) return next; // keep at least one
        next.delete(cat);
      } else {
        next.add(cat);
      }
      return next;
    });
  }

  function openForm() {
    setForm(emptyForm(selectedDate ?? todayStr));
    setShowForm(true);
  }

  function closeForm() {
    setShowForm(false);
    setForm(emptyForm(todayStr));
  }

  function submitForm() {
    if (!form.title.trim() || !form.date) return;
    const newEvent: ScheduleEvent = {
      id: generateId(),
      title: form.title.trim(),
      date: form.date,
      endDate: form.endDate || undefined,
      time: form.time || undefined,
      category: form.category,
      description: form.description.trim(),
      done: false,
    };
    save([...events, newEvent]);
    closeForm();
  }

  function toggleDone(id: string) {
    save(events.map((e) => (e.id === id ? { ...e, done: !e.done } : e)));
  }

  function deleteEvent(id: string) {
    save(events.filter((e) => e.id !== id));
    setDeleteConfirmId(null);
  }

  function prevMonth() {
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
  }

  function nextMonth() {
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
  }

  // Calendar grid
  const firstDay = new Date(viewYear, viewMonth, 1).getDay(); // 0=Sun
  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
  const calendarCells: (number | null)[] = [];
  for (let i = 0; i < firstDay; i++) calendarCells.push(null);
  for (let d = 1; d <= daysInMonth; d++) calendarCells.push(d);
  // pad to full weeks
  while (calendarCells.length % 7 !== 0) calendarCells.push(null);

  // Events indexed by date
  const eventsByDate: Record<string, ScheduleEvent[]> = {};
  for (const e of events) {
    if (!activeCategories.has(e.category)) continue;
    // Add to every date in range (endDate support)
    const start = e.date;
    const end = e.endDate ?? e.date;
    // iterate days in range
    let cur = new Date(start + "T00:00:00");
    const endD = new Date(end + "T00:00:00");
    while (cur <= endD) {
      const ds = toDateString(cur.getFullYear(), cur.getMonth(), cur.getDate());
      if (!eventsByDate[ds]) eventsByDate[ds] = [];
      // avoid duplicate entries for multi-day (only add original event once per date)
      if (!eventsByDate[ds].find((x) => x.id === e.id)) {
        eventsByDate[ds].push(e);
      }
      cur.setDate(cur.getDate() + 1);
    }
  }

  // List panel: show selected date events, or whole month if no date selected
  const listEvents = (() => {
    if (selectedDate) {
      return (eventsByDate[selectedDate] ?? []).slice().sort((a, b) => {
        if (a.time && b.time) return a.time.localeCompare(b.time);
        if (a.time) return -1;
        if (b.time) return 1;
        return 0;
      });
    }
    // whole month
    const monthPrefix = `${viewYear}-${String(viewMonth + 1).padStart(2, "0")}`;
    return events
      .filter((e) => e.date.startsWith(monthPrefix) && activeCategories.has(e.category))
      .slice()
      .sort((a, b) => {
        const dc = a.date.localeCompare(b.date);
        if (dc !== 0) return dc;
        if (a.time && b.time) return a.time.localeCompare(b.time);
        if (a.time) return -1;
        if (b.time) return 1;
        return 0;
      });
  })();

  const listTitle = selectedDate
    ? `${formatDateJa(selectedDate)} の予定`
    : `${viewYear}年${viewMonth + 1}月 の予定一覧`;

  return (
    <div style={{ padding: "24px", maxWidth: "960px", margin: "0 auto" }}>
      {/* Header */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "24px" }}>
        <div>
          <h1 style={{ fontSize: "24px", fontWeight: "bold", margin: 0 }}>スケジュール・行事管理</h1>
          <p style={{ color: "#64748b", margin: "4px 0 0", fontSize: "14px" }}>年間行事・校務日程の管理</p>
        </div>
        <button className="btn-primary" onClick={openForm}>
          ＋ 予定を追加
        </button>
      </div>

      {/* Category filter */}
      <div className="card" style={{ marginBottom: "16px" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap" }}>
          <span style={{ fontSize: "13px", fontWeight: "600", color: "#475569", whiteSpace: "nowrap" }}>カテゴリ絞り込み：</span>
          {ALL_CATEGORIES.map((cat) => {
            const active = activeCategories.has(cat);
            return (
              <button
                key={cat}
                onClick={() => toggleCategory(cat)}
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "5px",
                  padding: "4px 12px",
                  borderRadius: "9999px",
                  fontSize: "13px",
                  fontWeight: "500",
                  cursor: "pointer",
                  border: `1.5px solid ${CATEGORY_COLORS[cat]}`,
                  background: active ? CATEGORY_COLORS[cat] : "#fff",
                  color: active ? "#fff" : CATEGORY_COLORS[cat],
                  transition: "all 0.15s",
                }}
              >
                {CATEGORY_LABELS[cat]}
              </button>
            );
          })}
          <button
            className="btn-secondary"
            style={{ fontSize: "12px", marginLeft: "auto" }}
            onClick={() => setActiveCategories(new Set(ALL_CATEGORIES))}
          >
            すべて表示
          </button>
        </div>
      </div>

      {/* Calendar */}
      <div className="card" style={{ marginBottom: "20px" }}>
        {/* Month navigation */}
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "16px" }}>
          <button
            className="btn-secondary"
            style={{ padding: "6px 14px", fontSize: "18px", lineHeight: 1 }}
            onClick={prevMonth}
            aria-label="前の月"
          >
            ‹
          </button>
          <h2 style={{ margin: 0, fontSize: "20px", fontWeight: "bold" }}>
            {viewYear}年{viewMonth + 1}月
          </h2>
          <button
            className="btn-secondary"
            style={{ padding: "6px 14px", fontSize: "18px", lineHeight: 1 }}
            onClick={nextMonth}
            aria-label="次の月"
          >
            ›
          </button>
        </div>

        {/* Weekday header */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: "2px", marginBottom: "4px" }}>
          {WEEKDAYS.map((w, i) => (
            <div
              key={w}
              style={{
                textAlign: "center",
                fontSize: "12px",
                fontWeight: "600",
                padding: "4px 0",
                color: i === 0 ? "#ef4444" : i === 6 ? "#3b82f6" : "#64748b",
              }}
            >
              {w}
            </div>
          ))}
        </div>

        {/* Days grid */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: "2px" }}>
          {calendarCells.map((day, idx) => {
            if (day === null) {
              return <div key={`empty-${idx}`} style={{ minHeight: "72px" }} />;
            }
            const colIdx = idx % 7;
            const dateStr = toDateString(viewYear, viewMonth, day);
            const isToday = dateStr === todayStr;
            const isSelected = dateStr === selectedDate;
            const dayEvents = eventsByDate[dateStr] ?? [];

            return (
              <div
                key={dateStr}
                onClick={() => setSelectedDate((prev) => (prev === dateStr ? null : dateStr))}
                style={{
                  minHeight: "72px",
                  padding: "4px",
                  borderRadius: "6px",
                  cursor: "pointer",
                  background: isSelected ? "#eff6ff" : isToday ? "#fefce8" : "#fff",
                  border: isSelected
                    ? "2px solid #3b82f6"
                    : isToday
                    ? "2px solid #fbbf24"
                    : "1px solid #e2e8f0",
                  transition: "background 0.1s",
                }}
              >
                <div
                  style={{
                    fontSize: "13px",
                    fontWeight: isToday ? "700" : "500",
                    color:
                      colIdx === 0
                        ? "#ef4444"
                        : colIdx === 6
                        ? "#3b82f6"
                        : isToday
                        ? "#ca8a04"
                        : "#1e293b",
                    marginBottom: "3px",
                  }}
                >
                  {day}
                </div>
                {/* Event dots */}
                <div style={{ display: "flex", flexWrap: "wrap", gap: "2px" }}>
                  {dayEvents.slice(0, 5).map((ev) => (
                    <span
                      key={ev.id}
                      title={ev.title}
                      style={{
                        display: "inline-block",
                        width: "8px",
                        height: "8px",
                        borderRadius: "50%",
                        background: CATEGORY_COLORS[ev.category],
                        opacity: ev.done ? 0.4 : 1,
                      }}
                    />
                  ))}
                  {dayEvents.length > 5 && (
                    <span style={{ fontSize: "9px", color: "#94a3b8" }}>+{dayEvents.length - 5}</span>
                  )}
                </div>
                {/* Show up to 2 event titles on desktop */}
                <div style={{ marginTop: "2px" }}>
                  {dayEvents.slice(0, 2).map((ev) => (
                    <div
                      key={ev.id}
                      style={{
                        fontSize: "10px",
                        lineHeight: "1.2",
                        color: CATEGORY_COLORS[ev.category],
                        overflow: "hidden",
                        whiteSpace: "nowrap",
                        textOverflow: "ellipsis",
                        maxWidth: "100%",
                        opacity: ev.done ? 0.5 : 1,
                        textDecoration: ev.done ? "line-through" : "none",
                      }}
                    >
                      {ev.title}
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>

        {/* Click hint */}
        <p style={{ marginTop: "10px", marginBottom: 0, fontSize: "12px", color: "#94a3b8", textAlign: "center" }}>
          日付をクリックして予定を絞り込み（再クリックで解除）
        </p>
      </div>

      {/* Add Event Form */}
      {showForm && (
        <div className="card" style={{ marginBottom: "24px", border: "2px solid #3b82f6" }}>
          <h2 style={{ fontSize: "18px", fontWeight: "bold", marginTop: 0, marginBottom: "16px" }}>
            予定を追加
          </h2>
          <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
            <div>
              <label style={{ display: "block", fontSize: "14px", fontWeight: "500", marginBottom: "4px" }}>
                タイトル <span style={{ color: "#ef4444" }}>*</span>
              </label>
              <input
                className="input"
                style={{ width: "100%", boxSizing: "border-box" }}
                placeholder="予定のタイトルを入力"
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
              />
            </div>

            <div style={{ display: "flex", gap: "12px", flexWrap: "wrap" }}>
              <div style={{ flex: "1", minWidth: "160px" }}>
                <label style={{ display: "block", fontSize: "14px", fontWeight: "500", marginBottom: "4px" }}>
                  日付 <span style={{ color: "#ef4444" }}>*</span>
                </label>
                <input
                  type="date"
                  className="input"
                  style={{ width: "100%", boxSizing: "border-box" }}
                  value={form.date}
                  onChange={(e) => setForm({ ...form, date: e.target.value })}
                />
              </div>
              <div style={{ flex: "1", minWidth: "160px" }}>
                <label style={{ display: "block", fontSize: "14px", fontWeight: "500", marginBottom: "4px" }}>
                  終了日（任意・複数日の場合）
                </label>
                <input
                  type="date"
                  className="input"
                  style={{ width: "100%", boxSizing: "border-box" }}
                  value={form.endDate}
                  min={form.date}
                  onChange={(e) => setForm({ ...form, endDate: e.target.value })}
                />
              </div>
              <div style={{ flex: "1", minWidth: "120px" }}>
                <label style={{ display: "block", fontSize: "14px", fontWeight: "500", marginBottom: "4px" }}>
                  時刻（任意）
                </label>
                <input
                  type="time"
                  className="input"
                  style={{ width: "100%", boxSizing: "border-box" }}
                  value={form.time}
                  onChange={(e) => setForm({ ...form, time: e.target.value })}
                />
              </div>
            </div>

            <div>
              <label style={{ display: "block", fontSize: "14px", fontWeight: "500", marginBottom: "4px" }}>
                カテゴリ
              </label>
              <select
                className="select"
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value as Category })}
                style={{ minWidth: "160px" }}
              >
                {ALL_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {CATEGORY_LABELS[cat]}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label style={{ display: "block", fontSize: "14px", fontWeight: "500", marginBottom: "4px" }}>
                メモ・説明
              </label>
              <textarea
                className="textarea"
                style={{ width: "100%", boxSizing: "border-box", minHeight: "80px", fontFamily: "inherit" }}
                placeholder="詳細・備考（任意）"
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
              />
            </div>

            <div style={{ display: "flex", gap: "10px", justifyContent: "flex-end" }}>
              <button className="btn-secondary" onClick={closeForm}>
                キャンセル
              </button>
              <button
                className="btn-primary"
                onClick={submitForm}
                disabled={!form.title.trim() || !form.date}
                style={{ opacity: !form.title.trim() || !form.date ? 0.5 : 1 }}
              >
                追加する
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Event List */}
      <div className="card">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px" }}>
          <h2 style={{ fontSize: "18px", fontWeight: "bold", margin: 0 }}>{listTitle}</h2>
          <span style={{ fontSize: "13px", color: "#64748b" }}>{listEvents.length}件</span>
        </div>

        {listEvents.length === 0 ? (
          <div style={{ textAlign: "center", padding: "32px 24px", color: "#94a3b8" }}>
            <div style={{ fontSize: "32px", marginBottom: "10px" }}>📅</div>
            <p style={{ margin: 0, fontSize: "14px" }}>
              {selectedDate ? "この日の予定はありません" : "この月の予定はありません"}
            </p>
            <p style={{ margin: "6px 0 0", fontSize: "13px" }}>「予定を追加」ボタンから追加できます</p>
          </div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
            {listEvents.map((ev) => (
              <div
                key={ev.id}
                style={{
                  display: "flex",
                  alignItems: "flex-start",
                  gap: "12px",
                  padding: "12px",
                  borderRadius: "8px",
                  background: ev.done ? "#f8fafc" : "#fff",
                  border: `1px solid ${ev.done ? "#e2e8f0" : CATEGORY_COLORS[ev.category] + "40"}`,
                  borderLeft: `4px solid ${CATEGORY_COLORS[ev.category]}`,
                  opacity: ev.done ? 0.75 : 1,
                }}
              >
                {/* Done toggle */}
                <input
                  type="checkbox"
                  checked={ev.done}
                  onChange={() => toggleDone(ev.id)}
                  style={{ marginTop: "2px", cursor: "pointer", width: "16px", height: "16px", flexShrink: 0 }}
                  title={ev.done ? "未完了に戻す" : "完了にする"}
                />

                {/* Event info */}
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap", marginBottom: "4px" }}>
                    <span
                      style={{
                        display: "inline-block",
                        padding: "1px 8px",
                        borderRadius: "9999px",
                        fontSize: "11px",
                        fontWeight: "600",
                        background: CATEGORY_COLORS[ev.category] + "20",
                        color: CATEGORY_COLORS[ev.category],
                        border: `1px solid ${CATEGORY_COLORS[ev.category]}40`,
                      }}
                    >
                      {CATEGORY_LABELS[ev.category]}
                    </span>
                    <span style={{ fontSize: "13px", color: "#64748b" }}>
                      {formatDateJa(ev.date)}
                      {ev.endDate && ev.endDate !== ev.date && ` 〜 ${formatDateJa(ev.endDate)}`}
                      {ev.time && ` ${ev.time}`}
                    </span>
                    {ev.done && (
                      <span
                        style={{
                          display: "inline-block",
                          padding: "1px 8px",
                          borderRadius: "9999px",
                          fontSize: "11px",
                          fontWeight: "600",
                          background: "#f0fdf4",
                          color: "#22c55e",
                          border: "1px solid #bbf7d0",
                        }}
                      >
                        完了
                      </span>
                    )}
                  </div>
                  <p
                    style={{
                      margin: 0,
                      fontSize: "15px",
                      fontWeight: "600",
                      color: ev.done ? "#94a3b8" : "#1e293b",
                      textDecoration: ev.done ? "line-through" : "none",
                    }}
                  >
                    {ev.title}
                  </p>
                  {ev.description && (
                    <p style={{ margin: "4px 0 0", fontSize: "13px", color: "#64748b", whiteSpace: "pre-line" }}>
                      {ev.description}
                    </p>
                  )}
                </div>

                {/* Delete */}
                <div style={{ flexShrink: 0 }}>
                  {deleteConfirmId === ev.id ? (
                    <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: "4px" }}>
                      <span style={{ fontSize: "12px", color: "#ef4444", whiteSpace: "nowrap" }}>削除しますか？</span>
                      <div style={{ display: "flex", gap: "4px" }}>
                        <button
                          className="btn-danger"
                          style={{ fontSize: "12px", padding: "4px 8px" }}
                          onClick={() => deleteEvent(ev.id)}
                        >
                          削除
                        </button>
                        <button
                          className="btn-secondary"
                          style={{ fontSize: "12px", padding: "4px 8px" }}
                          onClick={() => setDeleteConfirmId(null)}
                        >
                          戻る
                        </button>
                      </div>
                    </div>
                  ) : (
                    <button
                      className="btn-danger"
                      style={{ fontSize: "12px", padding: "4px 8px" }}
                      onClick={() => setDeleteConfirmId(ev.id)}
                    >
                      削除
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Category Color Legend */}
      <div className="card" style={{ marginTop: "20px" }}>
        <h3 style={{ fontSize: "14px", fontWeight: "600", margin: "0 0 12px", color: "#475569" }}>カテゴリ凡例</h3>
        <div style={{ display: "flex", flexWrap: "wrap", gap: "12px" }}>
          {ALL_CATEGORIES.map((cat) => (
            <div key={cat} style={{ display: "flex", alignItems: "center", gap: "6px" }}>
              <span
                style={{
                  display: "inline-block",
                  width: "12px",
                  height: "12px",
                  borderRadius: "50%",
                  background: CATEGORY_COLORS[cat],
                  flexShrink: 0,
                }}
              />
              <span style={{ fontSize: "13px", color: "#475569" }}>{CATEGORY_LABELS[cat]}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

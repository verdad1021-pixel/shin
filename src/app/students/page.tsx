"use client";

import { useState, useEffect } from "react";
import { getItem, setItem, generateId } from "@/lib/storage";
import { Student, AttendanceRecord } from "@/lib/types";
import { sampleStudents } from "@/lib/sampleData";

const STUDENTS_KEY = "students";
const ATTENDANCE_KEY = "attendance";

type AttendanceStatus = AttendanceRecord["status"];

const STATUS_OPTIONS: { value: AttendanceStatus; label: string }[] = [
  { value: "present", label: "出席" },
  { value: "absent", label: "欠席" },
  { value: "late", label: "遅刻" },
  { value: "earlyLeave", label: "早退" },
  { value: "official", label: "公欠" },
];

const STATUS_COLORS: Record<AttendanceStatus, string> = {
  present: "#22c55e",
  absent: "#ef4444",
  late: "#f59e0b",
  earlyLeave: "#f59e0b",
  official: "#3b82f6",
};

function todayString(): string {
  return new Date().toISOString().split("T")[0];
}

type StudentFormState = {
  name: string;
  nameKana: string;
  number: string;
  className: string;
  notes: string;
};

const emptyStudentForm = (): StudentFormState => ({
  name: "",
  nameKana: "",
  number: "",
  className: "2年3組",
  notes: "",
});

type AttendanceDraft = Record<string, { status: AttendanceStatus; note: string }>;

export default function StudentsPage() {
  const [tab, setTab] = useState<"roster" | "attendance">("roster");

  // --- 名簿 state ---
  const [students, setStudents] = useState<Student[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<StudentFormState>(emptyStudentForm());
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);

  // --- 出欠 state ---
  const [date, setDate] = useState<string>(todayString());
  const [allAttendance, setAllAttendance] = useState<AttendanceRecord[]>([]);
  const [draft, setDraft] = useState<AttendanceDraft>({});
  const [saved, setSaved] = useState(false);

  // Load from localStorage on mount
  useEffect(() => {
    const stored = getItem<Student[]>(STUDENTS_KEY, []);
    setStudents(stored.length > 0 ? stored : sampleStudents);
    setAllAttendance(getItem<AttendanceRecord[]>(ATTENDANCE_KEY, []));
  }, []);

  // Sync draft when date or students change
  useEffect(() => {
    const existing = allAttendance.filter((r) => r.date === date);
    const next: AttendanceDraft = {};
    for (const s of students) {
      const record = existing.find((r) => r.studentId === s.id);
      next[s.id] = record
        ? { status: record.status, note: record.note }
        : { status: "present", note: "" };
    }
    setDraft(next);
    setSaved(false);
  }, [date, students, allAttendance]);

  // --- 名簿 helpers ---
  function saveStudents(updated: Student[]) {
    setStudents(updated);
    setItem(STUDENTS_KEY, updated);
  }

  function openCreateForm() {
    setEditingId(null);
    setForm(emptyStudentForm());
    setShowForm(true);
  }

  function openEditForm(s: Student) {
    setEditingId(s.id);
    setForm({
      name: s.name,
      nameKana: s.nameKana,
      number: String(s.number),
      className: s.className,
      notes: s.notes,
    });
    setShowForm(true);
  }

  function closeForm() {
    setShowForm(false);
    setEditingId(null);
    setForm(emptyStudentForm());
  }

  function submitForm() {
    const trimmed = {
      name: form.name.trim(),
      nameKana: form.nameKana.trim(),
      number: parseInt(form.number, 10),
      className: form.className.trim(),
      notes: form.notes.trim(),
    };
    if (!trimmed.name || !trimmed.nameKana || isNaN(trimmed.number)) return;

    if (editingId) {
      saveStudents(
        students.map((s) =>
          s.id === editingId ? { ...s, ...trimmed } : s
        )
      );
    } else {
      const newStudent: Student = { id: generateId(), ...trimmed };
      saveStudents(
        [...students, newStudent].sort((a, b) => a.number - b.number)
      );
    }
    closeForm();
  }

  function deleteStudent(id: string) {
    saveStudents(students.filter((s) => s.id !== id));
    setDeleteConfirmId(null);
  }

  // --- 出欠 helpers ---
  function updateDraft(studentId: string, field: "status" | "note", value: string) {
    setDraft((prev) => ({
      ...prev,
      [studentId]: {
        ...prev[studentId],
        [field]: value,
      },
    }));
    setSaved(false);
  }

  function saveAttendance() {
    const others = allAttendance.filter((r) => r.date !== date);
    const todays: AttendanceRecord[] = students.map((s) => {
      const existing = allAttendance.find(
        (r) => r.date === date && r.studentId === s.id
      );
      return {
        id: existing?.id ?? generateId(),
        date,
        studentId: s.id,
        status: draft[s.id]?.status ?? "present",
        note: draft[s.id]?.note ?? "",
      };
    });
    const updated = [...others, ...todays];
    setAllAttendance(updated);
    setItem(ATTENDANCE_KEY, updated);
    setSaved(true);
  }

  // Summary counts
  const summaryCounts = STATUS_OPTIONS.map(({ value, label }) => ({
    value,
    label,
    count: students.filter((s) => draft[s.id]?.status === value).length,
  }));

  const sortedStudents = [...students].sort((a, b) => a.number - b.number);

  const isFormValid =
    form.name.trim() &&
    form.nameKana.trim() &&
    form.number.trim() &&
    !isNaN(parseInt(form.number, 10));

  return (
    <div style={{ padding: "24px", maxWidth: "1000px", margin: "0 auto" }}>
      {/* Page header */}
      <div style={{ marginBottom: "24px" }}>
        <h1 style={{ fontSize: "24px", fontWeight: "bold", margin: 0 }}>
          名簿・出欠管理
        </h1>
        <p style={{ color: "#64748b", margin: "4px 0 0", fontSize: "14px" }}>
          生徒名簿の管理と出欠記録
        </p>
      </div>

      {/* Tabs */}
      <div
        style={{
          display: "flex",
          borderBottom: "2px solid #e2e8f0",
          marginBottom: "24px",
          gap: "0",
        }}
      >
        {(["roster", "attendance"] as const).map((t) => {
          const label = t === "roster" ? "名簿" : "出欠";
          const active = tab === t;
          return (
            <button
              key={t}
              onClick={() => setTab(t)}
              style={{
                padding: "10px 24px",
                fontSize: "15px",
                fontWeight: active ? "700" : "500",
                color: active ? "#3b82f6" : "#64748b",
                background: "none",
                border: "none",
                borderBottom: active ? "2px solid #3b82f6" : "2px solid transparent",
                marginBottom: "-2px",
                cursor: "pointer",
                transition: "color 0.15s",
              }}
            >
              {label}
            </button>
          );
        })}
      </div>

      {/* ===================== 名簿タブ ===================== */}
      {tab === "roster" && (
        <div>
          {/* Roster header */}
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              marginBottom: "16px",
              flexWrap: "wrap",
              gap: "12px",
            }}
          >
            <span style={{ fontSize: "14px", color: "#64748b" }}>
              生徒数：<strong style={{ color: "#0f172a" }}>{students.length}名</strong>
            </span>
            <button className="btn-primary" onClick={openCreateForm}>
              ＋ 生徒を追加
            </button>
          </div>

          {/* Add/Edit form */}
          {showForm && (
            <div
              className="card"
              style={{ marginBottom: "20px", border: "2px solid #3b82f6" }}
            >
              <h2
                style={{
                  fontSize: "16px",
                  fontWeight: "bold",
                  marginTop: 0,
                  marginBottom: "16px",
                }}
              >
                {editingId ? "生徒情報を編集" : "新規生徒登録"}
              </h2>

              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
                  gap: "14px",
                  marginBottom: "16px",
                }}
              >
                <div>
                  <label
                    style={{
                      display: "block",
                      fontSize: "13px",
                      fontWeight: "600",
                      marginBottom: "4px",
                    }}
                  >
                    出席番号 <span style={{ color: "#ef4444" }}>*</span>
                  </label>
                  <input
                    className="input"
                    type="number"
                    min="1"
                    placeholder="1"
                    value={form.number}
                    onChange={(e) => setForm({ ...form, number: e.target.value })}
                    style={{ width: "100%", boxSizing: "border-box" }}
                  />
                </div>

                <div>
                  <label
                    style={{
                      display: "block",
                      fontSize: "13px",
                      fontWeight: "600",
                      marginBottom: "4px",
                    }}
                  >
                    氏名 <span style={{ color: "#ef4444" }}>*</span>
                  </label>
                  <input
                    className="input"
                    placeholder="山田 太郎"
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    style={{ width: "100%", boxSizing: "border-box" }}
                  />
                </div>

                <div>
                  <label
                    style={{
                      display: "block",
                      fontSize: "13px",
                      fontWeight: "600",
                      marginBottom: "4px",
                    }}
                  >
                    フリガナ <span style={{ color: "#ef4444" }}>*</span>
                  </label>
                  <input
                    className="input"
                    placeholder="ヤマダ タロウ"
                    value={form.nameKana}
                    onChange={(e) => setForm({ ...form, nameKana: e.target.value })}
                    style={{ width: "100%", boxSizing: "border-box" }}
                  />
                </div>

                <div>
                  <label
                    style={{
                      display: "block",
                      fontSize: "13px",
                      fontWeight: "600",
                      marginBottom: "4px",
                    }}
                  >
                    クラス
                  </label>
                  <input
                    className="input"
                    placeholder="2年3組"
                    value={form.className}
                    onChange={(e) => setForm({ ...form, className: e.target.value })}
                    style={{ width: "100%", boxSizing: "border-box" }}
                  />
                </div>

                <div style={{ gridColumn: "1 / -1" }}>
                  <label
                    style={{
                      display: "block",
                      fontSize: "13px",
                      fontWeight: "600",
                      marginBottom: "4px",
                    }}
                  >
                    備考
                  </label>
                  <input
                    className="input"
                    placeholder="特記事項があれば入力"
                    value={form.notes}
                    onChange={(e) => setForm({ ...form, notes: e.target.value })}
                    style={{ width: "100%", boxSizing: "border-box" }}
                  />
                </div>
              </div>

              <div style={{ display: "flex", gap: "10px", justifyContent: "flex-end" }}>
                <button className="btn-secondary" onClick={closeForm}>
                  キャンセル
                </button>
                <button
                  className="btn-primary"
                  onClick={submitForm}
                  disabled={!isFormValid}
                  style={{ opacity: isFormValid ? 1 : 0.5 }}
                >
                  {editingId ? "更新する" : "登録する"}
                </button>
              </div>
            </div>
          )}

          {/* Roster table */}
          {students.length === 0 ? (
            <div
              className="card"
              style={{ textAlign: "center", padding: "48px 24px", color: "#94a3b8" }}
            >
              <p style={{ margin: 0, fontSize: "15px" }}>
                生徒が登録されていません
              </p>
              <p style={{ margin: "8px 0 0", fontSize: "13px" }}>
                「生徒を追加」ボタンから生徒を登録してください
              </p>
            </div>
          ) : (
            <div className="card" style={{ padding: 0, overflow: "hidden" }}>
              <div style={{ overflowX: "auto" }}>
                <table
                  style={{
                    width: "100%",
                    borderCollapse: "collapse",
                    fontSize: "14px",
                  }}
                >
                  <thead>
                    <tr
                      style={{
                        background: "#f8fafc",
                        borderBottom: "2px solid #e2e8f0",
                      }}
                    >
                      {[
                        { label: "出席番号", width: "80px" },
                        { label: "氏名", width: undefined },
                        { label: "フリガナ", width: undefined },
                        { label: "クラス", width: "100px" },
                        { label: "備考", width: undefined },
                        { label: "操作", width: "120px" },
                      ].map(({ label, width }) => (
                        <th
                          key={label}
                          style={{
                            padding: "12px 16px",
                            textAlign: "left",
                            fontWeight: "600",
                            color: "#475569",
                            fontSize: "13px",
                            width,
                            whiteSpace: "nowrap",
                          }}
                        >
                          {label}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {sortedStudents.map((s, idx) => (
                      <tr
                        key={s.id}
                        style={{
                          borderBottom: "1px solid #e2e8f0",
                          background: idx % 2 === 0 ? "#ffffff" : "#f8fafc",
                          transition: "background 0.1s",
                        }}
                      >
                        <td
                          style={{
                            padding: "12px 16px",
                            textAlign: "center",
                            fontWeight: "600",
                            color: "#3b82f6",
                          }}
                        >
                          {s.number}
                        </td>
                        <td style={{ padding: "12px 16px", fontWeight: "500" }}>
                          {s.name}
                        </td>
                        <td style={{ padding: "12px 16px", color: "#64748b", fontSize: "13px" }}>
                          {s.nameKana}
                        </td>
                        <td style={{ padding: "12px 16px", color: "#475569" }}>
                          {s.className}
                        </td>
                        <td
                          style={{
                            padding: "12px 16px",
                            color: "#64748b",
                            fontSize: "13px",
                            maxWidth: "200px",
                            overflow: "hidden",
                            textOverflow: "ellipsis",
                            whiteSpace: "nowrap",
                          }}
                        >
                          {s.notes || <span style={{ color: "#cbd5e1" }}>—</span>}
                        </td>
                        <td style={{ padding: "12px 16px" }}>
                          {deleteConfirmId === s.id ? (
                            <div style={{ display: "flex", gap: "6px", alignItems: "center" }}>
                              <button
                                className="btn-danger"
                                style={{ fontSize: "12px", padding: "4px 10px" }}
                                onClick={() => deleteStudent(s.id)}
                              >
                                削除
                              </button>
                              <button
                                className="btn-secondary"
                                style={{ fontSize: "12px", padding: "4px 10px" }}
                                onClick={() => setDeleteConfirmId(null)}
                              >
                                取消
                              </button>
                            </div>
                          ) : (
                            <div style={{ display: "flex", gap: "6px" }}>
                              <button
                                className="btn-secondary"
                                style={{ fontSize: "12px", padding: "4px 10px" }}
                                onClick={() => openEditForm(s)}
                              >
                                編集
                              </button>
                              <button
                                className="btn-danger"
                                style={{ fontSize: "12px", padding: "4px 10px" }}
                                onClick={() => setDeleteConfirmId(s.id)}
                              >
                                削除
                              </button>
                            </div>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ===================== 出欠タブ ===================== */}
      {tab === "attendance" && (
        <div>
          {/* Date picker + save */}
          <div
            className="card"
            style={{
              marginBottom: "20px",
              display: "flex",
              alignItems: "center",
              gap: "16px",
              flexWrap: "wrap",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
              <label
                style={{ fontSize: "14px", fontWeight: "600", whiteSpace: "nowrap" }}
              >
                日付
              </label>
              <input
                className="input"
                type="date"
                value={date}
                onChange={(e) => {
                  setDate(e.target.value);
                  setSaved(false);
                }}
                style={{ fontSize: "15px" }}
              />
            </div>

            <div style={{ marginLeft: "auto", display: "flex", alignItems: "center", gap: "12px" }}>
              {saved && (
                <span
                  style={{
                    fontSize: "13px",
                    color: "#22c55e",
                    fontWeight: "600",
                    display: "flex",
                    alignItems: "center",
                    gap: "4px",
                  }}
                >
                  保存済み
                </span>
              )}
              <button
                className="btn-primary"
                onClick={saveAttendance}
                disabled={students.length === 0}
                style={{ opacity: students.length === 0 ? 0.5 : 1 }}
              >
                保存する
              </button>
            </div>
          </div>

          {/* Summary */}
          <div
            style={{
              display: "flex",
              gap: "10px",
              marginBottom: "20px",
              flexWrap: "wrap",
            }}
          >
            {summaryCounts.map(({ value, label, count }) => (
              <div
                key={value}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "6px",
                  background: "#f8fafc",
                  border: "1px solid #e2e8f0",
                  borderRadius: "8px",
                  padding: "8px 14px",
                  fontSize: "14px",
                }}
              >
                <span
                  style={{
                    display: "inline-block",
                    width: "8px",
                    height: "8px",
                    borderRadius: "50%",
                    background: STATUS_COLORS[value],
                    flexShrink: 0,
                  }}
                />
                <span style={{ color: "#475569" }}>{label}</span>
                <strong
                  style={{
                    color: count > 0 && value !== "present" ? STATUS_COLORS[value] : "#0f172a",
                    minWidth: "20px",
                    textAlign: "right",
                  }}
                >
                  {count}
                </strong>
              </div>
            ))}
          </div>

          {/* Attendance table */}
          {students.length === 0 ? (
            <div
              className="card"
              style={{ textAlign: "center", padding: "48px 24px", color: "#94a3b8" }}
            >
              <p style={{ margin: 0, fontSize: "15px" }}>
                生徒が登録されていません
              </p>
              <p style={{ margin: "8px 0 0", fontSize: "13px" }}>
                「名簿」タブから生徒を登録してください
              </p>
            </div>
          ) : (
            <div className="card" style={{ padding: 0, overflow: "hidden" }}>
              <div style={{ overflowX: "auto" }}>
                <table
                  style={{
                    width: "100%",
                    borderCollapse: "collapse",
                    fontSize: "14px",
                  }}
                >
                  <thead>
                    <tr
                      style={{
                        background: "#f8fafc",
                        borderBottom: "2px solid #e2e8f0",
                      }}
                    >
                      <th
                        style={{
                          padding: "12px 16px",
                          textAlign: "left",
                          fontWeight: "600",
                          color: "#475569",
                          fontSize: "13px",
                          width: "70px",
                          whiteSpace: "nowrap",
                        }}
                      >
                        番号
                      </th>
                      <th
                        style={{
                          padding: "12px 16px",
                          textAlign: "left",
                          fontWeight: "600",
                          color: "#475569",
                          fontSize: "13px",
                          minWidth: "100px",
                        }}
                      >
                        氏名
                      </th>
                      <th
                        style={{
                          padding: "12px 16px",
                          textAlign: "left",
                          fontWeight: "600",
                          color: "#475569",
                          fontSize: "13px",
                        }}
                      >
                        出欠
                      </th>
                      <th
                        style={{
                          padding: "12px 16px",
                          textAlign: "left",
                          fontWeight: "600",
                          color: "#475569",
                          fontSize: "13px",
                          minWidth: "180px",
                        }}
                      >
                        備考
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {sortedStudents.map((s, idx) => {
                      const current = draft[s.id] ?? { status: "present" as AttendanceStatus, note: "" };
                      return (
                        <tr
                          key={s.id}
                          style={{
                            borderBottom: "1px solid #e2e8f0",
                            background:
                              current.status === "absent"
                                ? "#fef2f2"
                                : current.status === "late" || current.status === "earlyLeave"
                                ? "#fffbeb"
                                : idx % 2 === 0
                                ? "#ffffff"
                                : "#f8fafc",
                          }}
                        >
                          <td
                            style={{
                              padding: "10px 16px",
                              textAlign: "center",
                              fontWeight: "600",
                              color: "#3b82f6",
                            }}
                          >
                            {s.number}
                          </td>
                          <td
                            style={{
                              padding: "10px 16px",
                              fontWeight: "500",
                              whiteSpace: "nowrap",
                            }}
                          >
                            {s.name}
                          </td>
                          <td style={{ padding: "10px 16px" }}>
                            <div
                              style={{
                                display: "flex",
                                gap: "12px",
                                flexWrap: "wrap",
                                alignItems: "center",
                              }}
                            >
                              {STATUS_OPTIONS.map(({ value, label }) => (
                                <label
                                  key={value}
                                  style={{
                                    display: "flex",
                                    alignItems: "center",
                                    gap: "4px",
                                    cursor: "pointer",
                                    fontSize: "13px",
                                    fontWeight: current.status === value ? "700" : "400",
                                    color:
                                      current.status === value
                                        ? STATUS_COLORS[value]
                                        : "#475569",
                                    whiteSpace: "nowrap",
                                  }}
                                >
                                  <input
                                    type="radio"
                                    name={`status-${s.id}`}
                                    value={value}
                                    checked={current.status === value}
                                    onChange={() => updateDraft(s.id, "status", value)}
                                    style={{
                                      accentColor: STATUS_COLORS[value],
                                      cursor: "pointer",
                                    }}
                                  />
                                  {label}
                                </label>
                              ))}
                            </div>
                          </td>
                          <td style={{ padding: "10px 16px" }}>
                            <input
                              className="input"
                              placeholder="備考"
                              value={current.note}
                              onChange={(e) =>
                                updateDraft(s.id, "note", e.target.value)
                              }
                              style={{
                                fontSize: "13px",
                                padding: "4px 8px",
                                width: "100%",
                                boxSizing: "border-box",
                              }}
                            />
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Bottom save bar */}
              <div
                style={{
                  padding: "14px 20px",
                  borderTop: "1px solid #e2e8f0",
                  display: "flex",
                  justifyContent: "flex-end",
                  alignItems: "center",
                  gap: "12px",
                  background: "#f8fafc",
                }}
              >
                {saved && (
                  <span style={{ fontSize: "13px", color: "#22c55e", fontWeight: "600" }}>
                    保存済み
                  </span>
                )}
                <button className="btn-primary" onClick={saveAttendance}>
                  保存する
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

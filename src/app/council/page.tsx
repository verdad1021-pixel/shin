"use client";

import { useState, useEffect } from "react";
import { getItem, setItem, generateId } from "@/lib/storage";
import { CouncilMinutes, BudgetItem } from "@/lib/types";

const MINUTES_KEY = "council_minutes";
const BUDGET_KEY = "council_budget";

const CATEGORIES = ["文房具", "印刷費", "イベント費", "備品", "その他"];

const COLORS = {
  primary: "#3b82f6",
  danger: "#ef4444",
  success: "#22c55e",
  warning: "#f59e0b",
  border: "#e2e8f0",
};

const emptyMinutes = (): Omit<CouncilMinutes, "id"> => ({
  date: new Date().toISOString().slice(0, 10),
  title: "",
  attendees: "",
  agenda: "",
  decisions: "",
  nextActions: "",
});

const emptyBudget = (): Omit<BudgetItem, "id"> => ({
  category: "文房具",
  description: "",
  amount: 0,
  type: "expense",
  date: new Date().toISOString().slice(0, 10),
  approved: false,
});

export default function CouncilPage() {
  const [activeTab, setActiveTab] = useState<"minutes" | "budget">("minutes");

  // Minutes state
  const [minutes, setMinutes] = useState<CouncilMinutes[]>([]);
  const [minutesForm, setMinutesForm] = useState(emptyMinutes());
  const [editingMinutesId, setEditingMinutesId] = useState<string | null>(null);
  const [showMinutesForm, setShowMinutesForm] = useState(false);
  const [viewingMinutes, setViewingMinutes] = useState<CouncilMinutes | null>(null);

  // Budget state
  const [budgetItems, setBudgetItems] = useState<BudgetItem[]>([]);
  const [budgetForm, setBudgetForm] = useState(emptyBudget());
  const [showBudgetForm, setShowBudgetForm] = useState(false);
  const [categoryFilter, setCategoryFilter] = useState<string>("すべて");

  useEffect(() => {
    setMinutes(getItem<CouncilMinutes[]>(MINUTES_KEY, []));
    setBudgetItems(getItem<BudgetItem[]>(BUDGET_KEY, []));
  }, []);

  // ---- Minutes handlers ----

  function saveMinutes() {
    if (!minutesForm.title || !minutesForm.date) return;
    let updated: CouncilMinutes[];
    if (editingMinutesId) {
      updated = minutes.map((m) =>
        m.id === editingMinutesId ? { ...minutesForm, id: editingMinutesId } : m
      );
    } else {
      updated = [...minutes, { ...minutesForm, id: generateId() }];
    }
    setMinutes(updated);
    setItem(MINUTES_KEY, updated);
    setMinutesForm(emptyMinutes());
    setEditingMinutesId(null);
    setShowMinutesForm(false);
  }

  function deleteMinutes(id: string) {
    if (!confirm("この議事録を削除しますか？")) return;
    const updated = minutes.filter((m) => m.id !== id);
    setMinutes(updated);
    setItem(MINUTES_KEY, updated);
    if (viewingMinutes?.id === id) setViewingMinutes(null);
  }

  function startEditMinutes(m: CouncilMinutes) {
    setMinutesForm({
      date: m.date,
      title: m.title,
      attendees: m.attendees,
      agenda: m.agenda,
      decisions: m.decisions,
      nextActions: m.nextActions,
    });
    setEditingMinutesId(m.id);
    setViewingMinutes(null);
    setShowMinutesForm(true);
  }

  function cancelMinutesForm() {
    setMinutesForm(emptyMinutes());
    setEditingMinutesId(null);
    setShowMinutesForm(false);
  }

  const sortedMinutes = [...minutes].sort(
    (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
  );

  // ---- Budget handlers ----

  function saveBudgetItem() {
    if (!budgetForm.description || !budgetForm.date || budgetForm.amount <= 0) return;
    const updated = [...budgetItems, { ...budgetForm, id: generateId() }];
    setBudgetItems(updated);
    setItem(BUDGET_KEY, updated);
    setBudgetForm(emptyBudget());
    setShowBudgetForm(false);
  }

  function toggleApproved(id: string) {
    const updated = budgetItems.map((b) =>
      b.id === id ? { ...b, approved: !b.approved } : b
    );
    setBudgetItems(updated);
    setItem(BUDGET_KEY, updated);
  }

  function deleteBudgetItem(id: string) {
    if (!confirm("この項目を削除しますか？")) return;
    const updated = budgetItems.filter((b) => b.id !== id);
    setBudgetItems(updated);
    setItem(BUDGET_KEY, updated);
  }

  const filteredBudget =
    categoryFilter === "すべて"
      ? budgetItems
      : budgetItems.filter((b) => b.category === categoryFilter);

  const sortedBudget = [...filteredBudget].sort(
    (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
  );

  const totalIncome = budgetItems
    .filter((b) => b.type === "income")
    .reduce((s, b) => s + b.amount, 0);
  const totalExpense = budgetItems
    .filter((b) => b.type === "expense")
    .reduce((s, b) => s + b.amount, 0);
  const balance = totalIncome - totalExpense;

  const fmtCurrency = (n: number) =>
    n.toLocaleString("ja-JP", { style: "currency", currency: "JPY" });

  // ---- Print ----
  function printMinutes(m: CouncilMinutes) {
    const win = window.open("", "_blank");
    if (!win) return;
    win.document.write(`
      <html><head><title>${m.title}</title>
      <style>
        body { font-family: sans-serif; padding: 32px; max-width: 700px; margin: 0 auto; }
        h1 { font-size: 22px; margin-bottom: 4px; }
        .meta { color: #555; font-size: 14px; margin-bottom: 24px; }
        h2 { font-size: 15px; border-bottom: 1px solid #ccc; padding-bottom: 4px; margin-top: 20px; }
        p { white-space: pre-wrap; font-size: 14px; line-height: 1.7; }
        @media print { body { padding: 0; } }
      </style></head><body>
      <h1>${m.title}</h1>
      <div class="meta">日付：${m.date}　出席者：${m.attendees}</div>
      <h2>議題</h2><p>${m.agenda}</p>
      <h2>決定事項</h2><p>${m.decisions}</p>
      <h2>次回アクション</h2><p>${m.nextActions}</p>
      </body></html>
    `);
    win.document.close();
    win.print();
  }

  // ---- Render ----

  return (
    <div style={{ padding: "24px", maxWidth: "960px", margin: "0 auto" }}>
      <h1 style={{ fontSize: "22px", fontWeight: 700, marginBottom: "20px" }}>
        生徒会管理
      </h1>

      {/* Tabs */}
      <div style={{ display: "flex", gap: "4px", marginBottom: "24px", borderBottom: `2px solid ${COLORS.border}` }}>
        {(["minutes", "budget"] as const).map((tab) => {
          const label = tab === "minutes" ? "議事録" : "予算管理";
          const active = activeTab === tab;
          return (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              style={{
                padding: "10px 20px",
                border: "none",
                background: "none",
                cursor: "pointer",
                fontWeight: active ? 700 : 400,
                color: active ? COLORS.primary : "#64748b",
                borderBottom: active ? `2px solid ${COLORS.primary}` : "2px solid transparent",
                marginBottom: "-2px",
                fontSize: "15px",
              }}
            >
              {label}
            </button>
          );
        })}
      </div>

      {/* ==================== 議事録 tab ==================== */}
      {activeTab === "minutes" && (
        <div>
          {/* View single minutes */}
          {viewingMinutes && !showMinutesForm ? (
            <div className="card" style={{ padding: "24px" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "16px" }}>
                <div>
                  <h2 style={{ fontSize: "18px", fontWeight: 700, margin: 0 }}>{viewingMinutes.title}</h2>
                  <div style={{ color: "#64748b", fontSize: "13px", marginTop: "4px" }}>
                    {viewingMinutes.date}
                  </div>
                </div>
                <div style={{ display: "flex", gap: "8px" }}>
                  <button className="btn-secondary" onClick={() => printMinutes(viewingMinutes)}>
                    印刷
                  </button>
                  <button className="btn-secondary" onClick={() => startEditMinutes(viewingMinutes)}>
                    編集
                  </button>
                  <button className="btn-danger" onClick={() => deleteMinutes(viewingMinutes.id)}>
                    削除
                  </button>
                  <button className="btn-secondary" onClick={() => setViewingMinutes(null)}>
                    ✕ 閉じる
                  </button>
                </div>
              </div>

              <Section label="出席者" value={viewingMinutes.attendees} />
              <Section label="議題" value={viewingMinutes.agenda} />
              <Section label="決定事項" value={viewingMinutes.decisions} />
              <Section label="次回アクション" value={viewingMinutes.nextActions} />
            </div>
          ) : showMinutesForm ? (
            /* Create / Edit form */
            <div className="card" style={{ padding: "24px" }}>
              <h2 style={{ fontSize: "16px", fontWeight: 700, marginBottom: "16px" }}>
                {editingMinutesId ? "議事録を編集" : "議事録を作成"}
              </h2>
              <div style={{ display: "grid", gap: "12px" }}>
                <FormRow label="日付">
                  <input
                    className="input"
                    type="date"
                    value={minutesForm.date}
                    onChange={(e) => setMinutesForm({ ...minutesForm, date: e.target.value })}
                  />
                </FormRow>
                <FormRow label="タイトル">
                  <input
                    className="input"
                    type="text"
                    placeholder="例：第3回生徒会定例会議"
                    value={minutesForm.title}
                    onChange={(e) => setMinutesForm({ ...minutesForm, title: e.target.value })}
                  />
                </FormRow>
                <FormRow label="出席者">
                  <textarea
                    className="textarea"
                    rows={2}
                    placeholder="例：会長 田中、副会長 鈴木、書記 佐藤..."
                    value={minutesForm.attendees}
                    onChange={(e) => setMinutesForm({ ...minutesForm, attendees: e.target.value })}
                  />
                </FormRow>
                <FormRow label="議題">
                  <textarea
                    className="textarea"
                    rows={4}
                    placeholder="議題の内容を入力してください"
                    value={minutesForm.agenda}
                    onChange={(e) => setMinutesForm({ ...minutesForm, agenda: e.target.value })}
                  />
                </FormRow>
                <FormRow label="決定事項">
                  <textarea
                    className="textarea"
                    rows={4}
                    placeholder="決定事項を入力してください"
                    value={minutesForm.decisions}
                    onChange={(e) => setMinutesForm({ ...minutesForm, decisions: e.target.value })}
                  />
                </FormRow>
                <FormRow label="次回アクション">
                  <textarea
                    className="textarea"
                    rows={3}
                    placeholder="次回までの行動事項を入力してください"
                    value={minutesForm.nextActions}
                    onChange={(e) => setMinutesForm({ ...minutesForm, nextActions: e.target.value })}
                  />
                </FormRow>
              </div>
              <div style={{ display: "flex", gap: "8px", marginTop: "16px" }}>
                <button className="btn-primary" onClick={saveMinutes}>
                  {editingMinutesId ? "更新する" : "保存する"}
                </button>
                <button className="btn-secondary" onClick={cancelMinutesForm}>
                  キャンセル
                </button>
              </div>
            </div>
          ) : (
            /* Minutes list */
            <>
              <div style={{ display: "flex", justifyContent: "flex-end", marginBottom: "16px" }}>
                <button className="btn-primary" onClick={() => setShowMinutesForm(true)}>
                  ＋ 新規作成
                </button>
              </div>

              {sortedMinutes.length === 0 ? (
                <div className="card" style={{ padding: "32px", textAlign: "center", color: "#94a3b8" }}>
                  議事録がありません。「新規作成」から追加してください。
                </div>
              ) : (
                <div style={{ display: "grid", gap: "10px" }}>
                  {sortedMinutes.map((m) => (
                    <div
                      key={m.id}
                      className="card"
                      style={{ padding: "16px", display: "flex", justifyContent: "space-between", alignItems: "center" }}
                    >
                      <div
                        style={{ cursor: "pointer", flex: 1 }}
                        onClick={() => setViewingMinutes(m)}
                      >
                        <div style={{ fontWeight: 600, fontSize: "15px" }}>{m.title}</div>
                        <div style={{ color: "#64748b", fontSize: "13px", marginTop: "2px" }}>
                          {m.date}
                          {m.attendees && (
                            <span style={{ marginLeft: "12px" }}>
                              出席者：{m.attendees.length > 30 ? m.attendees.slice(0, 30) + "…" : m.attendees}
                            </span>
                          )}
                        </div>
                      </div>
                      <div style={{ display: "flex", gap: "6px", marginLeft: "12px" }}>
                        <button className="btn-secondary" style={{ fontSize: "13px", padding: "4px 10px" }} onClick={() => printMinutes(m)}>
                          印刷
                        </button>
                        <button className="btn-secondary" style={{ fontSize: "13px", padding: "4px 10px" }} onClick={() => startEditMinutes(m)}>
                          編集
                        </button>
                        <button className="btn-danger" style={{ fontSize: "13px", padding: "4px 10px" }} onClick={() => deleteMinutes(m.id)}>
                          削除
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      )}

      {/* ==================== 予算管理 tab ==================== */}
      {activeTab === "budget" && (
        <div>
          {/* Summary cards */}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "12px", marginBottom: "24px" }}>
            <SummaryCard label="総収入" value={fmtCurrency(totalIncome)} color={COLORS.success} />
            <SummaryCard label="総支出" value={fmtCurrency(totalExpense)} color={COLORS.danger} />
            <SummaryCard
              label="残高"
              value={fmtCurrency(balance)}
              color={balance >= 0 ? COLORS.primary : COLORS.danger}
            />
          </div>

          {/* Controls row */}
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px", gap: "12px", flexWrap: "wrap" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
              <label style={{ fontSize: "14px", color: "#64748b" }}>カテゴリ：</label>
              <select
                className="select"
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
              >
                <option value="すべて">すべて</option>
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
            <button className="btn-primary" onClick={() => setShowBudgetForm((v) => !v)}>
              {showBudgetForm ? "キャンセル" : "＋ 項目を追加"}
            </button>
          </div>

          {/* Add budget form */}
          {showBudgetForm && (
            <div className="card" style={{ padding: "20px", marginBottom: "20px" }}>
              <h3 style={{ fontSize: "15px", fontWeight: 700, marginBottom: "14px" }}>項目を追加</h3>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
                <FormRow label="日付">
                  <input
                    className="input"
                    type="date"
                    value={budgetForm.date}
                    onChange={(e) => setBudgetForm({ ...budgetForm, date: e.target.value })}
                  />
                </FormRow>
                <FormRow label="カテゴリ">
                  <select
                    className="select"
                    value={budgetForm.category}
                    onChange={(e) => setBudgetForm({ ...budgetForm, category: e.target.value })}
                  >
                    {CATEGORIES.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </FormRow>
                <FormRow label="摘要">
                  <input
                    className="input"
                    type="text"
                    placeholder="例：コピー用紙購入"
                    value={budgetForm.description}
                    onChange={(e) => setBudgetForm({ ...budgetForm, description: e.target.value })}
                  />
                </FormRow>
                <FormRow label="金額（円）">
                  <input
                    className="input"
                    type="number"
                    min={0}
                    placeholder="0"
                    value={budgetForm.amount === 0 ? "" : budgetForm.amount}
                    onChange={(e) =>
                      setBudgetForm({ ...budgetForm, amount: parseInt(e.target.value) || 0 })
                    }
                  />
                </FormRow>
                <FormRow label="種別">
                  <select
                    className="select"
                    value={budgetForm.type}
                    onChange={(e) =>
                      setBudgetForm({ ...budgetForm, type: e.target.value as "income" | "expense" })
                    }
                  >
                    <option value="income">収入</option>
                    <option value="expense">支出</option>
                  </select>
                </FormRow>
              </div>
              <div style={{ marginTop: "14px" }}>
                <button className="btn-primary" onClick={saveBudgetItem}>
                  追加する
                </button>
              </div>
            </div>
          )}

          {/* Budget table */}
          {sortedBudget.length === 0 ? (
            <div className="card" style={{ padding: "32px", textAlign: "center", color: "#94a3b8" }}>
              {categoryFilter === "すべて" ? "予算項目がありません。「項目を追加」から登録してください。" : `「${categoryFilter}」の項目はありません。`}
            </div>
          ) : (
            <div className="card" style={{ overflowX: "auto" }}>
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "14px" }}>
                <thead>
                  <tr style={{ background: "#f8fafc", borderBottom: `1px solid ${COLORS.border}` }}>
                    {["日付", "カテゴリ", "摘要", "収入", "支出", "承認", "操作"].map((h) => (
                      <th
                        key={h}
                        style={{
                          padding: "10px 12px",
                          textAlign: h === "収入" || h === "支出" ? "right" : "left",
                          fontWeight: 600,
                          color: "#475569",
                          whiteSpace: "nowrap",
                        }}
                      >
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {sortedBudget.map((b, idx) => (
                    <tr
                      key={b.id}
                      style={{
                        borderBottom: `1px solid ${COLORS.border}`,
                        background: idx % 2 === 0 ? "#fff" : "#f8fafc",
                      }}
                    >
                      <td style={{ padding: "10px 12px", whiteSpace: "nowrap", color: "#64748b" }}>{b.date}</td>
                      <td style={{ padding: "10px 12px" }}>
                        <span
                          style={{
                            background: "#eff6ff",
                            color: COLORS.primary,
                            padding: "2px 8px",
                            borderRadius: "9999px",
                            fontSize: "12px",
                          }}
                        >
                          {b.category}
                        </span>
                      </td>
                      <td style={{ padding: "10px 12px" }}>{b.description}</td>
                      <td style={{ padding: "10px 12px", textAlign: "right", color: COLORS.success, fontWeight: b.type === "income" ? 600 : 400 }}>
                        {b.type === "income" ? fmtCurrency(b.amount) : "—"}
                      </td>
                      <td style={{ padding: "10px 12px", textAlign: "right", color: COLORS.danger, fontWeight: b.type === "expense" ? 600 : 400 }}>
                        {b.type === "expense" ? fmtCurrency(b.amount) : "—"}
                      </td>
                      <td style={{ padding: "10px 12px", textAlign: "center" }}>
                        <input
                          type="checkbox"
                          checked={b.approved}
                          onChange={() => toggleApproved(b.id)}
                          title={b.approved ? "承認済み" : "未承認"}
                          style={{ width: "16px", height: "16px", cursor: "pointer", accentColor: COLORS.success }}
                        />
                      </td>
                      <td style={{ padding: "10px 12px" }}>
                        <button
                          className="btn-danger"
                          style={{ fontSize: "12px", padding: "3px 8px" }}
                          onClick={() => deleteBudgetItem(b.id)}
                        >
                          削除
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ---- Helper components ----

function Section({ label, value }: { label: string; value: string }) {
  return (
    <div style={{ marginBottom: "16px" }}>
      <div style={{ fontSize: "12px", fontWeight: 700, color: "#94a3b8", textTransform: "uppercase", letterSpacing: "0.05em", marginBottom: "4px" }}>
        {label}
      </div>
      <p style={{ margin: 0, whiteSpace: "pre-wrap", lineHeight: 1.7, fontSize: "14px", color: "#1e293b" }}>
        {value || <span style={{ color: "#cbd5e1" }}>（未入力）</span>}
      </p>
    </div>
  );
}

function FormRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <label style={{ display: "block", fontSize: "13px", fontWeight: 600, color: "#475569", marginBottom: "4px" }}>
        {label}
      </label>
      {children}
    </div>
  );
}

function SummaryCard({ label, value, color }: { label: string; value: string; color: string }) {
  return (
    <div className="card" style={{ padding: "16px 20px" }}>
      <div style={{ fontSize: "13px", color: "#64748b", marginBottom: "6px" }}>{label}</div>
      <div style={{ fontSize: "22px", fontWeight: 700, color }}>{value}</div>
    </div>
  );
}

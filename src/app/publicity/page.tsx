"use client";

import { useState, useEffect } from "react";
import { getItem, setItem, generateId } from "@/lib/storage";
import { Announcement } from "@/lib/types";

const STORAGE_KEY = "announcements";

const STATUS_LABELS: Record<Announcement["status"], string> = {
  draft: "下書き",
  review: "確認中",
  published: "公開済み",
};

const STATUS_COLORS: Record<Announcement["status"], string> = {
  draft: "#6b7280",
  review: "#f59e0b",
  published: "#22c55e",
};

const STATUS_BG: Record<Announcement["status"], string> = {
  draft: "#f3f4f6",
  review: "#fffbeb",
  published: "#f0fdf4",
};

const TARGET_LABELS: Announcement["target"][] = ["全校", "保護者", "教職員", "生徒"];

const NEXT_STATUS: Record<Announcement["status"], Announcement["status"] | null> = {
  draft: "review",
  review: "published",
  published: null,
};

const NEXT_STATUS_LABELS: Record<Announcement["status"], string | null> = {
  draft: "確認中へ",
  review: "公開済みへ",
  published: null,
};

const TEMPLATES: { label: string; title: string; content: string; target: Announcement["target"] }[] = [
  {
    label: "保護者向け通知",
    title: "保護者の皆様へのお知らせ",
    target: "保護者",
    content: `保護者の皆様

平素より本校の教育活動にご理解・ご協力をいただき、誠にありがとうございます。

このたび、下記の通りお知らせいたします。

【内容】
（ここに内容を入力してください）

【日時】
（日時を入力してください）

【場所】
（場所を入力してください）

ご不明な点がございましたら、担任または学校事務室までお問い合わせください。

○○高等学校 広報部`,
  },
  {
    label: "行事案内",
    title: "学校行事のご案内",
    target: "全校",
    content: `生徒・保護者の皆様

下記の通り学校行事を実施いたします。

【行事名】
（行事名を入力してください）

【日時】
（日時を入力してください）

【場所】
（場所を入力してください）

【対象】
（対象を入力してください）

【持ち物・注意事項】
（持ち物・注意事項を入力してください）

詳細については、各学級担任よりお伝えします。
ご不明な点がありましたら、担任または教務部までお問い合わせください。

○○高等学校`,
  },
  {
    label: "部活動報告",
    title: "部活動活動報告",
    target: "全校",
    content: `生徒の皆さん、保護者の皆様

このたびの大会・活動についてご報告いたします。

【部活動名】
（部活動名を入力してください）

【大会・活動名】
（大会・活動名を入力してください）

【日時・場所】
（日時・場所を入力してください）

【結果】
（結果を入力してください）

【コメント】
（顧問・部長コメントを入力してください）

今後とも本校部活動へのご支援・ご声援をよろしくお願いいたします。

○○高等学校 広報部`,
  },
];

type FormState = {
  title: string;
  target: Announcement["target"];
  content: string;
};

const emptyForm = (): FormState => ({
  title: "",
  target: "全校",
  content: "",
});

export default function PublicityPage() {
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [filterStatus, setFilterStatus] = useState<Announcement["status"] | "all">("all");
  const [filterTarget, setFilterTarget] = useState<Announcement["target"] | "all">("all");
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<FormState>(emptyForm());
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  useEffect(() => {
    setAnnouncements(getItem<Announcement[]>(STORAGE_KEY, []));
  }, []);

  function save(updated: Announcement[]) {
    setAnnouncements(updated);
    setItem(STORAGE_KEY, updated);
  }

  function openCreateForm() {
    setEditingId(null);
    setForm(emptyForm());
    setShowForm(true);
  }

  function openEditForm(a: Announcement) {
    setEditingId(a.id);
    setForm({ title: a.title, target: a.target, content: a.content });
    setShowForm(true);
  }

  function closeForm() {
    setShowForm(false);
    setEditingId(null);
    setForm(emptyForm());
  }

  function applyTemplate(tpl: (typeof TEMPLATES)[number]) {
    setForm({ title: tpl.title, target: tpl.target, content: tpl.content });
  }

  function submitForm() {
    if (!form.title.trim() || !form.content.trim()) return;
    const now = new Date().toISOString();
    if (editingId) {
      save(
        announcements.map((a) =>
          a.id === editingId
            ? { ...a, title: form.title, target: form.target, content: form.content, updatedAt: now }
            : a
        )
      );
    } else {
      const newItem: Announcement = {
        id: generateId(),
        title: form.title,
        target: form.target,
        content: form.content,
        status: "draft",
        createdAt: now,
        updatedAt: now,
      };
      save([newItem, ...announcements]);
    }
    closeForm();
  }

  function advanceStatus(a: Announcement) {
    const next = NEXT_STATUS[a.status];
    if (!next) return;
    save(
      announcements.map((item) =>
        item.id === a.id ? { ...item, status: next, updatedAt: new Date().toISOString() } : item
      )
    );
  }

  function deleteAnnouncement(id: string) {
    save(announcements.filter((a) => a.id !== id));
    setDeleteConfirmId(null);
  }

  async function copyToClipboard(a: Announcement) {
    const text = `【${a.title}】\n対象：${a.target}\n\n${a.content}`;
    await navigator.clipboard.writeText(text);
    setCopiedId(a.id);
    setTimeout(() => setCopiedId(null), 2000);
  }

  const filtered = announcements.filter((a) => {
    if (filterStatus !== "all" && a.status !== filterStatus) return false;
    if (filterTarget !== "all" && a.target !== filterTarget) return false;
    return true;
  });

  const wordCount = (text: string) => text.replace(/\s/g, "").length;

  return (
    <div style={{ padding: "24px", maxWidth: "900px", margin: "0 auto" }}>
      {/* Header */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "24px" }}>
        <div>
          <h1 style={{ fontSize: "24px", fontWeight: "bold", margin: 0 }}>広報管理</h1>
          <p style={{ color: "#64748b", margin: "4px 0 0", fontSize: "14px" }}>お知らせ・広報文書の管理</p>
        </div>
        <button className="btn-primary" onClick={openCreateForm}>
          ＋ 新規作成
        </button>
      </div>

      {/* Filters */}
      <div className="card" style={{ marginBottom: "20px", display: "flex", gap: "16px", flexWrap: "wrap", alignItems: "center" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
          <label style={{ fontSize: "14px", fontWeight: "500", whiteSpace: "nowrap" }}>ステータス</label>
          <select
            className="select"
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value as Announcement["status"] | "all")}
            style={{ minWidth: "120px" }}
          >
            <option value="all">すべて</option>
            <option value="draft">下書き</option>
            <option value="review">確認中</option>
            <option value="published">公開済み</option>
          </select>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
          <label style={{ fontSize: "14px", fontWeight: "500", whiteSpace: "nowrap" }}>対象</label>
          <select
            className="select"
            value={filterTarget}
            onChange={(e) => setFilterTarget(e.target.value as Announcement["target"] | "all")}
            style={{ minWidth: "120px" }}
          >
            <option value="all">すべて</option>
            {TARGET_LABELS.map((t) => (
              <option key={t} value={t}>{t}</option>
            ))}
          </select>
        </div>
        <span style={{ marginLeft: "auto", fontSize: "14px", color: "#64748b" }}>
          {filtered.length}件表示
        </span>
      </div>

      {/* Create/Edit Form */}
      {showForm && (
        <div className="card" style={{ marginBottom: "24px", border: "2px solid #3b82f6" }}>
          <h2 style={{ fontSize: "18px", fontWeight: "bold", marginTop: 0, marginBottom: "16px" }}>
            {editingId ? "お知らせを編集" : "新規お知らせ作成"}
          </h2>

          {/* Template buttons */}
          <div style={{ marginBottom: "16px" }}>
            <p style={{ fontSize: "13px", color: "#64748b", marginBottom: "8px" }}>テンプレート：</p>
            <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
              {TEMPLATES.map((tpl) => (
                <button
                  key={tpl.label}
                  className="btn-secondary"
                  style={{ fontSize: "13px" }}
                  onClick={() => applyTemplate(tpl)}
                >
                  {tpl.label}
                </button>
              ))}
            </div>
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
            <div>
              <label style={{ display: "block", fontSize: "14px", fontWeight: "500", marginBottom: "4px" }}>
                タイトル <span style={{ color: "#ef4444" }}>*</span>
              </label>
              <input
                className="input"
                style={{ width: "100%", boxSizing: "border-box" }}
                placeholder="お知らせのタイトルを入力"
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
              />
            </div>

            <div>
              <label style={{ display: "block", fontSize: "14px", fontWeight: "500", marginBottom: "4px" }}>
                対象 <span style={{ color: "#ef4444" }}>*</span>
              </label>
              <select
                className="select"
                value={form.target}
                onChange={(e) => setForm({ ...form, target: e.target.value as Announcement["target"] })}
                style={{ minWidth: "160px" }}
              >
                {TARGET_LABELS.map((t) => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
            </div>

            <div>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "4px" }}>
                <label style={{ fontSize: "14px", fontWeight: "500" }}>
                  内容 <span style={{ color: "#ef4444" }}>*</span>
                </label>
                <span style={{ fontSize: "13px", color: "#64748b" }}>
                  {wordCount(form.content)}文字
                </span>
              </div>
              <textarea
                className="textarea"
                style={{ width: "100%", boxSizing: "border-box", minHeight: "200px", fontFamily: "inherit" }}
                placeholder="お知らせの内容を入力"
                value={form.content}
                onChange={(e) => setForm({ ...form, content: e.target.value })}
              />
            </div>

            <div style={{ display: "flex", gap: "10px", justifyContent: "flex-end" }}>
              <button className="btn-secondary" onClick={closeForm}>キャンセル</button>
              <button
                className="btn-primary"
                onClick={submitForm}
                disabled={!form.title.trim() || !form.content.trim()}
                style={{ opacity: !form.title.trim() || !form.content.trim() ? 0.5 : 1 }}
              >
                {editingId ? "更新する" : "作成する"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Announcements List */}
      {filtered.length === 0 ? (
        <div className="card" style={{ textAlign: "center", padding: "48px 24px", color: "#94a3b8" }}>
          <div style={{ fontSize: "40px", marginBottom: "12px" }}>📢</div>
          <p style={{ margin: 0, fontSize: "15px" }}>お知らせが見つかりません</p>
          {filterStatus === "all" && filterTarget === "all" && (
            <p style={{ margin: "8px 0 0", fontSize: "13px" }}>「新規作成」ボタンからお知らせを追加してください</p>
          )}
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
          {filtered.map((a) => (
            <div
              key={a.id}
              className="card"
              style={{ borderLeft: `4px solid ${STATUS_COLORS[a.status]}` }}
            >
              {/* Card Header */}
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "10px", flexWrap: "wrap", gap: "8px" }}>
                <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
                  <span
                    style={{
                      display: "inline-block",
                      padding: "2px 10px",
                      borderRadius: "9999px",
                      fontSize: "12px",
                      fontWeight: "600",
                      background: STATUS_BG[a.status],
                      color: STATUS_COLORS[a.status],
                      border: `1px solid ${STATUS_COLORS[a.status]}`,
                    }}
                  >
                    {STATUS_LABELS[a.status]}
                  </span>
                  <span
                    style={{
                      display: "inline-block",
                      padding: "2px 10px",
                      borderRadius: "9999px",
                      fontSize: "12px",
                      fontWeight: "500",
                      background: "#f1f5f9",
                      color: "#475569",
                    }}
                  >
                    {a.target}
                  </span>
                </div>
                <span style={{ fontSize: "12px", color: "#94a3b8" }}>
                  更新：{new Date(a.updatedAt).toLocaleDateString("ja-JP")}
                </span>
              </div>

              {/* Title */}
              <h3 style={{ fontSize: "16px", fontWeight: "600", margin: "0 0 8px" }}>{a.title}</h3>

              {/* Content Preview */}
              <p
                style={{
                  fontSize: "14px",
                  color: "#475569",
                  margin: "0 0 14px",
                  whiteSpace: "pre-line",
                  maxHeight: "80px",
                  overflow: "hidden",
                  position: "relative",
                }}
              >
                {a.content.length > 200 ? a.content.slice(0, 200) + "…" : a.content}
              </p>

              <div style={{ fontSize: "12px", color: "#94a3b8", marginBottom: "14px" }}>
                {wordCount(a.content)}文字
              </div>

              {/* Actions */}
              <div style={{ display: "flex", gap: "8px", flexWrap: "wrap", alignItems: "center" }}>
                {/* Advance status */}
                {NEXT_STATUS[a.status] && (
                  <button
                    className="btn-primary"
                    style={{ fontSize: "13px" }}
                    onClick={() => advanceStatus(a)}
                  >
                    {NEXT_STATUS_LABELS[a.status]}
                  </button>
                )}

                {/* Edit (not for published) */}
                <button
                  className="btn-secondary"
                  style={{ fontSize: "13px" }}
                  onClick={() => openEditForm(a)}
                >
                  編集
                </button>

                {/* Copy for published */}
                {a.status === "published" && (
                  <button
                    className="btn-secondary"
                    style={{
                      fontSize: "13px",
                      background: copiedId === a.id ? "#f0fdf4" : undefined,
                      color: copiedId === a.id ? "#22c55e" : undefined,
                      borderColor: copiedId === a.id ? "#22c55e" : undefined,
                    }}
                    onClick={() => copyToClipboard(a)}
                  >
                    {copiedId === a.id ? "✓ コピー済み" : "クリップボードにコピー"}
                  </button>
                )}

                {/* Delete */}
                {deleteConfirmId === a.id ? (
                  <div style={{ display: "flex", alignItems: "center", gap: "6px", marginLeft: "auto" }}>
                    <span style={{ fontSize: "13px", color: "#ef4444" }}>本当に削除しますか？</span>
                    <button
                      className="btn-danger"
                      style={{ fontSize: "13px" }}
                      onClick={() => deleteAnnouncement(a.id)}
                    >
                      削除する
                    </button>
                    <button
                      className="btn-secondary"
                      style={{ fontSize: "13px" }}
                      onClick={() => setDeleteConfirmId(null)}
                    >
                      キャンセル
                    </button>
                  </div>
                ) : (
                  <button
                    className="btn-danger"
                    style={{ fontSize: "13px", marginLeft: "auto" }}
                    onClick={() => setDeleteConfirmId(a.id)}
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
  );
}

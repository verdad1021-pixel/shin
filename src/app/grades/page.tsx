"use client";

import { useState, useEffect, useRef } from "react";
import { getItem, setItem, generateId } from "@/lib/storage";
import { Student, Subject, Exam, Grade } from "@/lib/types";
import { sampleStudents, sampleSubjects } from "@/lib/sampleData";

const STUDENTS_KEY = "students";
const SUBJECTS_KEY = "subjects";
const EXAMS_KEY = "exams";
const GRADES_KEY = "grades";

type ExamForm = {
  name: string;
  date: string;
  maxScore: string;
};

const emptyExamForm = (): ExamForm => ({ name: "", date: "", maxScore: "100" });

export default function GradesPage() {
  const [students, setStudents] = useState<Student[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [exams, setExams] = useState<Exam[]>([]);
  const [grades, setGrades] = useState<Grade[]>([]);

  const [selectedSubjectId, setSelectedSubjectId] = useState<string>("");
  const [showExamForm, setShowExamForm] = useState(false);
  const [examForm, setExamForm] = useState<ExamForm>(emptyExamForm());
  const [examFormError, setExamFormError] = useState("");
  const [deleteExamId, setDeleteExamId] = useState<string | null>(null);
  const [selectedStudentId, setSelectedStudentId] = useState<string | null>(null);

  // Pending edits: map of "studentId:examId" -> string (raw input)
  const [pendingScores, setPendingScores] = useState<Record<string, string>>({});
  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const storedStudents = getItem<Student[]>(STUDENTS_KEY, []);
    const storedSubjects = getItem<Subject[]>(SUBJECTS_KEY, []);
    const loadedStudents = storedStudents.length > 0 ? storedStudents : sampleStudents;
    const loadedSubjects = storedSubjects.length > 0 ? storedSubjects : sampleSubjects;

    if (storedStudents.length === 0) setItem(STUDENTS_KEY, sampleStudents);
    if (storedSubjects.length === 0) setItem(SUBJECTS_KEY, sampleSubjects);

    setStudents(loadedStudents);
    setSubjects(loadedSubjects);
    setExams(getItem<Exam[]>(EXAMS_KEY, []));
    setGrades(getItem<Grade[]>(GRADES_KEY, []));
    setSelectedSubjectId(loadedSubjects[0]?.id ?? "");
  }, []);

  // Derived
  const subjectExams = exams
    .filter((e) => e.subjectId === selectedSubjectId)
    .sort((a, b) => a.date.localeCompare(b.date));

  const selectedSubject = subjects.find((s) => s.id === selectedSubjectId);
  const selectedStudent = students.find((s) => s.id === selectedStudentId);

  // --- Exam management ---
  function saveExams(updated: Exam[]) {
    setExams(updated);
    setItem(EXAMS_KEY, updated);
  }

  function saveGrades(updated: Grade[]) {
    setGrades(updated);
    setItem(GRADES_KEY, updated);
  }

  function submitExamForm() {
    const name = examForm.name.trim();
    const date = examForm.date.trim();
    const maxScore = parseInt(examForm.maxScore, 10);

    if (!name) { setExamFormError("考査名を入力してください。"); return; }
    if (!date) { setExamFormError("日付を入力してください。"); return; }
    if (isNaN(maxScore) || maxScore <= 0) { setExamFormError("満点は1以上の整数で入力してください。"); return; }

    const newExam: Exam = {
      id: generateId(),
      subjectId: selectedSubjectId,
      name,
      date,
      maxScore,
    };
    saveExams([...exams, newExam]);
    setExamForm(emptyExamForm());
    setExamFormError("");
    setShowExamForm(false);
  }

  function deleteExam(examId: string) {
    saveExams(exams.filter((e) => e.id !== examId));
    saveGrades(grades.filter((g) => g.examId !== examId));
    setDeleteExamId(null);
  }

  // --- Grade entry ---
  function getScore(studentId: string, examId: string): number | null {
    const key = `${studentId}:${examId}`;
    if (key in pendingScores) {
      const v = pendingScores[key];
      if (v === "" || v === "-") return null;
      const n = parseFloat(v);
      return isNaN(n) ? null : n;
    }
    const g = grades.find((g) => g.studentId === studentId && g.examId === examId);
    return g ? g.score : null;
  }

  function getRawInput(studentId: string, examId: string): string {
    const key = `${studentId}:${examId}`;
    if (key in pendingScores) return pendingScores[key];
    const g = grades.find((g) => g.studentId === studentId && g.examId === examId);
    return g !== undefined ? String(g.score) : "";
  }

  function handleScoreChange(studentId: string, examId: string, value: string) {
    const key = `${studentId}:${examId}`;
    setPendingScores((prev) => ({ ...prev, [key]: value }));

    if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    saveTimerRef.current = setTimeout(() => {
      flushPendingScores({ ...pendingScores, [key]: value });
    }, 600);
  }

  function flushPendingScores(pending: Record<string, string>) {
    setGrades((prevGrades) => {
      let updated = [...prevGrades];
      for (const [compositeKey, raw] of Object.entries(pending)) {
        const [studentId, examId] = compositeKey.split(":");
        const numVal = parseFloat(raw);
        const existing = updated.findIndex((g) => g.studentId === studentId && g.examId === examId);
        if (raw === "" || isNaN(numVal)) {
          if (existing !== -1) updated.splice(existing, 1);
        } else {
          if (existing !== -1) {
            updated[existing] = { ...updated[existing], score: numVal };
          } else {
            updated.push({ id: generateId(), studentId, examId, score: numVal });
          }
        }
      }
      setItem(GRADES_KEY, updated);
      return updated;
    });
    setPendingScores({});
  }

  function handleScoreBlur(studentId: string, examId: string) {
    if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    flushPendingScores({ ...pendingScores });
  }

  // --- Statistics ---
  function examStats(examId: string) {
    const scores = students
      .map((s) => getScore(s.id, examId))
      .filter((v): v is number => v !== null);
    if (scores.length === 0) return { avg: null, max: null, min: null, count: 0 };
    const avg = scores.reduce((a, b) => a + b, 0) / scores.length;
    return {
      avg: Math.round(avg * 10) / 10,
      max: Math.max(...scores),
      min: Math.min(...scores),
      count: scores.length,
    };
  }

  // --- Student summary ---
  function studentExamScores(studentId: string) {
    return subjectExams.map((exam) => {
      const score = getScore(studentId, exam.id);
      return { exam, score };
    });
  }

  function studentAvg(studentId: string) {
    const scores = subjectExams
      .map((e) => getScore(studentId, e.id))
      .filter((v): v is number => v !== null);
    if (scores.length === 0) return null;
    return Math.round((scores.reduce((a, b) => a + b, 0) / scores.length) * 10) / 10;
  }

  function scoreColor(score: number | null, maxScore: number): string {
    if (score === null) return "inherit";
    const pct = score / maxScore;
    if (pct >= 0.8) return "#15803d";
    if (pct >= 0.6) return "#1d4ed8";
    if (pct < 0.4) return "#b91c1c";
    return "inherit";
  }

  // --- CSV export ---
  function exportCsv() {
    if (!selectedSubject || subjectExams.length === 0) return;

    const header = ["出席番号", "氏名", "クラス", ...subjectExams.map((e) => `${e.name}(/${e.maxScore})`), "平均点"];
    const rows = [...students]
      .sort((a, b) => a.number - b.number)
      .map((s) => {
        const scores = subjectExams.map((e) => {
          const v = getScore(s.id, e.id);
          return v !== null ? String(v) : "";
        });
        const avg = studentAvg(s.id);
        return [String(s.number), s.name, s.className, ...scores, avg !== null ? String(avg) : ""];
      });

    const csvContent = [header, ...rows]
      .map((row) => row.map((cell) => `"${cell.replace(/"/g, '""')}"`).join(","))
      .join("\r\n");

    const bom = "\uFEFF";
    const blob = new Blob([bom + csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `成績_${selectedSubject.name}_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  const sortedStudents = [...students].sort((a, b) => a.number - b.number);

  return (
    <div style={{ padding: "24px", maxWidth: "1200px", margin: "0 auto" }}>
      {/* Header */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "24px", flexWrap: "wrap", gap: "12px" }}>
        <div>
          <h1 style={{ fontSize: "24px", fontWeight: "bold", margin: 0 }}>成績管理</h1>
          <p style={{ color: "#64748b", margin: "4px 0 0", fontSize: "14px" }}>地歴公民 — 考査成績の記録・集計</p>
        </div>
        <div style={{ display: "flex", gap: "10px", flexWrap: "wrap", alignItems: "center" }}>
          <button
            className="btn-secondary"
            onClick={exportCsv}
            disabled={subjectExams.length === 0}
            style={{ fontSize: "14px", opacity: subjectExams.length === 0 ? 0.5 : 1 }}
          >
            CSV出力
          </button>
          <button
            className="btn-primary"
            onClick={() => { setShowExamForm(true); setExamFormError(""); setExamForm(emptyExamForm()); }}
            style={{ fontSize: "14px" }}
          >
            ＋ 考査を追加
          </button>
        </div>
      </div>

      {/* Subject selector */}
      <div className="card" style={{ marginBottom: "20px", display: "flex", alignItems: "center", gap: "16px", flexWrap: "wrap" }}>
        <label style={{ fontSize: "14px", fontWeight: "600", whiteSpace: "nowrap" }}>科目</label>
        <select
          className="select"
          value={selectedSubjectId}
          onChange={(e) => { setSelectedSubjectId(e.target.value); setSelectedStudentId(null); }}
          style={{ minWidth: "160px" }}
        >
          {subjects.map((s) => (
            <option key={s.id} value={s.id}>{s.name}</option>
          ))}
        </select>
        {selectedSubject && (
          <span style={{ fontSize: "13px", color: "#64748b" }}>
            考査数：{subjectExams.length}件　生徒数：{students.length}名
          </span>
        )}
      </div>

      {/* Exam creation form */}
      {showExamForm && (
        <div className="card" style={{ marginBottom: "20px", border: "2px solid #3b82f6" }}>
          <h2 style={{ fontSize: "16px", fontWeight: "bold", margin: "0 0 16px" }}>
            考査を追加 — {selectedSubject?.name}
          </h2>
          <div style={{ display: "flex", gap: "12px", flexWrap: "wrap", alignItems: "flex-end" }}>
            <div style={{ flex: "2 1 180px" }}>
              <label style={{ display: "block", fontSize: "13px", fontWeight: "500", marginBottom: "4px" }}>
                考査名 <span style={{ color: "#ef4444" }}>*</span>
              </label>
              <input
                className="input"
                placeholder="例：1学期中間考査"
                value={examForm.name}
                onChange={(e) => setExamForm({ ...examForm, name: e.target.value })}
              />
            </div>
            <div style={{ flex: "1 1 140px" }}>
              <label style={{ display: "block", fontSize: "13px", fontWeight: "500", marginBottom: "4px" }}>
                実施日 <span style={{ color: "#ef4444" }}>*</span>
              </label>
              <input
                className="input"
                type="date"
                value={examForm.date}
                onChange={(e) => setExamForm({ ...examForm, date: e.target.value })}
              />
            </div>
            <div style={{ flex: "0 1 100px" }}>
              <label style={{ display: "block", fontSize: "13px", fontWeight: "500", marginBottom: "4px" }}>
                満点 <span style={{ color: "#ef4444" }}>*</span>
              </label>
              <input
                className="input"
                type="number"
                min={1}
                value={examForm.maxScore}
                onChange={(e) => setExamForm({ ...examForm, maxScore: e.target.value })}
              />
            </div>
            <div style={{ display: "flex", gap: "8px", alignItems: "center", paddingBottom: "0" }}>
              <button className="btn-primary" onClick={submitExamForm} style={{ fontSize: "14px" }}>追加</button>
              <button className="btn-secondary" onClick={() => { setShowExamForm(false); setExamFormError(""); }} style={{ fontSize: "14px" }}>キャンセル</button>
            </div>
          </div>
          {examFormError && (
            <p style={{ color: "#ef4444", fontSize: "13px", margin: "10px 0 0" }}>{examFormError}</p>
          )}
        </div>
      )}

      {/* Exam list (header chips) */}
      {subjectExams.length > 0 && (
        <div style={{ marginBottom: "16px", display: "flex", gap: "8px", flexWrap: "wrap", alignItems: "center" }}>
          <span style={{ fontSize: "13px", color: "#64748b", fontWeight: "500" }}>考査一覧：</span>
          {subjectExams.map((exam) => (
            <div
              key={exam.id}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "6px",
                background: "#f1f5f9",
                border: "1px solid #e2e8f0",
                borderRadius: "9999px",
                padding: "3px 10px",
                fontSize: "13px",
              }}
            >
              <span>{exam.name}</span>
              <span style={{ color: "#94a3b8" }}>({exam.date})</span>
              <span style={{ color: "#64748b" }}>/{exam.maxScore}点</span>
              {deleteExamId === exam.id ? (
                <>
                  <span style={{ color: "#ef4444", fontSize: "12px", marginLeft: "4px" }}>削除？</span>
                  <button
                    onClick={() => deleteExam(exam.id)}
                    style={{ background: "none", border: "none", cursor: "pointer", color: "#ef4444", fontWeight: "700", padding: "0 2px", fontSize: "13px" }}
                    title="削除を確定"
                  >
                    ✓
                  </button>
                  <button
                    onClick={() => setDeleteExamId(null)}
                    style={{ background: "none", border: "none", cursor: "pointer", color: "#64748b", padding: "0 2px", fontSize: "13px" }}
                    title="キャンセル"
                  >
                    ✕
                  </button>
                </>
              ) : (
                <button
                  onClick={() => setDeleteExamId(exam.id)}
                  style={{ background: "none", border: "none", cursor: "pointer", color: "#94a3b8", padding: "0 2px", fontSize: "14px", lineHeight: 1 }}
                  title="考査を削除"
                >
                  ×
                </button>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Grade table */}
      {subjectExams.length === 0 ? (
        <div className="card" style={{ textAlign: "center", padding: "48px 24px", color: "#94a3b8" }}>
          <div style={{ fontSize: "40px", marginBottom: "12px" }}>📋</div>
          <p style={{ margin: 0, fontSize: "15px" }}>
            {selectedSubject ? `「${selectedSubject.name}」の考査がまだありません` : "科目を選択してください"}
          </p>
          <p style={{ margin: "8px 0 0", fontSize: "13px" }}>「＋ 考査を追加」ボタンから考査を登録してください</p>
        </div>
      ) : (
        <div className="card" style={{ padding: 0, overflow: "auto" }}>
          <table style={{ minWidth: "600px" }}>
            <thead>
              <tr>
                <th style={{ width: "40px", textAlign: "center", position: "sticky", left: 0, background: "#f8fafc", zIndex: 1 }}>番号</th>
                <th style={{ minWidth: "120px", position: "sticky", left: "40px", background: "#f8fafc", zIndex: 1 }}>氏名</th>
                <th style={{ minWidth: "80px", fontSize: "12px", color: "#64748b", fontWeight: "500" }}>クラス</th>
                {subjectExams.map((exam) => (
                  <th
                    key={exam.id}
                    style={{ textAlign: "center", minWidth: "90px", whiteSpace: "normal", lineHeight: "1.4" }}
                  >
                    <div style={{ fontWeight: "600" }}>{exam.name}</div>
                    <div style={{ fontSize: "11px", color: "#94a3b8", fontWeight: "400" }}>{exam.date}</div>
                    <div style={{ fontSize: "11px", color: "#64748b", fontWeight: "400" }}>/{exam.maxScore}点</div>
                  </th>
                ))}
                <th style={{ textAlign: "center", minWidth: "70px", background: "#fffbeb", color: "#92400e" }}>平均点</th>
              </tr>
            </thead>
            <tbody>
              {sortedStudents.map((student) => {
                const avg = studentAvg(student.id);
                return (
                  <tr
                    key={student.id}
                    style={{
                      background: selectedStudentId === student.id ? "#eff6ff" : undefined,
                    }}
                  >
                    <td style={{ textAlign: "center", color: "#94a3b8", fontSize: "13px", position: "sticky", left: 0, background: selectedStudentId === student.id ? "#eff6ff" : "white", zIndex: 1 }}>
                      {student.number}
                    </td>
                    <td style={{ position: "sticky", left: "40px", background: selectedStudentId === student.id ? "#eff6ff" : "white", zIndex: 1 }}>
                      <button
                        onClick={() => setSelectedStudentId(selectedStudentId === student.id ? null : student.id)}
                        style={{
                          background: "none",
                          border: "none",
                          cursor: "pointer",
                          color: "#3b82f6",
                          fontWeight: "500",
                          fontSize: "14px",
                          padding: 0,
                          textDecoration: "underline",
                          textDecorationColor: "transparent",
                          transition: "text-decoration-color 0.15s",
                          whiteSpace: "nowrap",
                        }}
                        onMouseEnter={(e) => (e.currentTarget.style.textDecorationColor = "#3b82f6")}
                        onMouseLeave={(e) => (e.currentTarget.style.textDecorationColor = "transparent")}
                      >
                        {student.name}
                      </button>
                    </td>
                    <td style={{ fontSize: "13px", color: "#64748b" }}>{student.className}</td>
                    {subjectExams.map((exam) => {
                      const raw = getRawInput(student.id, exam.id);
                      const score = getScore(student.id, exam.id);
                      return (
                        <td key={exam.id} style={{ textAlign: "center", padding: "4px 6px" }}>
                          <input
                            type="number"
                            min={0}
                            max={exam.maxScore}
                            value={raw}
                            onChange={(e) => handleScoreChange(student.id, exam.id, e.target.value)}
                            onBlur={() => handleScoreBlur(student.id, exam.id)}
                            placeholder="—"
                            style={{
                              width: "64px",
                              textAlign: "center",
                              padding: "4px 6px",
                              border: "1px solid #e2e8f0",
                              borderRadius: "6px",
                              fontSize: "14px",
                              fontWeight: "500",
                              outline: "none",
                              color: scoreColor(score, exam.maxScore),
                              background: score !== null && score / exam.maxScore >= 0.8 ? "#f0fdf4"
                                : score !== null && score / exam.maxScore < 0.4 ? "#fef2f2"
                                : "white",
                              transition: "border-color 0.15s",
                            }}
                            onFocus={(e) => (e.currentTarget.style.borderColor = "#3b82f6")}
                          />
                        </td>
                      );
                    })}
                    <td style={{ textAlign: "center", fontWeight: "600", background: "#fffbeb", color: avg !== null ? "#92400e" : "#94a3b8" }}>
                      {avg !== null ? avg : "—"}
                    </td>
                  </tr>
                );
              })}
            </tbody>
            {/* Statistics row */}
            <tfoot>
              <tr style={{ borderTop: "2px solid #e2e8f0" }}>
                <td colSpan={2} style={{ fontWeight: "600", fontSize: "13px", color: "#475569", position: "sticky", left: 0, background: "#f8fafc" }}>
                  統計
                </td>
                <td style={{ background: "#f8fafc" }} />
                {subjectExams.map((exam) => {
                  const stats = examStats(exam.id);
                  return (
                    <td key={exam.id} style={{ textAlign: "center", background: "#f8fafc", padding: "8px 6px" }}>
                      {stats.count === 0 ? (
                        <span style={{ color: "#94a3b8", fontSize: "12px" }}>データなし</span>
                      ) : (
                        <div style={{ display: "flex", flexDirection: "column", gap: "2px", fontSize: "12px" }}>
                          <div style={{ color: "#3b82f6" }}>
                            <span style={{ color: "#64748b" }}>平均</span> {stats.avg}
                          </div>
                          <div style={{ color: "#22c55e" }}>
                            <span style={{ color: "#64748b" }}>最高</span> {stats.max}
                          </div>
                          <div style={{ color: "#ef4444" }}>
                            <span style={{ color: "#64748b" }}>最低</span> {stats.min}
                          </div>
                        </div>
                      )}
                    </td>
                  );
                })}
                <td style={{ background: "#fffbeb" }} />
              </tr>
            </tfoot>
          </table>
        </div>
      )}

      {/* Student summary panel */}
      {selectedStudentId && selectedStudent && (
        <div className="card" style={{ marginTop: "24px", border: "2px solid #3b82f6" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "16px" }}>
            <div>
              <h2 style={{ fontSize: "18px", fontWeight: "bold", margin: "0 0 4px" }}>
                {selectedStudent.name}
                <span style={{ fontSize: "14px", fontWeight: "400", color: "#64748b", marginLeft: "8px" }}>
                  {selectedStudent.nameKana}
                </span>
              </h2>
              <p style={{ margin: 0, fontSize: "13px", color: "#64748b" }}>
                {selectedStudent.className}　出席番号 {selectedStudent.number}
              </p>
            </div>
            <button
              className="btn-secondary"
              onClick={() => setSelectedStudentId(null)}
              style={{ fontSize: "13px" }}
            >
              閉じる
            </button>
          </div>

          <div style={{ marginBottom: "12px" }}>
            <span style={{ fontSize: "14px", fontWeight: "600" }}>{selectedSubject?.name}</span>
            <span style={{ fontSize: "13px", color: "#64748b", marginLeft: "8px" }}>の成績一覧</span>
          </div>

          {subjectExams.length === 0 ? (
            <p style={{ color: "#94a3b8", fontSize: "14px" }}>この科目の考査はまだありません。</p>
          ) : (
            <>
              <div style={{ display: "flex", flexWrap: "wrap", gap: "12px", marginBottom: "16px" }}>
                {studentExamScores(selectedStudentId).map(({ exam, score }) => {
                  const pct = score !== null ? Math.round((score / exam.maxScore) * 100) : null;
                  const bgColor = score === null ? "#f8fafc"
                    : pct! >= 80 ? "#f0fdf4"
                    : pct! < 40 ? "#fef2f2"
                    : "#eff6ff";
                  const borderColor = score === null ? "#e2e8f0"
                    : pct! >= 80 ? "#22c55e"
                    : pct! < 40 ? "#ef4444"
                    : "#3b82f6";
                  const textColor = score === null ? "#94a3b8"
                    : pct! >= 80 ? "#15803d"
                    : pct! < 40 ? "#b91c1c"
                    : "#1d4ed8";
                  return (
                    <div
                      key={exam.id}
                      style={{
                        background: bgColor,
                        border: `1px solid ${borderColor}`,
                        borderRadius: "10px",
                        padding: "12px 16px",
                        minWidth: "120px",
                        textAlign: "center",
                      }}
                    >
                      <div style={{ fontSize: "12px", color: "#64748b", marginBottom: "4px" }}>{exam.name}</div>
                      <div style={{ fontSize: "12px", color: "#94a3b8", marginBottom: "8px" }}>{exam.date}</div>
                      <div style={{ fontSize: "22px", fontWeight: "700", color: textColor }}>
                        {score !== null ? score : "—"}
                      </div>
                      <div style={{ fontSize: "12px", color: "#64748b" }}>
                        /{exam.maxScore}点
                        {pct !== null && (
                          <span style={{ marginLeft: "4px", color: textColor }}>({pct}%)</span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Summary bar */}
              <div
                style={{
                  display: "flex",
                  gap: "24px",
                  padding: "12px 16px",
                  background: "#fffbeb",
                  border: "1px solid #fde68a",
                  borderRadius: "8px",
                  flexWrap: "wrap",
                }}
              >
                <div>
                  <span style={{ fontSize: "13px", color: "#92400e" }}>受験数：</span>
                  <span style={{ fontSize: "15px", fontWeight: "600", color: "#92400e" }}>
                    {studentExamScores(selectedStudentId).filter(({ score }) => score !== null).length}
                    <span style={{ fontSize: "13px", fontWeight: "400" }}>/{subjectExams.length}回</span>
                  </span>
                </div>
                <div>
                  <span style={{ fontSize: "13px", color: "#92400e" }}>平均点：</span>
                  <span style={{ fontSize: "15px", fontWeight: "600", color: "#92400e" }}>
                    {studentAvg(selectedStudentId) !== null ? studentAvg(selectedStudentId) : "—"}
                  </span>
                </div>
                {(() => {
                  const scores = studentExamScores(selectedStudentId)
                    .map(({ score }) => score)
                    .filter((v): v is number => v !== null);
                  if (scores.length === 0) return null;
                  return (
                    <>
                      <div>
                        <span style={{ fontSize: "13px", color: "#92400e" }}>最高点：</span>
                        <span style={{ fontSize: "15px", fontWeight: "600", color: "#22c55e" }}>
                          {Math.max(...scores)}
                        </span>
                      </div>
                      <div>
                        <span style={{ fontSize: "13px", color: "#92400e" }}>最低点：</span>
                        <span style={{ fontSize: "15px", fontWeight: "600", color: "#ef4444" }}>
                          {Math.min(...scores)}
                        </span>
                      </div>
                    </>
                  );
                })()}
              </div>
            </>
          )}

          {selectedStudent.notes && (
            <div style={{ marginTop: "12px", padding: "10px 14px", background: "#f8fafc", borderRadius: "8px", fontSize: "13px", color: "#475569" }}>
              <span style={{ fontWeight: "600" }}>備考：</span>{selectedStudent.notes}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

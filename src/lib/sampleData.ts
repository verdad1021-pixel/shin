import { Student, Subject, ScheduleEvent } from "./types";

export const sampleStudents: Student[] = [
  { id: "s1", name: "田中 太郎", nameKana: "タナカ タロウ", number: 1, className: "2年3組", notes: "" },
  { id: "s2", name: "鈴木 花子", nameKana: "スズキ ハナコ", number: 2, className: "2年3組", notes: "" },
  { id: "s3", name: "佐藤 一郎", nameKana: "サトウ イチロウ", number: 3, className: "2年3組", notes: "" },
  { id: "s4", name: "高橋 美咲", nameKana: "タカハシ ミサキ", number: 4, className: "2年3組", notes: "" },
  { id: "s5", name: "伊藤 健太", nameKana: "イトウ ケンタ", number: 5, className: "2年3組", notes: "" },
  { id: "s6", name: "渡辺 さくら", nameKana: "ワタナベ サクラ", number: 6, className: "2年3組", notes: "" },
  { id: "s7", name: "山本 大輔", nameKana: "ヤマモト ダイスケ", number: 7, className: "2年3組", notes: "" },
  { id: "s8", name: "中村 愛", nameKana: "ナカムラ アイ", number: 8, className: "2年3組", notes: "" },
  { id: "s9", name: "小林 翔", nameKana: "コバヤシ ショウ", number: 9, className: "2年3組", notes: "" },
  { id: "s10", name: "加藤 優子", nameKana: "カトウ ユウコ", number: 10, className: "2年3組", notes: "" },
];

export const sampleSubjects: Subject[] = [
  { id: "sub1", name: "日本史B" },
  { id: "sub2", name: "世界史A" },
  { id: "sub3", name: "政治経済" },
  { id: "sub4", name: "現代社会" },
];

export const sampleEvents: ScheduleEvent[] = [
  { id: "ev1", title: "社会科部会", date: "2026-03-19", time: "16:00", category: "meeting", description: "年間指導計画の確認", done: false },
  { id: "ev2", title: "生徒会定例会", date: "2026-03-20", time: "15:30", category: "council", description: "新年度準備について", done: false },
  { id: "ev3", title: "学年通信 原稿締切", date: "2026-03-22", category: "deadline", description: "4月号の原稿提出", done: false },
  { id: "ev4", title: "終業式", date: "2026-03-24", category: "event", description: "", done: false },
  { id: "ev5", title: "広報誌 校正確認", date: "2026-03-25", category: "publicity", description: "春号の最終校正", done: false },
];

export interface Student {
  id: string;
  name: string;
  nameKana: string;
  number: number; // 出席番号
  className: string; // 例: "2年3組"
  notes: string;
}

export interface AttendanceRecord {
  id: string;
  date: string; // YYYY-MM-DD
  studentId: string;
  status: "present" | "absent" | "late" | "earlyLeave" | "official";
  note: string;
}

export interface Subject {
  id: string;
  name: string; // 例: "日本史B", "世界史A", "政治経済", "倫理", "地理B", "現代社会"
}

export interface Exam {
  id: string;
  subjectId: string;
  name: string; // 例: "1学期中間考査"
  date: string;
  maxScore: number;
}

export interface Grade {
  id: string;
  studentId: string;
  examId: string;
  score: number;
}

export interface ScheduleEvent {
  id: string;
  title: string;
  date: string;
  endDate?: string;
  time?: string;
  category: "class" | "meeting" | "event" | "deadline" | "council" | "publicity" | "other";
  description: string;
  done: boolean;
}

export interface Announcement {
  id: string;
  title: string;
  content: string;
  target: "全校" | "保護者" | "教職員" | "生徒";
  status: "draft" | "review" | "published";
  createdAt: string;
  updatedAt: string;
}

export interface CouncilMinutes {
  id: string;
  date: string;
  title: string;
  attendees: string;
  agenda: string;
  decisions: string;
  nextActions: string;
}

export interface BudgetItem {
  id: string;
  category: string;
  description: string;
  amount: number;
  type: "income" | "expense";
  date: string;
  approved: boolean;
}

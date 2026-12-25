import { apiUrl } from "../config";

export type TeacherCardRow = {
  id: string;
  name: string;
  subjects: string[];
  /** Average rating of the teacher's reviewed courses (0 when none are reviewed yet). */
  rating: number;
  ratedCourseCount: number;
  courseCount: number;
  studentCount: number;
  avatarColor: string;
  avatarUrl?: string;
  bio: string;
};

/** Load tutor directory from `GET /api/teachers`. */
export async function fetchTeachers(): Promise<TeacherCardRow[]> {
  const r = await fetch(apiUrl("/api/teachers"));
  if (!r.ok) {
    throw new Error(`teachers ${r.status}`);
  }
  const rows = (await r.json()) as TeacherCardRow[];
  return rows ?? [];
}

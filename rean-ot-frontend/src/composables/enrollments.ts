import { ref } from "vue";
import { apiFetch } from "./api";

export interface EnrolledCourse {
  id: string;
  enrolledAt: string;
  progress: number;
  course: {
    id: string;
    title: string;
    teacherName: string;
    thumbnailGradient: string;
    hasThumbnailImage: boolean;
    duration: string;
    category: string;
  };
}

const enrollments = ref<EnrolledCourse[]>([]);
const loading = ref(false);
const error = ref<string | null>(null);

export async function fetchMyEnrollments() {
  loading.value = true;
  error.value = null;
  try {
    const res = await apiFetch("/api/enrollments/my");
    if (!res.ok) {
      throw new Error("Failed to fetch enrollments");
    }
    enrollments.value = await res.json();
  } catch (err: any) {
    error.value = err.message;
    console.error("Enrollment fetch error:", err);
  } finally {
    loading.value = false;
  }
}

export function useEnrollments() {
  return {
    enrollments,
    loading,
    error,
    fetchMyEnrollments,
  };
}

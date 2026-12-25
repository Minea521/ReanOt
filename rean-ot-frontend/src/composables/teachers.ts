import { ref } from "vue";
import { apiFetch } from "./api";

export interface TeacherProfile {
  id: string;
  userId: string;
  bio: string;
  phone: string;
  subjects: string[];
}

const teacherProfile = ref<TeacherProfile | null>(null);
const loading = ref(false);
const error = ref<string | null>(null);

async function extractErrorMessage(res: Response, defaultMessage: string): Promise<string> {
  try {
    const data = await res.json();
    if (typeof data.message === "string") return data.message;
    if (Array.isArray(data.message)) return data.message.join(", ");
    return data.error || defaultMessage;
  } catch {
    return defaultMessage;
  }
}

export async function fetchMyTeacherProfile(): Promise<void> {
  loading.value = true;
  error.value = null;
  try {
    const res = await apiFetch("/api/teachers/me");
    if (res.status === 404) {
      teacherProfile.value = null;
      return;
    }
    if (!res.ok) {
      const errMsg = await extractErrorMessage(res, "Failed to load teacher profile");
      throw new Error(errMsg);
    }
    teacherProfile.value = await res.json();
  } catch (err: any) {
    console.error("Teacher profile fetch failed:", err);
    error.value = err.message;
  } finally {
    loading.value = false;
  }
}

export async function updateTeacherProfile(data: Partial<TeacherProfile>): Promise<void> {
  loading.value = true;
  error.value = null;
  try {
    const res = await apiFetch("/api/teachers/me", {
      method: "PATCH",
      body: JSON.stringify(data),
    });
    if (!res.ok) {
      const errMsg = await extractErrorMessage(res, "Failed to update teacher profile");
      throw new Error(errMsg);
    }
    teacherProfile.value = await res.json();
  } catch (err: any) {
    console.error("Teacher profile update failed:", err);
    error.value = err.message;
    throw err;
  } finally {
    loading.value = false;
  }
}

export function useTeachers() {
  return {
    teacherProfile,
    loading,
    error,
    fetchMyTeacherProfile,
    updateTeacherProfile,
  };
}

import { ref, computed } from "vue";
import { apiFetch } from "./api";
import type { User } from "./useAuth";

export type ApplicationStatus = "pending" | "approved" | "rejected";

export interface TeacherApplication {
  id: string;
  userId: string;
  user: User; // Embedded User mapping from TypeORM leftJoinAndSelect
  pdfFileKey: string;
  bio: string;
  phone: string;
  status: ApplicationStatus;
  appliedAt: string;
  reviewedAt?: string;
  reviewedBy?: string;
  reviewer?: {
    id: string;
    name: string;
  };
  reviewNotes?: string;
  updatedAt: string;
}

// Global Reactive States matching your pattern
const applications = ref<TeacherApplication[]>([]);
const loading = ref(false);

// Helper parser to guarantee object data mapping consistency
function toApplication(raw: Record<string, any>): TeacherApplication {
  return {
    id: String(raw.id),
    userId: String(raw.userId),
    user: {
      id: String(raw.user?.id),
      name: String(raw.user?.name ?? "Unknown User"),
      email: String(raw.user?.email ?? "N/A"),
      role: raw.user?.role ?? "student",
      avatar: String(raw.user?.avatar ?? "?"),
      avatarColor: String(raw.user?.avatarColor ?? "bg-blue-600"),
      isVerified: Boolean(raw.user?.isVerified ?? false),
    },
    pdfFileKey: String(raw.pdfFileKey ?? ""),
    bio: String(raw.bio ?? ""),
    phone: String(raw.phone ?? ""),
    status: (raw.status as ApplicationStatus) || "pending",
    // Backend returns database fields. Handle fallback safely.
    appliedAt: String(raw.appliedAt || raw.applied_at || ""),
    reviewedAt: raw.reviewedAt || raw.reviewed_at ? String(raw.reviewedAt || raw.reviewed_at) : undefined,
    reviewedBy: raw.reviewedBy || raw.reviewed_by ? String(raw.reviewedBy || raw.reviewed_by) : undefined,
    reviewer: raw.reviewer ? { id: String(raw.reviewer.id), name: String(raw.reviewer.name) } : undefined,
    reviewNotes: raw.reviewNotes ?? raw.review_notes ?? undefined,
    updatedAt: String(raw.updatedAt || raw.updated_at || ""),
  };
}

// Error Message Helper matching your pattern
async function handleApiError(res: Response, defaultMsg: string) {
  let msg = `${defaultMsg} (${res.status})`;
  try {
    const j = await res.json();
    if (typeof j.message === "string") msg = j.message;
    else if (Array.isArray(j.message)) msg = j.message.join(", ");
    else if (typeof j.error === "string") msg = j.error;
  } catch {}
  throw new Error(msg);
}

// Student actions
export async function getMyApplication(): Promise<TeacherApplication | null> {
  const res = await apiFetch("/api/teacher-applications/my-application");
  if (!res.ok) return null;
  const data = await res.json();
  if (data.message === "No application found") return null;
  return toApplication(data);
}

export async function submitTeacherApplication(pdfFileKey: string, bio?: string, phone?: string): Promise<TeacherApplication> {
  const res = await apiFetch("/api/teacher-applications", {
    method: "POST",
    body: JSON.stringify({ pdfFileKey, bio, phone }),
  });
  if (!res.ok) await handleApiError(res, "Submission failed");
  return toApplication(await res.json());
}

// Admin Management Actions
export async function fetchAdminApplications() {
  loading.value = true;
  try {
    const res = await apiFetch("/api/teacher-applications/admin");
    if (!res.ok) await handleApiError(res, "Failed to load admin records");
    
    const list = (await res.json()) as Record<string, any>[];
    applications.value = list.map(toApplication);
  } catch (e) {
    console.error(e);
    throw e;
  } finally {
    loading.value = false;
  }
}

export async function approveApplication(id: string) {
  const res = await apiFetch(`/api/teacher-applications/admin/${id}/approve`, {
    method: "PATCH",
  });
  if (!res.ok) await handleApiError(res, "Approval failed");
  
  // Refresh internal store array cleanly
  await fetchAdminApplications();
}

export async function rejectApplication(id: string, notes?: string) {
  const res = await apiFetch(`/api/teacher-applications/admin/${id}/reject`, {
    method: "PATCH",
    body: JSON.stringify({ notes }),
  });
  if (!res.ok) await handleApiError(res, "Rejection failed");
  
  // Refresh internal store array cleanly
  await fetchAdminApplications();
}

// Unified state manager
export function useTeacherApplications() {
  const pendingCount = computed(() => applications.value.filter(a => a.status === "pending").length);
  const approvedCount = computed(() => applications.value.filter(a => a.status === "approved").length);
  const rejectedCount = computed(() => applications.value.filter(a => a.status === "rejected").length);

  return {
    applications,
    loading,
    pendingCount,
    approvedCount,
    rejectedCount,
    fetchAdminApplications,
    approveApplication,
    rejectApplication,
    getMyApplication,
    submitTeacherApplication,
  };
}
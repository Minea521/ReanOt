import { ref, computed } from "vue";
import { apiFetch } from "./api";

export type ApplicationStatus = "pending" | "approved" | "rejected";

export interface TeacherApplication {
  id: string;
  userId: string;
  pdfFileKey: string;
  bio: string;
  phone: string;
  status: ApplicationStatus;
  appliedAt: string;
  reviewedAt: string | null;
  reviewedBy: string | null;
  reviewNotes: string | null;
  downloadUrl?: string;
  user?: {
    id: string;
    name: string;
    email: string;
    avatar?: string;
    avatarUrl?: string;
    avatarColor?: string;
  };
}

// Global Reactive States
const applications = ref<TeacherApplication[]>([]);
const loading = ref(false);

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

/** Submit a new teacher application reference key to PostgreSQL */
export async function submitTeacherApplication(pdfFileKey: string, bio: string, phone: string): Promise<TeacherApplication> {
  const res = await apiFetch("/api/teacher-applications", {
    method: "POST",
    body: JSON.stringify({ pdfFileKey, bio, phone }),
  });

  if (!res.ok) {
    const errMsg = await extractErrorMessage(res, "Failed to submit application");
    throw new Error(errMsg);
  }
  return res.json();
}

/** Fetch a single application from the admin route (includes the downloadUrl) */
export async function fetchAdminApplicationById(id: string): Promise<TeacherApplication> {
  const res = await apiFetch(`/api/teacher-applications/admin/${id}`);
  if (!res.ok) {
    const errMsg = await extractErrorMessage(res, "Failed to load application details");
    throw new Error(errMsg);
  }
  return res.json();
}

/** Upload the actual physical file directly to the MinIO container bucket */
export async function uploadApplicationPDF(file: File): Promise<string> {
  if (file.type !== "application/pdf") {
    throw new Error("Please upload a PDF file");
  }
  if (file.size > 10 * 1024 * 1024) {
    throw new Error("PDF must be 10MB or smaller");
  }

  // 1. Get a presigned upload URL (the backend picks the file name; the size is part of the signature)
  const params = new URLSearchParams({ category: "applications", contentType: file.type, size: String(file.size) });
  const presignRes = await apiFetch(`/api/storage/presign-upload?${params}`);
  if (!presignRes.ok) {
    throw new Error(await extractErrorMessage(presignRes, "Failed to get an upload URL"));
  }
  const { uploadUrl, key } = await presignRes.json();

  // 2. Transfer the raw binary file bytes directly over to MinIO port 9000
  const minioRes = await fetch(uploadUrl, {
    method: "PUT",
    headers: { "Content-Type": file.type },
    body: file, 
  });

  if (!minioRes.ok) {
    throw new Error("Physical file storage network transmission failed");
  }

  return key; // Return the string reference key to pass to submitTeacherApplication()
}

/** Fetch all system applications for management boards */
export async function fetchAdminApplications(status?: ApplicationStatus, search?: string): Promise<void> {
  loading.value = true;
  try {
    let url = "/api/teacher-applications/admin";
    const params = new URLSearchParams();
    if (status) params.append("status", status);
    if (search) params.append("search", search);
    if (params.toString()) url += `?${params.toString()}`;

    const res = await apiFetch(url);
    if (!res.ok) {
      const errMsg = await extractErrorMessage(res, "Failed to query application registries");
      throw new Error(errMsg);
    }
    applications.value = await res.json();
  } catch (error) {
    console.error("Failed fetching applications layout:", error);
    throw error;
  } finally {
    loading.value = false;
  }
}

export async function getMyApplication(): Promise<TeacherApplication | null> {
  const res = await apiFetch("/api/teacher-applications/my-application");

  if (res.status === 404) return null;

  if (!res.ok) {
    const errMsg = await extractErrorMessage(res, "Failed to fetch application");
    throw new Error(errMsg);
  }

  const data = await res.json();
  if (data?.message === "No application found") return null;
  return data; // 👈 Now returns the app containing the downloadUrl
}

export async function approveApplication(id: string): Promise<void> {
  const res = await apiFetch(`/api/teacher-applications/admin/${id}/approve`, {
    method: "PATCH",
  });
  if (!res.ok) {
    const errMsg = await extractErrorMessage(res, "Failed to approve application");
    throw new Error(errMsg);
  }
  await fetchAdminApplications();
}

export async function rejectApplication(id: string, notes?: string): Promise<void> {
  const res = await apiFetch(`/api/teacher-applications/admin/${id}/reject`, {
    method: "PATCH",
    body: JSON.stringify({ notes }),
  });
  if (!res.ok) {
    const errMsg = await extractErrorMessage(res, "Failed to reject application");
    throw new Error(errMsg);
  }
  await fetchAdminApplications();
}

export function useTeacherApplications() {
  const pendingCount = computed(() => applications.value.filter((a) => a.status === "pending").length);
  const approvedCount = computed(() => applications.value.filter((a) => a.status === "approved").length);
  const rejectedCount = computed(() => applications.value.filter((a) => a.status === "rejected").length);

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
    uploadApplicationPDF,
    fetchAdminApplicationById,
  };
}
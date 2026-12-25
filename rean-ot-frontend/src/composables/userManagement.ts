import { ref, computed } from "vue";
import { apiFetch } from "./api"; // Adjust this path to point to your local api client instance

export type UserRole = "student" | "teacher" | "admin";

export interface ManagedUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  avatar: string;
  avatarUrl?: string;
  avatarColor: string;
  isSuspended: boolean;
}

// Global UI-state caches to keep navigation fast
const users = ref<ManagedUser[]>([]);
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

/** Admin Operation: Fetch all system users from the database */
export async function fetchAdminUsers(): Promise<void> {
  loading.value = true;
  error.value = null;
  try {
    const res = await apiFetch("/api/admin/users");
    if (!res.ok) {
      const errMsg = await extractErrorMessage(res, "Failed to load directory list");
      throw new Error(errMsg);
    }
    users.value = await res.json();
  } catch (err: any) {
    console.error("Admin user list fetch failed:", err);
    error.value = err.message || "An unknown error occurred while updating directory ledger";
    throw err;
  } finally {
    loading.value = false;
  }
}

/** Admin Operation: Suspend a targeted user account */
export async function suspendUser(id: string): Promise<void> {
  error.value = null;
  try {
    const res = await apiFetch(`/api/admin/users/${id}/suspend`, {
      method: "PATCH",
    });

    if (!res.ok) {
      const errMsg = await extractErrorMessage(res, "Failed to suspend account");
      throw new Error(errMsg);
    }

    await fetchAdminUsers();
  } catch (err: any) {
    console.error(`Suspension execution failed for user ${id}:`, err);
    error.value = err.message;
    throw err;
  }
}

/** Admin Operation: Unsuspend a targeted user account */
export async function unsuspendUser(id: string): Promise<void> {
  error.value = null;
  try {
    const res = await apiFetch(`/api/admin/users/${id}/unsuspend`, {
      method: "PATCH",
    });

    if (!res.ok) {
      const errMsg = await extractErrorMessage(res, "Failed to unsuspend account");
      throw new Error(errMsg);
    }

    await fetchAdminUsers();
  } catch (err: any) {
    console.error(`Unsuspension execution failed for user ${id}:`, err);
    error.value = err.message;
    throw err;
  }
}

/** Unified Composable Hook Export */
export function useUserManagement() {
  // Aggregate Metrics computed instantly from the data payload
  const totalCount = computed(() => users.value.length);
  const studentCount = computed(() => users.value.filter((u) => u.role === "student").length);
  const teacherCount = computed(() => users.value.filter((u) => u.role === "teacher").length);
  const adminCount = computed(() => users.value.filter((u) => u.role === "admin").length);
  const suspendedCount = computed(() => users.value.filter((u) => u.isSuspended).length);

  return {
    users,
    loading,
    error,
    totalCount,
    studentCount,
    teacherCount,
    adminCount,
    suspendedCount,
    fetchAdminUsers,
    suspendUser,
    unsuspendUser,
  };
}
import { ref, computed } from "vue";
import { apiFetch, setAccessToken, getAccessToken } from "./api";

export type UserRole = "student" | "teacher" | "admin";

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  avatar: string;
  avatarUrl?: string;
  avatarColor: string;
  isVerified: boolean;
}

const user = ref<User | null>(null);

function mapRole(r: string): UserRole {
  if (r === "teacher" || r === "admin" || r === "student") return r;
  return "student";
}

function toUser(raw: Record<string, unknown>): User {
  return {
    id: String(raw.id),
    name: String(raw.name),
    email: String(raw.email),
    role: mapRole(String(raw.role)),
    avatar: String(raw.avatar ?? "?"),
    avatarUrl: raw.avatarUrl ? String(raw.avatarUrl) : undefined,
    avatarColor: String(raw.avatarColor ?? "bg-blue-600"),
    isVerified: Boolean(raw.isVerified),
  };
}

export function setSession(accessToken: string, u: User, persistent = true) {
  setAccessToken(accessToken, persistent);
  user.value = u;
}

export function clearSession() {
  setAccessToken(null);
  user.value = null;
}

export async function initAuth() {
  if (!getAccessToken()) return;
  const res = await apiFetch("/api/auth/me");
  if (!res.ok) {
    clearSession();
    return;
  }
  const data = (await res.json()) as Record<string, unknown>;
  user.value = toUser(data);
}

export async function loginWithPassword(email: string, password: string, rememberMe = false, turnstileToken?: string) {
  let res: Response;
  try {
    res = await apiFetch("/api/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password, rememberMe, turnstileToken }),
    });
  } catch (e) {
    const hint =
      e instanceof TypeError
        ? " Cannot reach the API — is the backend running? Open the site on the same host/port as your API, or set VITE_API_BASE_URL (see .env.example)."
        : "";
    throw new Error(`Network error while signing in.${hint}`);
  }
  if (!res.ok) {
    let msg = `Login failed (${res.status})`;
    try {
      const j = (await res.json()) as {
        message?: string | string[];
        error?: string;
      };
      if (typeof j.message === "string") msg = j.message;
      else if (Array.isArray(j.message)) msg = j.message.join(", ");
      else if (typeof j.error === "string") msg = j.error;
    } catch {
      /* use default */
    }
    throw new Error(msg);
  }
  const body = (await res.json()) as {
    accessToken: string;
    user: Record<string, unknown>;
  };
  setSession(body.accessToken, toUser(body.user), rememberMe);
}

export async function registerAccount(name: string, email: string, password: string, turnstileToken?: string) {
  let res: Response;
  try {
    res = await apiFetch("/api/auth/register", {
      method: "POST",
      body: JSON.stringify({ name, email, password, turnstileToken }),
    });
  } catch (e) {
    const hint =
      e instanceof TypeError
        ? " Cannot reach the API — is the backend running? Match the site URL with your setup, or set VITE_API_BASE_URL (see frontend .env.example)."
        : "";
    throw new Error(`Network error while signing up.${hint}`);
  }
  if (!res.ok) {
    let msg = `Registration failed (${res.status})`;
    try {
      const j = (await res.json()) as {
        message?: string | string[];
        error?: string;
      };
      if (typeof j.message === "string") msg = j.message;
      else if (Array.isArray(j.message)) msg = j.message.join(", ");
      else if (typeof j.error === "string") msg = j.error;
    } catch {
      /* use default */
    }
    throw new Error(msg);
  }
  return await res.json();
}

export async function verifyEmail(email: string, code: string) {
  const res = await apiFetch("/api/auth/verify-email", {
    method: "POST",
    body: JSON.stringify({ email, code }),
  });
  if (!res.ok) {
    const j = await res.json();
    throw new Error(j.message || "Verification failed");
  }
  const body = await res.json();
  setSession(body.accessToken, toUser(body.user), true);
}

/** First message from a NestJS error response, or the fallback. */
async function apiError(res: Response, fallback: string): Promise<string> {
  const j = (await res.json().catch(() => ({}))) as { message?: string | string[] };
  return (Array.isArray(j.message) ? j.message[0] : j.message) || fallback;
}

export async function resendVerification(email: string, turnstileToken?: string) {
  const res = await apiFetch("/api/auth/resend-verification", {
    method: "POST",
    body: JSON.stringify({ email, turnstileToken }),
  });
  if (!res.ok) {
    throw new Error(await apiError(res, "Failed to resend verification code"));
  }
}

export async function forgotPassword(email: string, turnstileToken?: string) {
  const res = await apiFetch("/api/auth/forgot-password", {
    method: "POST",
    body: JSON.stringify({ email, turnstileToken }),
  });
  if (!res.ok) {
    throw new Error(await apiError(res, "Failed to request password reset"));
  }
}

export async function resetPassword(email: string, code: string, newPassword: any) {
  const res = await apiFetch("/api/auth/reset-password", {
    method: "POST",
    body: JSON.stringify({ email, code, newPassword }),
  });
  if (!res.ok) {
    const j = await res.json();
    throw new Error(j.message || "Failed to reset password");
  }
}

export async function loginWithGoogleCredential(credential: string, rememberMe = true) {
  let res: Response;
  try {
    res = await apiFetch("/api/auth/google", {
      method: "POST",
      body: JSON.stringify({ credential, rememberMe }),
    });
  } catch (e) {
    const hint =
      e instanceof TypeError
        ? " Cannot reach the API — is the backend running? Or set VITE_API_BASE_URL."
        : "";
    throw new Error(`Network error during Google sign-in.${hint}`);
  }
  if (!res.ok) {
    let msg = `Google sign-in failed (${res.status})`;
    try {
      const j = (await res.json()) as {
        message?: string | string[];
        error?: string;
      };
      if (typeof j.message === "string") msg = j.message;
      else if (Array.isArray(j.message)) msg = j.message.join(", ");
      else if (typeof j.error === "string") msg = j.error;
    } catch {
      /* use default */
    }
    throw new Error(msg);
  }
  const body = (await res.json()) as {
    accessToken: string;
    user: Record<string, unknown>;
  };
  setSession(body.accessToken, toUser(body.user), rememberMe);
}

export async function updateProfile(data: { name?: string; avatar?: string }) {
  const res = await apiFetch("/api/users/me", {
    method: "PATCH",
    body: JSON.stringify(data),
  });
  if (!res.ok) {
    throw new Error("Failed to update profile");
  }
  const updatedUser = await res.json();
  user.value = toUser(updatedUser);
}

export function useAuth() {
  const isLoggedIn = computed(() => !!user.value);

  const logout = () => {
    clearSession();
  };

  return {
    user,
    isLoggedIn,
    logout,
    loginWithPassword,
    loginWithGoogleCredential,
    registerAccount,
    updateProfile,
    verifyEmail,
    resendVerification,
    forgotPassword,
    resetPassword,
  };
}

/** Subjects offered when posting a learning request; also used by the request board filter. */
export const REQUEST_SUBJECTS = [
  "Programming",
  "Mathematics",
  "English",
  "Languages",
  "Design",
  "Business",
  "Sciences",
] as const;

/** Matches MAX_OPEN_REQUESTS in the backend (requests.service.ts), which enforces it. */
export const MAX_OPEN_REQUESTS = 5;

export type LearningRequest = {
  id: string;
  subject: string;
  title: string;
  description: string;
  status: "open" | "closed" | string;
  createdAt: string;
  responseCount: number;
  student: { id: string; name: string; avatarUrl?: string; avatarColor: string } | null;
};

export type RequestResponseView = {
  id: string;
  message: string;
  createdAt: string;
  teacher: { name: string; avatarColor: string; profileId: string | null };
  course: { id: string; title: string; price: number } | null;
};

/** First message from a NestJS error body, or the fallback. */
export async function errorMessage(res: Response, fallback: string): Promise<string> {
  const j = (await res.json().catch(() => ({}))) as { message?: string | string[] };
  return (Array.isArray(j.message) ? j.message[0] : j.message) || fallback;
}

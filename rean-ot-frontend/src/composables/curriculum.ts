/** The API lists the free module (if any) first. */
export type ModuleRow = { id: string; title: string; sortOrder: number; isFree?: boolean };

export type ModuleGroup<L> = {
  /** null for the fallback group of lessons whose module is missing. */
  id: string | null;
  title: string;
  /** Display number: 0 for the free intro module, then 1, 2, ... */
  number: number;
  isFree: boolean;
  /** Each lesson with its index in the original flat list. */
  lessons: { lesson: L; index: number }[];
};

/**
 * Groups the API's flat lesson list (already ordered by module) under its modules.
 * Keeping the flat index lets callers that navigate by index keep working unchanged.
 */
export function groupLessonsByModule<L extends { moduleId?: string | null }>(
  modules: ModuleRow[],
  lessons: L[],
): ModuleGroup<L>[] {
  const offset = modules[0]?.isFree ? 0 : 1;
  const groups: ModuleGroup<L>[] = modules.map((m, i) => ({
    id: m.id,
    title: m.title,
    number: i + offset,
    isFree: !!m.isFree,
    lessons: [],
  }));
  const byId = new Map(groups.map((g) => [g.id, g]));
  const orphans: ModuleGroup<L>["lessons"] = [];
  lessons.forEach((lesson, index) => {
    const g = lesson.moduleId ? byId.get(lesson.moduleId) : undefined;
    (g ? g.lessons : orphans).push({ lesson, index });
  });
  if (orphans.length) {
    groups.push({ id: null, title: "Other lessons", number: groups.length + offset, isFree: false, lessons: orphans });
  }
  return groups;
}

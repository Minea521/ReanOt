import { apiUrl } from "../config";
import type { ApiCourseRow } from "./courses";
import { toCourseCardProps } from "./courses";

export type CourseCardModel = ReturnType<typeof toCourseCardProps>;

export type CourseGridFetchMeta = {
  items: CourseCardModel[];
  /**
   * True when `GET /api/courses` still looks like an older backend build
   * (e.g. includes `teacherId` / full description rows and omits `hasPreviewVideo`).
   * Video grids cannot work until that process is replaced with the current `rean-ot-backend` tree.
   */
  staleListApi: boolean;
  /**
   * Current-style list, but nothing advertises a preview — DB/MinIO has no `preview_video_key` rows yet.
   */
  noPreviewObjects: boolean;
};

function listPayloadLooksStale(rows: ApiCourseRow[]): boolean {
  if (!rows.length) {
    return false;
  }
  const r = rows[0] as Record<string, unknown>;
  const likeOldShape = "teacherId" in r;
  const hasPreviewFields = "hasPreviewVideo" in r || "previewVideoKey" in r;
  return likeOldShape && !hasPreviewFields;
}

/** Load catalog rows and detect common misconfiguration (old API binary, empty previews). */
export async function fetchCourseGridWithMeta(limit = 100): Promise<CourseGridFetchMeta> {
  const r = await fetch(apiUrl(`/api/courses?limit=${limit}`));
  if (!r.ok) {
    throw new Error(`courses ${r.status}`);
  }
  const body = (await r.json()) as { data: ApiCourseRow[] };
  if (!body.data?.length) {
    return { items: [], staleListApi: false, noPreviewObjects: false };
  }
  const staleListApi = listPayloadLooksStale(body.data);
  const items = body.data.map(toCourseCardProps);
  const noPreviewObjects = !staleListApi && items.length > 0 && items.every((c) => !c.hasPreviewVideo);

  return { items, staleListApi, noPreviewObjects };
}

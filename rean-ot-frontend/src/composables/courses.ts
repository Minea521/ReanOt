/** Shape returned in `GET /api/courses` list `data[]`. */
export type ApiCourseRow = {
  id: string;
  title: string;
  teacherName?: string;
  teacher?: string;
  price: number;
  rating: number;
  thumbnailGradient: string;
  duration: string;
  studentCount: number;
  category: string;
  hasPreviewVideo?: boolean;
  has_preview_video?: boolean;
  /** Present on some API shapes; used as fallback for cards when hasPreviewVideo is absent. */
  previewVideoKey?: string | null;
  preview_video_key?: string | null;
  hasThumbnailImage?: boolean;
  courseType?: string; 
};

export function toCourseCardProps(c: ApiCourseRow) {
  const raw = c as ApiCourseRow & Record<string, unknown>;
  const teacher =
    (typeof c.teacherName === "string" && c.teacherName) ||
    (typeof c.teacher === "string" && c.teacher) ||
    (typeof raw.teacher === "string" && raw.teacher) ||
    "";
  const key =
    (typeof c.previewVideoKey === "string" ? c.previewVideoKey : null) ??
    (typeof c.preview_video_key === "string" ? c.preview_video_key : null) ??
    (typeof raw.preview_video_key === "string" ? raw.preview_video_key : null);
  const hasExplicit =
    typeof c.hasPreviewVideo === "boolean"
      ? c.hasPreviewVideo
      : typeof c.has_preview_video === "boolean"
        ? c.has_preview_video
        : typeof raw.has_preview_video === "boolean"
          ? raw.has_preview_video
          : undefined;

  return {
    id: c.id,
    title: c.title,
    teacher,
    price: c.price,
    rating: c.rating,
    thumbnailGradient: c.thumbnailGradient,
    duration: c.duration,
    studentCount: c.studentCount,
    category: c.category,
    hasPreviewVideo: hasExplicit ?? Boolean(key?.trim()),
    hasThumbnailImage: c.hasThumbnailImage ?? false,
    courseType: c.courseType ?? 'recorded',  
  };
}

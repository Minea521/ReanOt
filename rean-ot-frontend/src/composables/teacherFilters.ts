export type SubjectFilter =
  | "all"
  | "programming"
  | "mathematics"
  | "languages"
  | "design"
  | "business"
  | "sciences";

export type RatingFilter = "any" | "4.5" | "4.0" | "3.5";

export type FilterState = {
  subject: SubjectFilter;
  rating: RatingFilter;
};

export const SUBJECT_LABELS: Record<SubjectFilter, string> = {
  all: "All Subjects",
  programming: "Programming",
  mathematics: "Mathematics",
  languages: "Languages",
  design: "Design",
  business: "Business",
  sciences: "Sciences",
};

export const RATING_LABELS: Record<RatingFilter, string> = {
  any: "Any Rating",
  "4.5": "4.5+ Stars",
  "4.0": "4.0+ Stars",
  "3.5": "3.5+ Stars",
};

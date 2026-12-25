/** Full catalog (Explore Courses); home page shows first 4 as featured. */
export const courses = [
  { id: "1", title: "Intro to Vue.js for Beginners", teacher: "Chan Dara", price: 20, rating: 4.8, thumbnailGradient: "from-emerald-400 to-teal-600", duration: "6 lessons", studentCount: 1240, category: "Programming" },
  { id: "2", title: "Basic Photography & Lighting", teacher: "Sophea N.", price: 25, rating: 4.9, thumbnailGradient: "from-purple-500 to-indigo-600", duration: "12 lessons", studentCount: 850, category: "Design" },
  { id: "3", title: "Python for Data Science", teacher: "Lim Vanna", price: 30, rating: 5.0, thumbnailGradient: "from-blue-500 to-cyan-600", duration: "15 lessons", studentCount: 420, category: "Programming" },
  { id: "4", title: "English Conversation Masterclass", teacher: "Sok Sreymom", price: 15, rating: 4.7, thumbnailGradient: "from-blue-400 to-blue-700", duration: "8 lessons", studentCount: 2100, category: "Languages" },
  { id: "5", title: "Graphic Design Basics with Illustrator", teacher: "Kosal T.", price: 35, rating: 4.6, thumbnailGradient: "from-orange-400 to-red-500", duration: "10 lessons", studentCount: 530, category: "Design" },
  { id: "6", title: "Business Accounting 101", teacher: "Rithy P.", price: 22, rating: 4.5, thumbnailGradient: "from-green-500 to-emerald-700", duration: "8 lessons", studentCount: 310, category: "Business" },
  { id: "7", title: "Mastering React & Tailwind", teacher: "Chan Dara", price: 40, rating: 4.9, thumbnailGradient: "from-sky-400 to-blue-600", duration: "20 lessons", studentCount: 890, category: "Programming" },
  { id: "8", title: "Japanese for Beginners (N5)", teacher: "Yuko M.", price: 18, rating: 4.8, thumbnailGradient: "from-pink-400 to-rose-600", duration: "14 lessons", studentCount: 650, category: "Languages" },
  { id: "9", title: "Digital Marketing Fundamentals", teacher: "Vanna K.", price: 28, rating: 4.7, thumbnailGradient: "from-orange-500 to-red-600", duration: "12 lessons", studentCount: 720, category: "Marketing" },
  { id: "10", title: "UI/UX Design Masterclass", teacher: "Sophea N.", price: 45, rating: 4.9, thumbnailGradient: "from-purple-400 to-pink-600", duration: "18 lessons", studentCount: 980, category: "Design" },
  { id: "11", title: "Guitar for Beginners", teacher: "Dara M.", price: 20, rating: 4.6, thumbnailGradient: "from-yellow-400 to-orange-500", duration: "10 lessons", studentCount: 450, category: "Music" },
  { id: "12", title: "Advanced JavaScript Patterns", teacher: "Lim Vanna", price: 50, rating: 5.0, thumbnailGradient: "from-indigo-500 to-purple-600", duration: "22 lessons", studentCount: 340, category: "Programming" },
];

export const teachers = [
  {
    id: "1",
    name: "Chan Dara",
    subjects: ["Mathematics", "Physics"],
    hourlyRate: 15,
    rating: 4.9,
    avatarInitials: "CD",
    avatarColor: "bg-blue-600",
    completedClasses: 120,
    bio: "Experienced university lecturer specializing in advanced mathematics and physics for high school and college students.",
  },
  {
    id: "2",
    name: "Sok Sreymom",
    subjects: ["English", "IELTS Prep"],
    hourlyRate: 12,
    rating: 4.8,
    avatarInitials: "SS",
    avatarColor: "bg-purple-600",
    completedClasses: 340,
    bio: "Certified TEFL instructor helping students achieve their target IELTS scores through interactive conversational practice.",
  },
  {
    id: "3",
    name: "Lim Vanna",
    subjects: ["Python", "Java", "Web Dev"],
    hourlyRate: 20,
    rating: 5.0,
    avatarInitials: "LV",
    avatarColor: "bg-emerald-600",
    completedClasses: 85,
    bio: "Senior software engineer at a top tech firm. I teach practical coding skills that get you hired.",
  },
  {
    id: "4",
    name: "Kosal T.",
    subjects: ["Graphic Design", "UI/UX"],
    hourlyRate: 18,
    rating: 4.7,
    avatarInitials: "KT",
    avatarColor: "bg-orange-500",
    completedClasses: 64,
    bio: "Freelance designer with 5+ years of experience. Learn Adobe Creative Suite and Figma from scratch.",
  },
  {
    id: "5",
    name: "Rithy P.",
    subjects: ["Accounting", "Business"],
    hourlyRate: 25,
    rating: 4.6,
    avatarInitials: "RP",
    avatarColor: "bg-indigo-600",
    completedClasses: 42,
    bio: "CPA certified professional offering tutoring for accounting students and small business owners.",
  },
  {
    id: "6",
    name: "Sophea N.",
    subjects: ["Photography", "Editing"],
    hourlyRate: 15,
    rating: 4.9,
    avatarInitials: "SN",
    avatarColor: "bg-rose-500",
    completedClasses: 110,
    bio: "Professional wedding and portrait photographer. Master your camera settings and Lightroom editing.",
  },
];

export type TeacherProfileCourse = {
  id: string;
  title: string;
  price: number;
  rating: number;
  studentCount: number;
  thumbnailGradient: string;
};

export type TeacherProfileReview = {
  id: number;
  user: string;
  rating: number;
  date: string;
  subject: string;
  comment: string;
};

export type TeacherProfileEducation = { degree: string; institution: string; year: string };

export type TeacherProfilePageData = {
  id: string;
  name: string;
  avatarInitials: string;
  avatarColor: string;
  tagline: string;
  hourlyRate: number;
  rating: number;
  reviewCount: number;
  completedClasses: number;
  activeStudents: number;
  responseRate: string;
  responseTime: string;
  location: string;
  languages: string[];
  subjects: string[];
  about: string;
  education: TeacherProfileEducation[];
  availability: string;
  reviews: TeacherProfileReview[];
  courses: TeacherProfileCourse[];
};

/** Matches React `TeacherProfilePage` mock for teacher id "1". */
const CHAN_DARA_FULL_PROFILE: TeacherProfilePageData = {
  id: "1",
  name: "Chan Dara",
  avatarInitials: "CD",
  avatarColor: "bg-blue-600",
  tagline: "Senior Developer & Mathematics Lecturer",
  hourlyRate: 15,
  rating: 4.9,
  reviewCount: 128,
  completedClasses: 340,
  activeStudents: 45,
  responseRate: "98%",
  responseTime: "within 1 hour",
  location: "Phnom Penh, Cambodia",
  languages: ["Khmer (Native)", "English (Fluent)"],
  subjects: ["Mathematics", "Physics", "Vue.js", "React"],
  about: `Hello! I'm Dara, a passionate educator and software developer based in Phnom Penh. With over 8 years of experience in both academia and the tech industry, I bring a unique, practical perspective to my teaching.

I specialize in breaking down complex mathematical concepts and programming paradigms into simple, digestible lessons. Whether you're a high school student preparing for national exams, or an aspiring developer looking to build your first web application, I tailor my teaching approach to your specific learning style and goals.

My teaching philosophy centers on active problem-solving rather than passive listening. In our sessions, expect to write code, solve equations, and build real things.`,
  education: [
    { degree: "MSc in Computer Science", institution: "Royal University of Phnom Penh", year: "2018" },
    { degree: "BSc in Mathematics", institution: "Royal University of Phnom Penh", year: "2015" },
  ],
  availability: "Available Mon-Fri 6:00 PM - 9:00 PM, Sat-Sun 9:00 AM - 5:00 PM",
  reviews: [
    {
      id: 1,
      user: "Sokha M.",
      rating: 5,
      date: "2 weeks ago",
      subject: "Vue.js Tutoring",
      comment:
        "Dara is an exceptional tutor. He helped me debug a complex state management issue in my project and explained the underlying concepts so clearly. Highly recommended for programming help!",
    },
    {
      id: 2,
      user: "Vireak T.",
      rating: 5,
      date: "1 month ago",
      subject: "Grade 12 Mathematics",
      comment:
        "My son's math grades improved significantly after just one month of tutoring with Teacher Dara. He is patient and knows how to explain difficult topics.",
    },
    {
      id: 3,
      user: "Bopha K.",
      rating: 4,
      date: "2 months ago",
      subject: "React Basics",
      comment: "Great sessions. Very knowledgeable and provides excellent practical exercises.",
    },
  ],
  courses: [
    {
      id: "1",
      title: "Intro to Vue.js for Beginners",
      price: 20,
      rating: 4.8,
      studentCount: 1240,
      thumbnailGradient: "from-emerald-400 to-teal-600",
    },
    {
      id: "7",
      title: "Mastering React & Tailwind",
      price: 40,
      rating: 4.9,
      studentCount: 890,
      thumbnailGradient: "from-sky-400 to-blue-600",
    },
  ],
};

function defaultReviews(teacherName: string, mainSubject: string): TeacherProfileReview[] {
  const first = teacherName.split(" ")[0];
  return [
    {
      id: 1,
      user: "Sokha M.",
      rating: 5,
      date: "2 weeks ago",
      subject: `${mainSubject} session`,
      comment: `Excellent sessions with ${first}. Clear explanations and practical tips I could use right away.`,
    },
    {
      id: 2,
      user: "Vireak T.",
      rating: 5,
      date: "1 month ago",
      subject: mainSubject,
      comment: "Patient, professional, and very responsive. I would book again without hesitation.",
    },
    {
      id: 3,
      user: "Bopha K.",
      rating: 4,
      date: "2 months ago",
      subject: "Follow-up",
      comment: "Great experience overall. The lessons were well structured and matched my goals.",
    },
  ];
}

export function getTeacherProfilePageData(id: string | string[]): TeacherProfilePageData {
  const raw = Array.isArray(id) ? id[0] : id;
  if (raw === "1" || raw === undefined || raw === "") {
    return CHAN_DARA_FULL_PROFILE;
  }

  const t = teachers.find((x) => x.id === raw);
  if (!t) {
    return CHAN_DARA_FULL_PROFILE;
  }

  const myCourses: TeacherProfileCourse[] = courses
    .filter((c) => c.teacher === t.name)
    .map((c) => ({
      id: c.id,
      title: c.title,
      price: c.price,
      rating: c.rating,
      studentCount: c.studentCount,
      thumbnailGradient: c.thumbnailGradient,
    }));

  const mainSub = t.subjects[0] ?? "General";
  const reviewCount = Math.max(12, Math.round(t.completedClasses * 0.35 + t.rating * 8));
  const about = `${t.bio}

I work with students to set clear goals and track progress. Sessions combine structured lessons with time for your questions, so you always leave with something concrete to practice.`;

  return {
    id: t.id,
    name: t.name,
    avatarInitials: t.avatarInitials,
    avatarColor: t.avatarColor,
    tagline: `${t.subjects.join(" · ")} · Online & in person`,
    hourlyRate: t.hourlyRate,
    rating: t.rating,
    reviewCount,
    completedClasses: t.completedClasses,
    activeStudents: Math.max(8, Math.round(t.completedClasses / 6)),
    responseRate: "95%",
    responseTime: "within 2 hours",
    location: "Phnom Penh, Cambodia",
    languages: ["Khmer (Native)", "English (Conversational)"],
    subjects: t.subjects,
    about,
    education: [
      { degree: "BSc (Education & Training)", institution: "Royal University of Phnom Penh", year: "2017" },
      { degree: "Professional development", institution: "National Institute of Education", year: "2019" },
    ],
    availability: "Available Mon–Fri 5:00 PM – 9:00 PM, Sat–Sun 9:00 AM – 6:00 PM",
    reviews: defaultReviews(t.name, mainSub),
    courses: myCourses,
  };
}

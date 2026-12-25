import { createRouter, createWebHistory } from "vue-router";

// Public Pages
import HomePage from "../pages/HomePage.vue";
import LoginPage from "../pages/LoginPage.vue";
import SignupPage from "../pages/SignupPage.vue";
import ForgotPasswordPage from "../pages/ForgotPasswordPage.vue";
import AboutPage from "../pages/AboutPage.vue";
import TermsPage from "../pages/TermsPage.vue";
import HelpCenter from "../pages/HelpCenter.vue";
import SearchResultsPage from "../pages/SearchResultsPage.vue";
import NotFoundPage from "../pages/NotFoundPage.vue";
import VerifyEmailPage from "../pages/VerifyEmailPage.vue";

// Shared/Core Pages
import ProfileSettingPage from "../pages/ProfileSettingPage.vue";
import CartPage from "../pages/CartPage.vue";
import NotificationPage from "../components/NotificationsPanel.vue";
import PaymentPage from "../pages/PaymentSuccessPage.vue";
import CheckoutPage from "../pages/CheckoutPage.vue";
import RequestsPage from "../pages/RequestsPage.vue";
import ApplicationPage from "@/pages/ApplicationPage.vue";

// Course Pages
import CoursePage from "@/pages/coursePages/CoursesPage.vue";
import CourseDetailPage from "@/pages/coursePages/CourseDetailPage.vue";
import LessonViewerPage from "@/pages/LessonViewerPage.vue";
import CourseManagementPage from "@/pages/coursePages/CourseManagementPage.vue";

// Layouts
import DashboardLayout from "../layouts/dashboardLayout.vue";

// Teacher Pages
import BecomeTeacherPage from "../pages/becomeTeacherPage.vue";
import TeacherPage from "@/pages/teacher/TeachersPage.vue"; 
import TeacherOverviewPage from "../pages/teacher/TeacherOverviewPage.vue";
import TeacherStudentPage from "../pages/teacher/TeacherStudentPage.vue";
import TeacherSchedulePage from "../pages/teacher/TeacherSchedulePage.vue";
import ScheduleLiveClassPage from "../pages/teacher/ScheduleLiveClassPage.vue";
import TeacherEarningPage from "../pages/teacher/TeacherEarningPage.vue";
import TeacherReviewPage from "../pages/teacher/TeacherReviewPage.vue";
import TeacherProfilePage from "@/pages/teacher/TeacherProfilePage.vue";
import TeacherMyCoursePage from "@/pages/teacher/teacherMyCoursePage.vue";
import CreateCoursePage from "@/pages/coursePages/CreateCoursePage.vue";

// Student Pages
import StudentOverviewPage from "../pages/student/StudentOverviewPage.vue";
import StudentCoursePage from "@/pages/student/StudentCoursePage.vue";
import StudentMyRequestsPage from "../pages/student/StudentMyRequestsPage.vue";
import StudentCertificatesPage from "../pages/student/StudentCertificatesPage.vue";
import StudentLiveClassesPage from "../pages/student/StudentLiveClassesPage.vue";
import StudentHelpPage from "../pages/student/StudentHelpPage.vue";

// Admin Pages
import AdminOverviewPage from "@/pages/admin/AdminOverviewPage.vue";
import AdminTeachersPage from "@/pages/admin/AdminTeachersPage.vue";
import AdminUsersPage from "@/pages/admin/AdminUsersPage.vue";
import AdminAnalyticsPage from "@/pages/admin/AdminAnalyticsPage.vue";
import AdminCoursesPage from "@/pages/admin/AdminCoursesPage.vue";
import AdminModerationPage from "@/pages/admin/AdminModerationPage.vue";
import AdminPromotionsPage from "@/pages/admin/AdminPromotionsPage.vue";
import AdminReportsPage from "@/pages/admin/AdminReportsPage.vue";
import AdminTransactionsPage from "@/pages/admin/AdminTransactionsPage.vue";

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    // PUBLIC & CORE ROUTES
    { path: "/", name: "home", component: HomePage },
    { path: "/login", name: "login", component: LoginPage },
    { path: "/signup", name: "signup", component: SignupPage },
    { path: "/verify-email", name: "verify-email", component: VerifyEmailPage },
    { path: "/forgot-password", name: "forgot-password", component: ForgotPasswordPage },
    { path: "/about", name: "about", component: AboutPage },
    { path: "/terms", name: "terms", component: TermsPage },
    { path: "/help", name: "help", component: HelpCenter },
    { path: "/search", name: "search-results", component: SearchResultsPage },
    { path: "/cart", name: "cart", component: CartPage },
    { path: "/notification", name: "notification", component: NotificationPage },
    { path: "/payment-success", name: "payment-success", component: PaymentPage },
    { path: "/checkout/:courseId", name: "checkout", component: CheckoutPage },
    { path: "/requests", name: "request", component: RequestsPage },
    { path: "/application", name: "application", component: ApplicationPage },
    { path: "/profile-setting", name: "profile-setting", component: ProfileSettingPage },
    
    // Course Viewing (Public/Student)
    { path: "/courses", name: "courses", component: CoursePage },
    { path: "/course/:id", name: "course-detail", component: CourseDetailPage, props: true },
    { path: "/teachers", name: "teachers-list", component: TeacherPage },
    { path: "/become-teacher", name: "become-teacher", component: BecomeTeacherPage },
    { path: "/lesson/:courseId", name: "lesson-viewer", component: LessonViewerPage },
    { path: "/teacher/profile/:teacherId", name: "teacher-profile", component: TeacherProfilePage },

    // TEACHER DASHBOARD (Nested under DashboardLayout)
    {
      path: "/teacher",
      component: DashboardLayout,
      children: [
        { path: "", redirect: { name: "teacher-overview" } },
        { path: "overview", name: "teacher-overview", component: TeacherOverviewPage },
        { path: "students", name: "teacher-students", component: TeacherStudentPage },
        { path: "courses", name: "teacher-my-courses", component: TeacherMyCoursePage },
        { path: "create-course", name: "teacher-create-course", component: CreateCoursePage },
        { path: "manage-course/:courseId", name: "teacher-manage-course", component: CourseManagementPage, props: true },
        { path: "schedule-class", name: "teacher-schedule-class", component: ScheduleLiveClassPage },
        { path: "schedule", name: "teacher-schedule", component: TeacherSchedulePage },
        { path: "earnings", name: "teacher-earnings", component: TeacherEarningPage },
        { path: "reviews", name: "teacher-reviews", component: TeacherReviewPage },
        { path: "my-requests", name: "teacher-my-requests", component: StudentMyRequestsPage },
        { path: "settings", redirect: { name: "profile-setting" } },
      ],
    },

    // STUDENT DASHBOARD (Nested under DashboardLayout)
    {
      path: "/student",
      component: DashboardLayout,
      children: [
        { path: "", redirect: { name: "student-overview" } },
        { path: "overview", name: "student-overview", component: StudentOverviewPage },
        { path: "courses", name: "student-courses", component: StudentCoursePage },
        { path: "my-requests", name: "student-my-requests", component: StudentMyRequestsPage },
        { path: "certificates", name: "student-certificates", alias: "certification", component: StudentCertificatesPage },
        { path: "live-classes", name: "student-live-class", component: StudentLiveClassesPage },
        { path: "help", name: "student-help", component: StudentHelpPage },
        { path: "settings", redirect: { name: "profile-setting" } },
      ],
    },

    // ADMIN DASHBOARD (Nested under DashboardLayout)
    {
      path: "/admin",
      component: DashboardLayout,
      children: [
        { path: "", redirect: { name: "admin-overview" } },
        { path: "overview", name: "admin-overview", component: AdminOverviewPage },
        { path: "teachers", name: "admin-teachers", component: AdminTeachersPage },
        { path: "users", name: "admin-users", component: AdminUsersPage },
        { path: "analytic", name: "admin-analytic", component: AdminAnalyticsPage },
        { path: "courses", name: "admin-courses", component: AdminCoursesPage },
        { path: "moderation", name: "admin-moderation", component: AdminModerationPage },
        { path: "promotions", name: "admin-promotions", component: AdminPromotionsPage },
        { path: "reports", name: "admin-reports", component: AdminReportsPage },
        { path: "transactions", name: "admin-transactions", component: AdminTransactionsPage },
        { path: "my-requests", name: "admin-my-requests", component: StudentMyRequestsPage },
        { path: "settings", redirect: { name: "profile-setting" } },
      ],
    },

    // 404 NOT FOUND
    { path: "/:pathMatch(.*)*", name: "not-found", component: NotFoundPage },
  ],
});

export default router;
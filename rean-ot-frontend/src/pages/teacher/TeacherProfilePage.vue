<script setup lang="ts">
import { computed, onMounted, ref, watch } from "vue";
import { useRoute } from "vue-router";
import { BookOpen, GraduationCap, Star, Users } from "lucide-vue-next";
import { apiFetch } from "@/composables/api";
import Header from "../../components/Header.vue";
import Footer from "../../components/Footer.vue";
import CategoryNav from "../../components/CategoryNav.vue";
import CourseCard from "../../components/courses/CourseCard.vue";

type TeacherCourse = {
    id: string;
    title: string;
    teacher: string;
    price: number;
    rating: number;
    thumbnailGradient: string;
    duration: string;
    studentCount: number;
    category: string;
    courseType: string;
    hasThumbnailImage: boolean;
};

type TeacherProfile = {
    id: string;
    name: string;
    bio: string;
    subjects: string[];
    avatarUrl?: string;
    avatarColor: string;
    /** Average of the teacher's reviewed courses; 0 = no reviews yet. */
    rating: number;
    ratedCourseCount: number;
    courseCount: number;
    studentCount: number;
    courses: TeacherCourse[];
};

const route = useRoute();
const teacher = ref<TeacherProfile | null>(null);
const loading = ref(true);
const errorMsg = ref("");

const teacherId = computed(() => route.params.teacherId as string);

async function loadProfile() {
    loading.value = true;
    errorMsg.value = "";
    try {
        const res = await apiFetch(`/api/teachers/${teacherId.value}`);
        if (!res.ok) {
            throw new Error(res.status === 404 ? "This teacher profile is not available." : "Failed to load teacher profile");
        }
        teacher.value = await res.json();
    } catch (err: any) {
        console.error(err);
        errorMsg.value = err.message || "Could not retrieve teacher details.";
    } finally {
        loading.value = false;
    }
}

onMounted(loadProfile);
watch(teacherId, loadProfile);

const initials = computed(() =>
    (teacher.value?.name || "Instructor")
        .split(" ")
        .map((n) => n[0])
        .join("")
        .substring(0, 2)
        .toUpperCase(),
);
</script>

<template>
    <Header />
    <CategoryNav />
    <div class="min-h-screen bg-gray-50 py-8">
        <div class="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">

            <div v-if="loading" class="py-20 text-center text-gray-500 animate-pulse">
                Loading teacher profile…
            </div>

            <div v-else-if="errorMsg" class="rounded-xl border border-red-200 bg-red-50 p-6 text-center text-red-900">
                <p class="font-bold">{{ errorMsg }}</p>
                <router-link to="/teachers" class="mt-4 inline-block text-sm font-semibold text-blue-600 underline">
                    Back to all teachers
                </router-link>
            </div>

            <template v-else-if="teacher">
                <div class="mb-6 text-sm text-gray-500">
                    <router-link to="/teachers" class="transition-colors hover:text-blue-600">Teachers</router-link>
                    <span class="mx-2">›</span>
                    <span class="font-medium text-gray-900">{{ teacher.name }}</span>
                </div>

                <div class="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm sm:p-8">
                    <div class="flex flex-col gap-6 sm:flex-row sm:items-start">
                        <div
                            class="flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden rounded-full text-3xl font-bold text-white shadow-inner"
                            :class="!teacher.avatarUrl ? (teacher.avatarColor || 'bg-blue-600') : ''"
                        >
                            <img v-if="teacher.avatarUrl" :src="teacher.avatarUrl" class="h-full w-full object-cover" />
                            <span v-else>{{ initials }}</span>
                        </div>

                        <div class="flex-grow">
                            <h2 class="text-2xl font-bold text-gray-900">{{ teacher.name }}</h2>
                            <span class="mt-1 inline-flex items-center rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-medium text-blue-700">
                                Verified Teacher
                            </span>

                            <div class="mt-4 grid grid-cols-3 gap-4 border-t border-b border-gray-100 py-4 sm:max-w-lg">
                                <div>
                                    <div class="flex items-center text-sm">
                                        <Star class="mr-1 h-4 w-4" :class="teacher.rating > 0 ? 'fill-amber-400 text-amber-400' : 'text-gray-300'" />
                                        <span class="font-bold text-gray-900">{{ teacher.rating > 0 ? teacher.rating.toFixed(1) : "—" }}</span>
                                    </div>
                                    <p class="text-xs text-gray-400">
                                        {{ teacher.ratedCourseCount > 0
                                            ? `Avg. of ${teacher.ratedCourseCount} rated course${teacher.ratedCourseCount === 1 ? "" : "s"}`
                                            : "No ratings yet" }}
                                    </p>
                                </div>
                                <div>
                                    <div class="flex items-center text-sm">
                                        <GraduationCap class="mr-1 h-4 w-4 text-gray-400" />
                                        <span class="font-bold text-gray-900">{{ teacher.courseCount }}</span>
                                    </div>
                                    <p class="text-xs text-gray-400">Courses</p>
                                </div>
                                <div>
                                    <div class="flex items-center text-sm">
                                        <Users class="mr-1 h-4 w-4 text-gray-400" />
                                        <span class="font-bold text-gray-900">{{ teacher.studentCount.toLocaleString() }}</span>
                                    </div>
                                    <p class="text-xs text-gray-400">Students</p>
                                </div>
                            </div>
                        </div>
                    </div>

                    <div class="mt-8">
                        <h3 class="text-lg font-bold text-gray-900">About Me</h3>
                        <p class="mt-3 whitespace-pre-line text-sm leading-relaxed text-gray-600">
                            {{ teacher.bio || "This teacher hasn't written a bio yet." }}
                        </p>
                    </div>

                    <div v-if="teacher.subjects.length" class="mt-8 border-t border-gray-100 pt-6">
                        <h3 class="text-lg font-bold text-gray-900">Subjects I Teach</h3>
                        <div class="mt-3 flex flex-wrap gap-2">
                            <span v-for="(subj, i) in teacher.subjects" :key="i" class="inline-flex items-center rounded-full bg-blue-50 px-3 py-1 text-sm font-medium text-blue-700">
                                <BookOpen class="mr-1.5 h-4 w-4" />
                                {{ subj }}
                            </span>
                        </div>
                    </div>
                </div>

                <section class="mt-10">
                    <h3 class="mb-5 text-xl font-bold text-gray-900">
                        Courses by {{ teacher.name }}
                        <span class="ml-1 text-base font-medium text-gray-400">({{ teacher.courses.length }})</span>
                    </h3>
                    <div v-if="teacher.courses.length" class="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                        <CourseCard v-for="c in teacher.courses" :key="c.id" v-bind="c" />
                    </div>
                    <div v-else class="rounded-xl border border-gray-200 bg-white px-6 py-12 text-center text-gray-500">
                        No published courses yet.
                    </div>
                </section>
            </template>
        </div>
    </div>
    <Footer />
</template>

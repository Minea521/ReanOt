<script setup lang="ts">
import { ref, computed, onMounted, watch } from "vue";
import { useRoute, useRouter } from "vue-router";
import {
  Award,
  Clock,
  FileText,
  MonitorPlay,
  PlayCircle,
  ShieldCheck,
  Star,
  Users,
  Send,
  GraduationCap,
} from "lucide-vue-next";
import LessonItem from "../../components/courses/LessonItem.vue";
import { groupLessonsByModule } from "../../composables/curriculum";
import CoursePreviewPanel from "../../components/courses/CoursePreviewPanel.vue";
import { apiUrl } from "../../config";
import { apiFetch } from "../../composables/api";
import { useAuth } from "../../composables/useAuth";
import { useLangStore } from "../../stores/useLang";
import Header from "../../components/Header.vue";
import Footer from "../../components/Footer.vue";

const langStore = useLangStore();

const route = useRoute();
const router = useRouter();
const { user } = useAuth();
const addedToCart = ref(false);
const cartMessage = ref("");

const teacherProfilePath = ref("/teachers");
const courseApiMissing = ref(false);

const course = ref<any>(null);
const previewActive = ref(false);
const previewBusy = ref(false);
const previewError = ref(false);
const isEnrolled = ref(false);
const enrolling = ref(false);

// Review form state
const reviewRating = ref(5);
const reviewComment = ref("");
const submittingReview = ref(false);
const reviewErrorMsg = ref("");
const loadingMoreReviews = ref(false);

async function loadMoreReviews() {
  if (!course.value) return;
  loadingMoreReviews.value = true;
  try {
    const offset = course.value.reviews.length;
    const res = await apiFetch(`/api/courses/${course.value.id}/reviews?limit=5&offset=${offset}`);
    if (res.ok) {
      const data = await res.json();
      const newReviews = data.data.map((rev: any) => ({
        id: rev.id,
        user: rev.authorName,
        rating: rev.rating,
        date: new Date(rev.createdAt).toLocaleDateString(),
        comment: rev.comment,
      }));
      course.value.reviews.push(...newReviews);
    }
  } catch (err) {
    console.error("Failed to load more reviews", err);
  } finally {
    loadingMoreReviews.value = false;
  }
}

async function checkEnrollment() {
  if (!user.value || !course.value) return;
  const res = await apiFetch(`/api/enrollments/${course.value.id}/status`);
  if (res.ok) {
    const d = await res.json();
    isEnrolled.value = d.enrolled;
  }
}

async function enrollFree() {
  if (!user.value) {
    router.push({ path: '/login', query: { redirect: route.fullPath } });
    return;
  }
  enrolling.value = true;
  const res = await apiFetch(`/api/enrollments/${course.value.id}/enroll`, {
    method: 'POST',
  });
  enrolling.value = false;
  if (res.ok) {
    isEnrolled.value = true;
    router.push(`/lesson/${course.value.id}`);
  }
}

const previewStreamUrlComputed = computed(() => {
  if (!course.value?.hasPreviewVideo || !course.value?.id) {
    return null;
  }
  return apiUrl(
    `/api/courses/${encodeURIComponent(course.value.id)}/preview-video/stream`,
  );
});

async function submitReview() {
  if (!user.value || !course.value) return;
  if (!reviewComment.value.trim()) {
    reviewErrorMsg.value = "Please enter a comment.";
    return;
  }
  
  submittingReview.value = true;
  reviewErrorMsg.value = "";
  try {
    const res = await apiFetch(`/api/courses/${course.value.id}/reviews`, {
      method: "POST",
      body: JSON.stringify({
        rating: reviewRating.value,
        comment: reviewComment.value.trim(),
      }),
    });
    if (!res.ok) {
      const errData = await res.json();
      throw new Error(errData.message || "Failed to submit review");
    }
    
    // Refresh course to show new review
    await loadCourse();
    reviewComment.value = "";
    reviewRating.value = 5;
  } catch (err: any) {
    reviewErrorMsg.value = err.message;
  } finally {
    submittingReview.value = false;
  }
}

function resetPreviewState() {
  previewActive.value = false;
  previewBusy.value = false;
  previewError.value = false;
}

async function startCoursePreview() {
  if (!course.value?.hasPreviewVideo) return;
  previewError.value = false;
  previewBusy.value = false;
  previewActive.value = true;
}

function onPreviewVideoLoadError() {
  previewError.value = true;
  previewActive.value = true;
}

/** Free Module 0 lessons open in the lesson viewer; login is required but not enrollment. */
function startFreePreview() {
  if (!user.value) {
    router.push({ path: '/login', query: { redirect: route.fullPath } });
    return;
  }
  router.push(`/lesson/${course.value.id}`);
}

async function loadCourse() {
  addedToCart.value = false;
  cartMessage.value = "";
  resetPreviewState();
  courseApiMissing.value = false;
  const id = String(route.params.id || "");
  
  try {
    const r = await fetch(apiUrl(`/api/courses/${encodeURIComponent(id)}`));
    if (!r.ok) {
      courseApiMissing.value = true;
      return;
    }
    const d = await r.json();
    let avatarUrl = d.teacherAvatar || d.avatarUrl || d.avatar || null;

    if (!avatarUrl && d.teacherProfileId) {
      try {
        const teacherRes = await fetch(apiUrl(`/api/teachers/${d.teacherProfileId}`));
        if (teacherRes.ok) {
          const teacherData = await teacherRes.json();
          avatarUrl = teacherData.avatarUrl || teacherData.avatar || null;
        }
      } catch (e) {
        console.error("Failed to fetch teacher profile avatar", e);
      }
    }
    course.value = {
      id: d.id,
      title: d.title,
      description: d.description,
      price: d.price,
      rating: d.rating,
      studentCount: d.studentCount,
      thumbnailGradient: d.thumbnailGradient,
      teacherProfileId: d.teacherProfileId,
      hasPreviewVideo: d.hasPreviewVideo,
      hasThumbnailImage: d.hasThumbnailImage,
      teacher: {
        name: d.teacher,
        avatarUrl: avatarUrl,
        avatarInitials: d.teacher.split(' ').map((n: string) => n[0]).join('').toUpperCase().slice(0, 2),
        avatarColor: 'bg-blue-600',
      },
      reviewCount: d.reviewCount || 0,
      curriculum: (d.lessons || []).map((l: any) => ({
        id: l.id,
        moduleId: l.moduleId,
        title: l.title,
        duration: l.duration,
        description: l.description,
        hasVideo: l.hasVideo,
        hasPdf: l.hasPdf,
        hasQuiz: l.hasQuiz,
      })),
      modules: d.modules || [],
      reviews: (d.reviews || []).map((rev: any) => ({
        id: rev.id,
        user: rev.authorName,
        rating: rev.rating,
        date: new Date(rev.createdAt).toLocaleDateString(),
        comment: rev.comment,
      })),
    };
    teacherProfilePath.value = d.teacherProfileId ? `/teacher/profile/${d.teacherProfileId}` : "/teachers";
    await checkEnrollment();
  } catch (err) {
    console.error(err);
    courseApiMissing.value = true;
  }
}

onMounted(() => {
  loadCourse();
});
watch(
  () => route.params.id,
  () => loadCourse(),
);

const moduleGroups = computed(() =>
  course.value ? groupLessonsByModule<any>(course.value.modules, course.value.curriculum) : [],
);
const hasFreeModule = computed(() => moduleGroups.value.some((g) => g.isFree && g.lessons.length));
const fullStars = computed(() => Math.floor(course.value?.rating || 0));
</script>

<template>
  <Header />
  <div class="min-h-screen bg-white" v-if="course">
    <div
      v-if="courseApiMissing"
      class="border-b border-amber-200 bg-amber-50 px-4 py-3 text-center text-sm text-amber-900"
    >
      Course data did not load correctly.
    </div>
    <div class="bg-gray-900 py-12 text-white">
      <div class="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div class="flex flex-col gap-8 lg:flex-row">
          <div class="lg:w-2/3">
            <h1 class="mb-4 text-3xl font-bold leading-tight md:text-4xl">{{ course.title }}</h1>
            <p class="mb-6 text-lg leading-relaxed text-gray-300 line-clamp-3">{{ course.description }}</p>
            <div class="mb-6 flex flex-wrap items-center gap-4 text-sm">
              <div class="flex items-center text-amber-400">
                <span class="mr-1 text-lg font-bold">{{ course.rating.toFixed(1) }}</span>
                <div class="mr-1 flex">
                  <Star
                    v-for="i in 5"
                    :key="i"
                    class="h-4 w-4"
                    :class="i <= fullStars ? 'fill-amber-400 text-amber-400' : 'fill-gray-600 text-gray-600'"
                  />
                </div>
                <span class="text-blue-300">({{ course.reviewCount }} ratings)</span>
              </div>
              <div class="flex items-center text-gray-300">
                <Users class="mr-1.5 h-4 w-4" />
                {{ course.studentCount.toLocaleString() }} {{ langStore.t.common.students }}
              </div>
            </div>
            <div class="flex flex-wrap items-center gap-6 text-sm text-gray-300">
              <div class="flex items-center">
                <span class="mr-1">{{ langStore.t.common.by }}</span>
                <router-link :to="teacherProfilePath" class="font-medium text-blue-300 underline hover:text-white">
                  {{ course.teacher.name }}
                </router-link>
              </div>
            </div>
          </div>

          <div id="course-preview-hero" class="relative mt-6 lg:hidden">
            <CoursePreviewPanel
              :gradient="course.thumbnailGradient"
              :stream-src="previewStreamUrlComputed"
              :show-video="previewActive"
              :busy="previewBusy"
              :error="previewError"
              :preview-available="course.hasPreviewVideo"
              :has-thumbnail-image="course.hasThumbnailImage"
              :thumbnail-url-src="apiUrl(`/api/courses/${encodeURIComponent(course.id)}/thumbnail`)"
              @play="startCoursePreview"
              @load-error="onPreviewVideoLoadError"
            />
          </div>
        </div>
      </div>
    </div>

    <div class="relative mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <div class="flex flex-col gap-12 lg:flex-row">
        <div class="lg:w-2/3">
          <div class="mb-10">
            <h2 class="mb-6 text-2xl font-bold text-gray-900">{{ langStore.t.course.overview }}</h2>
            <p class="text-gray-700 leading-relaxed whitespace-pre-wrap">{{ course.description }}</p>
          </div>

          <div class="mb-10">
            <h2 class="mb-6 text-2xl font-bold text-gray-900">{{ langStore.t.course.curriculum }}</h2>
            <div class="mb-4 flex items-center justify-between text-sm text-gray-600">
              <span>{{ course.modules.length }} {{ langStore.t.course.modulesCount }} · {{ course.curriculum.length }} {{ langStore.t.course.lessonsCount }}</span>
            </div>
            <div class="space-y-6">
              <div v-for="group in moduleGroups" :key="group.id ?? 'orphans'">
                <div class="mb-3 flex items-baseline justify-between gap-4">
                  <h3 class="font-semibold text-gray-900">
                    {{ langStore.t.course.module }} {{ group.number }}: {{ group.title }}
                    <span v-if="group.isFree" class="ml-2 rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-medium text-emerald-700">{{ langStore.t.course.freeModule }}</span>
                  </h3>
                  <span class="flex-shrink-0 text-xs text-gray-500">{{ group.lessons.length }} {{ langStore.t.course.lessonsCount }}</span>
                </div>
                <LessonItem
                  v-for="{ lesson } in group.lessons"
                  :key="lesson.id"
                  :title="lesson.title"
                  :duration="lesson.duration"
                  :is-free="group.isFree && !isEnrolled"
                  :is-locked="!isEnrolled && !group.isFree"
                  :description="lesson.description"
                  :has-video="lesson.hasVideo"
                  :has-pdf="lesson.hasPdf"
                  :has-quiz="lesson.hasQuiz"
                  @preview-lesson="startFreePreview"
                />
              </div>
            </div>
          </div>

          <div class="mb-12">
            <h2 class="mb-6 text-2xl font-bold text-gray-900">{{ langStore.t.course.instructor }}</h2>
            <div class="flex items-start space-x-6">
              <!-- Avatar Image or Fallback Icon/Initials -->
              <div class="relative h-20 w-20 flex-shrink-0">
                <img
                  v-if="course.teacher.avatarUrl"
                  :src="course.teacher.avatarUrl"
                  :alt="course.teacher.name"
                  class="h-20 w-20 rounded-full object-cover shadow-sm"
                />
                <div
                  v-else
                  :class="`flex h-20 w-20 items-center justify-center rounded-full text-2xl font-bold text-white ${course.teacher.avatarColor}`"
                >
                  <GraduationCap class="h-10 w-10 text-white/90" v-if="!course.teacher.avatarInitials" />
                  <span v-else>{{ course.teacher.avatarInitials }}</span>
                </div>
              </div>

              <div>
                <router-link
                  :to="teacherProfilePath"
                  class="mb-1 block text-xl font-bold text-blue-600 hover:text-blue-800 hover:underline"
                >
                  {{ course.teacher.name }}
                </router-link>
              </div>
            </div>
          </div>

          <!-- Reviews Section -->
          <div>
            <h2 class="mb-8 flex items-center text-2xl font-bold text-gray-900">
              <Star class="mr-2 h-6 w-6 fill-amber-400 text-amber-400" />
              {{ course.rating.toFixed(1) }} • {{ course.reviewCount }} {{ langStore.t.course.reviews }}
            </h2>

            <div v-if="isEnrolled" class="mb-12 rounded-2xl border border-blue-100 bg-blue-50/30 p-6 md:p-8 shadow-sm">
              <h3 class="mb-4 text-lg font-bold text-gray-900">{{ langStore.t.course.writeReview }}</h3>
              <div class="mb-6">
                <div class="flex gap-2">
                  <button 
                    v-for="i in 5" 
                    :key="i"
                    @click="reviewRating = i"
                    class="transition-transform hover:scale-110 active:scale-95"
                  >
                    <Star 
                      class="h-8 w-8" 
                      :class="i <= reviewRating ? 'fill-amber-400 text-amber-400' : 'text-gray-300'"
                    />
                  </button>
                </div>
              </div>
              <div class="mb-4">
                <textarea 
                  v-model="reviewComment"
                  rows="4"
                  class="w-full rounded-xl border border-gray-200 p-4 text-sm focus:border-blue-500 focus:ring-2 focus:ring-blue-200 outline-none transition-all"
                  :placeholder="langStore.t.course.ReviewPlaceholder"
                ></textarea>
              </div>
              <p v-if="reviewErrorMsg" class="mb-4 text-sm font-medium text-red-600">{{ reviewErrorMsg }}</p>
              <button 
                @click="submitReview"
                :disabled="submittingReview"
                class="flex items-center rounded-lg bg-blue-600 px-6 py-2.5 font-bold text-white transition-all hover:bg-blue-700 disabled:opacity-50 shadow-md shadow-blue-600/20"
              >
                <Send v-if="!submittingReview" class="mr-2 h-4 w-4" />
                {{ submittingReview ? langStore.t.course.submittingReview : langStore.t.course.postReview }}
              </button>
            </div>

            <div class="grid grid-cols-1 gap-4">
              <div
                v-for="review in course.reviews"
                :key="review.id"
                class="rounded-xl border border-gray-200 bg-white p-5 shadow-sm"
              >
                <div class="mb-3 flex items-center justify-between">
                  <div class="flex items-center space-x-3">
                    <div
                      class="flex h-10 w-10 items-center justify-center rounded-full bg-blue-100 text-sm font-bold text-blue-600"
                    >
                      {{ review.user.charAt(0).toUpperCase() }}
                    </div>
                    <div>
                      <div class="text-sm font-bold text-gray-900">{{ review.user }}</div>
                      <div class="text-xs text-gray-500">{{ review.date }}</div>
                    </div>
                  </div>
                </div>
                <div class="mb-2 flex">
                  <Star
                    v-for="i in 5"
                    :key="i"
                    class="h-3.5 w-3.5"
                    :class="i <= review.rating ? 'fill-amber-400 text-amber-400' : 'fill-gray-200 text-gray-200'"
                  />
                </div>
                <p class="text-sm leading-relaxed text-gray-700">"{{ review.comment }}"</p>
              </div>
            </div>

            <div
              v-if="course.reviews.length < course.reviewCount"
              class="mt-8 text-center"
            >
              <button
                @click="loadMoreReviews"
                :disabled="loadingMoreReviews"
                class="rounded-xl border border-gray-300 bg-white px-6 py-2.5 text-sm font-semibold text-gray-700 hover:bg-gray-50 active:bg-gray-100 transition-colors disabled:opacity-50"
              >
                {{ loadingMoreReviews ? 'Loading...' : 'Load More Reviews' }}
              </button>
            </div>
          </div>
        </div>

        <div class="lg:w-1/3">
          <div class="z-10 overflow-hidden rounded-xl border border-gray-200 bg-white shadow-xl lg:-mt-72 lg:sticky lg:top-24">
            <div id="course-preview-sidebar" class="hidden lg:block">
              <CoursePreviewPanel
                :gradient="course.thumbnailGradient"
                :stream-src="previewStreamUrlComputed"
                :show-video="previewActive"
                :busy="previewBusy"
                :error="previewError"
                :preview-available="course.hasPreviewVideo"
                :has-thumbnail-image="course.hasThumbnailImage"
                :thumbnail-url-src="apiUrl(`/api/courses/${encodeURIComponent(course.id)}/thumbnail`)"
                @play="startCoursePreview"
                @load-error="onPreviewVideoLoadError"
              />
            </div>

            <div class="p-6 md:p-8">
              <p v-if="cartMessage" class="mb-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{{ cartMessage }}</p>
              <div class="mb-6 text-4xl font-bold text-gray-900">
                {{ course.price === 0 ? langStore.t.common.free : `$${course.price.toFixed(2)}` }}
              </div>
              <div class="mb-6 space-y-3">
                <button
                  v-if="!isEnrolled"
                  type="button"
                  class="w-full rounded-lg bg-blue-600 py-3.5 px-4 font-bold text-white shadow-lg shadow-blue-600/20 hover:bg-blue-700 transition-colors"
                  :disabled="enrolling"
                  @click="course.price === 0 ? enrollFree() : router.push(`/checkout/${course.id}`)"
                >
                  {{ enrolling ? langStore.t.common.loading : course.price === 0 ? langStore.t.course.enrollForFree : langStore.t.course.enrollNow }}
                </button>

                <button
                  v-else
                  type="button"
                  class="w-full rounded-lg bg-green-600 py-3.5 px-4 font-bold text-white shadow-lg shadow-green-600/20 hover:bg-green-700 transition-colors"
                  @click="router.push(`/lesson/${course.id}`)"
                >
                  ▶ {{ langStore.t.course.goToCourse }}
                </button>

                <button
                  v-if="!isEnrolled && hasFreeModule"
                  type="button"
                  class="w-full rounded-lg border-2 border-emerald-600 py-3 px-4 font-bold text-emerald-700 hover:bg-emerald-50 transition-colors"
                  @click="startFreePreview"
                >
                  ▶ {{ langStore.t.course.startFreePreview }}
                </button>
              </div>
              <div>
                <h4 class="mb-4 font-bold text-gray-900">{{ langStore.t.course.courseIncludes }}</h4>
                <ul class="space-y-3 text-sm text-gray-700">
                  <li class="flex items-center">
                    <MonitorPlay class="mr-3 h-5 w-5 text-gray-500" />
                    {{ course.curriculum.length }} {{ langStore.t.course.lessonsCount }}
                  </li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
  <Footer />
</template>

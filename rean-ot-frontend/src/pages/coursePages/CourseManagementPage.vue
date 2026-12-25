<script setup lang="ts">
import { computed, onMounted, ref, watch, reactive } from "vue";
import { useRoute } from "vue-router";
import {
  ArrowLeft as ArrowLeftIcon,
  Settings as SettingsIcon,
  Users as UsersIcon,
  DollarSign as DollarSignIcon,
  TrendingUp as TrendingUpIcon,
  Star as StarIcon,
  Eye as EyeIcon,
  Plus as PlusIcon,
  Video as VideoIcon,
  FileText as FileTextIcon,
  Trash2 as TrashIcon,
  GripVertical as GripIcon,
  LayoutDashboard as OverviewIcon,
  BookOpen as CurriculumIcon,
  Image as ImageIcon,
  HelpCircle as HelpCircleIcon,
  X as XIcon,
  Pencil as PencilIcon,
  Layers as LayersIcon,
  Unlock as UnlockIcon,
  Link as LinkIcon,
} from "lucide-vue-next";
import { apiFetch } from "../../composables/api";
import { groupLessonsByModule, type ModuleGroup, type ModuleRow } from "../../composables/curriculum";
import router from "@/router";
import AppToast from "@/components/AppToast.vue";
import { useToast } from "@/composables/useToast";

const { toastState, triggerToast, hideToast } = useToast();

const loading = ref(true);
const deleting = ref(false);
const route = useRoute();
const activeTab = ref<"overview" | "curriculum" | "students" | "analytics" | "settings">("overview");
const cid = computed(() => String(route.params.courseId || ""));

const displayTitle = ref("");

const reordering = ref(false);

function syncTabFromRoute() {
  const t = route.query.tab;
  const allowed = ["overview", "curriculum", "students", "analytics", "settings"];
  if (allowed.includes(t as string)) {
    activeTab.value = t as any;
  }
}


watch(() => route.query.tab, () => syncTabFromRoute());

const course = ref({
  id: "",
  title: "",
  status: "published",
  price: 0,
  students: 0,
  revenue: 0,
  rating: 0,
  reviews: 0,
  completionRate: 0,
  modules: [] as ModuleRow[],
  lessons: [] as any[],
});

const moduleGroups = computed(() => groupLessonsByModule(course.value.modules, course.value.lessons));

// Curriculum Management
const showModuleModal = ref(false);
const moduleForm = reactive({ id: null as string | null, title: "" });
const moduleSaving = ref(false);

const showAddLessonModal = ref(false);
const addLessonModuleId = ref<string | null>(null);
const newLesson = reactive({
  title: "",
  duration: "",
  description: "",
  videoFile: null as File | null,
  pdfFile: null as File | null,
  requiresPrevious: false,
});
const lessonUploading = ref(false);

// Quiz Management Modal State
const showQuizModal = ref(false);
const selectedLessonForQuiz = ref<any>(null);
const quizQuestions = ref<Array<{
  id: string;
  question: string;
  type: 'single' | 'multiple';
  options: Array<{ id: string; text: string; isCorrect: boolean }>;
  explanation?: string;
}>>([]);
const quizSaving = ref(false);

const thumbnailUploading = ref(false);
const thumbnailMessage = ref("");
const thumbnailError = ref("");
const flashNotice = ref("");

onMounted(async () => {
  syncTabFromRoute();
  const w = sessionStorage.getItem("reanot_create_upload_warn");
  if (w) {
    flashNotice.value = `Some items could not be uploaded: ${w}`;
    sessionStorage.removeItem("reanot_create_upload_warn");
  }
  await loadCourseData();
});

async function moveLesson(group: ModuleGroup<any>, pos: number, direction: 'up' | 'down') {
  const targetPos = direction === 'up' ? pos - 1 : pos + 1;
  if (targetPos < 0 || targetPos >= group.lessons.length) return;

  // Lessons of a module are contiguous in the flat list, so swapping flat entries swaps them in the module
  const a = group.lessons[pos]!.index;
  const b = group.lessons[targetPos]!.index;
  const list = course.value.lessons;
  [list[a], list[b]] = [list[b], list[a]];

  reordering.value = true;
  try {
    const lessonIds = moduleGroups.value.find((g) => g.id === group.id)!.lessons.map((x) => x.lesson.id);
    const res = await apiFetch(`/api/courses/${cid.value}/lessons/reorder`, {
      method: 'PATCH',
      body: JSON.stringify({ lessonIds, moduleId: group.id ?? undefined }),
    });

    if (res.ok) {
      triggerToast("Lessons reordered successfully!", "success");
    } else {
      throw new Error("Failed to reorder");
    }
  } catch (e) {
    console.error('Failed to reorder lessons:', e);
    triggerToast("Could not save lesson order", "error");
    await loadCourseData();
  } finally {
    reordering.value = false;
  }
}

/** Appends the lesson to the end of another module. */
async function moveLessonToModule(lessonId: string, targetModuleId: string) {
  const target = moduleGroups.value.find((g) => g.id === targetModuleId);
  if (!target) return;
  reordering.value = true;
  try {
    const lessonIds = [...target.lessons.map((x) => x.lesson.id), lessonId];
    const res = await apiFetch(`/api/courses/${cid.value}/lessons/reorder`, {
      method: 'PATCH',
      body: JSON.stringify({ lessonIds, moduleId: targetModuleId }),
    });
    if (!res.ok) throw new Error("Failed to move");
    triggerToast(`Lesson moved to Module ${target.number}`, "success");
  } catch (e) {
    console.error('Failed to move lesson:', e);
    triggerToast("Could not move lesson", "error");
  } finally {
    reordering.value = false;
    await loadCourseData();
  }
}

async function moveModule(idx: number, direction: 'up' | 'down') {
  const targetIdx = direction === 'up' ? idx - 1 : idx + 1;
  const mods = course.value.modules;
  if (targetIdx < 0 || targetIdx >= mods.length) return;
  [mods[idx], mods[targetIdx]] = [mods[targetIdx]!, mods[idx]!];

  reordering.value = true;
  try {
    const res = await apiFetch(`/api/courses/${cid.value}/modules/reorder`, {
      method: 'PATCH',
      body: JSON.stringify({ moduleIds: mods.map((m) => m.id) }),
    });
    if (!res.ok) throw new Error("Failed to reorder");
    triggerToast("Modules reordered successfully!", "success");
  } catch (e) {
    console.error('Failed to reorder modules:', e);
    triggerToast("Could not save module order", "error");
  } finally {
    reordering.value = false;
    // Lessons are ordered by module server-side, so refetch to keep the flat list in sync
    await loadCourseData();
  }
}

async function toggleFreeModule(group: ModuleGroup<any>) {
  const isFree = !group.isFree;
  if (isFree && !confirm(
    `Make "${group.title}" the free Module 0? Any logged-in user will be able to watch its lessons without enrolling.`
      + (course.value.modules.some((m) => m.isFree) ? ' The current free module will become a normal module.' : ''),
  )) return;
  try {
    const res = await apiFetch(`/api/courses/${cid.value}/modules/${group.id}/free`, {
      method: 'PATCH',
      body: JSON.stringify({ isFree }),
    });
    if (!res.ok) throw new Error("Failed to update");
    triggerToast(isFree ? "Module is now the free Module 0" : "Module is no longer free", "success");
  } catch (e) {
    console.error('Failed to toggle free module:', e);
    triggerToast("Could not update module", "error");
  } finally {
    await loadCourseData();
  }
}

function openModuleModal(group?: ModuleGroup<any>) {
  moduleForm.id = group?.id ?? null;
  moduleForm.title = group?.title ?? "";
  showModuleModal.value = true;
}

async function saveModule() {
  const title = moduleForm.title.trim();
  if (!title) return;
  moduleSaving.value = true;
  try {
    const res = moduleForm.id
      ? await apiFetch(`/api/courses/${cid.value}/modules/${moduleForm.id}`, {
          method: 'PATCH',
          body: JSON.stringify({ title }),
        })
      : await apiFetch(`/api/courses/${cid.value}/modules`, {
          method: 'POST',
          body: JSON.stringify({ title }),
        });
    if (res.ok) {
      showModuleModal.value = false;
      await loadCourseData();
    } else {
      triggerToast("Could not save module", "error");
    }
  } finally {
    moduleSaving.value = false;
  }
}

async function deleteModule(group: ModuleGroup<any>) {
  const n = group.lessons.length;
  const warning = n
    ? `Delete Module ${group.number} and its ${n} lesson${n === 1 ? '' : 's'}? Action is permanent.`
    : `Delete Module ${group.number}?`;
  if (!confirm(warning)) return;
  try {
    const res = await apiFetch(`/api/courses/${cid.value}/modules/${group.id}`, { method: 'DELETE' });
    if (res.ok) await loadCourseData();
    else triggerToast("Could not delete module", "error");
  } catch (e) { }
}

function openAddLesson(moduleId: string | null) {
  addLessonModuleId.value = moduleId;
  showAddLessonModal.value = true;
}

async function loadCourseData() {
  const id = cid.value;
  if (!id) return;
  loading.value = true;

  try {
    const res = await apiFetch(`/api/courses/${encodeURIComponent(id)}`);
    if (res.ok) {
      const j = await res.json();
      course.value.id = j.id;
      course.value.title = j.title;
      course.value.price = j.price;
      course.value.rating = j.rating;
      course.value.students = j.studentCount;
      course.value.reviews = j.reviewCount;
      course.value.status = j.status;
      course.value.modules = j.modules || [];
      course.value.lessons = j.lessons || [];
      priceInput.value = String(j.price ?? 0);
      displayTitle.value = j.title || '';
    }

    const statsRes = await apiFetch(`/api/courses/${encodeURIComponent(id)}/owner-stats`);
    if (statsRes.ok) {
      const s = await statsRes.json();
      course.value.revenue = Number(s.totalEarnings) || 0;
      nextPriceChangeAt.value = s.nextPriceChangeAt ? new Date(s.nextPriceChangeAt) : null;
    }

    const studentsRes = await apiFetch('/api/courses/my-students');
    if (studentsRes.ok) {
      const list = await studentsRes.json() as any[];
      const thisCourseStudents = list.filter((s) => s.courseId === id);
      recentStudents.value = thisCourseStudents.slice(0, 4).map((s) => ({
        name: s.name,
        enrolledDate: s.joined,
        progress: s.progress,
        avatar: s.name.charAt(0).toUpperCase(),
      }));
      if (thisCourseStudents.length > 0) {
        const completed = thisCourseStudents.filter((s) => s.progress === 100).length;
        course.value.completionRate = Math.round((completed / thisCourseStudents.length) * 100);
      }
    }
  } catch (e) {
    console.error('Failed to load course data', e);
  } finally {
    loading.value = false;
  }
}

// Price (teachers may change it once every 24 hours; enforced by the backend)
const priceInput = ref<string | number>("0"); // v-model on a number input yields a number
const priceSaving = ref(false);
const priceError = ref("");
const nextPriceChangeAt = ref<Date | null>(null);
const priceLocked = computed(() => !!nextPriceChangeAt.value && nextPriceChangeAt.value.getTime() > Date.now());

async function savePrice() {
  priceError.value = "";
  const raw = String(priceInput.value ?? "").trim();
  const price = Number(raw);
  if (raw === "" || Number.isNaN(price) || price < 0 || price > 10000 || Math.abs(Math.round(price * 100) - price * 100) > 1e-6) {
    priceError.value = "Enter a price in dollars, e.g. 5 or 4.99.";
    return;
  }
  if (price === course.value.price) return;
  if (!confirm(`Change the price to $${price.toFixed(2)}? You can only change it once every 24 hours.`)) return;
  priceSaving.value = true;
  try {
    const res = await apiFetch(`/api/courses/${encodeURIComponent(cid.value)}`, {
      method: 'PATCH',
      body: JSON.stringify({ price }),
    });
    if (!res.ok) {
      const j = await res.json().catch(() => ({}));
      priceError.value = (Array.isArray(j.message) ? j.message[0] : j.message) || "Could not update the price";
      return;
    }
    course.value.price = price;
    nextPriceChangeAt.value = new Date(Date.now() + 24 * 60 * 60 * 1000);
    triggerToast("Price updated", "success");
  } catch (e) {
    priceError.value = "Could not update the price";
  } finally {
    priceSaving.value = false;
  }
}

async function updateStatus(newStatus: string) {
  try {
    const res = await apiFetch(`/api/courses/${encodeURIComponent(cid.value)}`, {
      method: 'PATCH',
      body: JSON.stringify({ status: newStatus }),
    });
    if (res.ok) course.value.status = newStatus;
  } catch (e) { }
}

async function addLesson() {
  if (!newLesson.title) return;
  lessonUploading.value = true;
  try {
    const res = await apiFetch(`/api/courses/${cid.value}/lessons`, {
      method: 'POST',
      body: JSON.stringify({
        title: newLesson.title,
        duration: newLesson.duration || "—",
        description: newLesson.description,
        sortOrder: moduleGroups.value.find((g) => g.id === addLessonModuleId.value)?.lessons.length ?? 0,
        moduleId: addLessonModuleId.value ?? undefined,
        requiresPrevious: newLesson.requiresPrevious,
      })
    });

    if (res.ok) {
      const created = await res.json();
      
      if (newLesson.videoFile) {
        const fd = new FormData(); fd.append('file', newLesson.videoFile);
        await apiFetch(`/api/courses/${cid.value}/lessons/${created.id}/video/upload`, { method: 'POST', body: fd });
      }
      if (newLesson.pdfFile) {
        const fd = new FormData(); fd.append('file', newLesson.pdfFile);
        await apiFetch(`/api/courses/${cid.value}/lessons/${created.id}/pdf/upload`, { method: 'POST', body: fd });
      }

      await loadCourseData();
      showAddLessonModal.value = false;
      newLesson.title = ""; newLesson.duration = ""; newLesson.description = "";
      newLesson.videoFile = null; newLesson.pdfFile = null; newLesson.requiresPrevious = false;
    }
  } finally {
    lessonUploading.value = false;
  }
}

// QUIZ BUILDER FUNCTIONS
async function openQuizModal(lesson: any) {
  selectedLessonForQuiz.value = lesson;
  quizQuestions.value = [];
  try {
    const res = await apiFetch(`/api/courses/${cid.value}/lessons/${lesson.id}/quiz`);
    if (res.ok) {
      const data = await res.json();
      quizQuestions.value = data.questions || [];
    }
  } catch (e) { }
  if (!quizQuestions.value.length) {
    addQuizQuestion();
  }
  showQuizModal.value = true;
}

function addQuizQuestion() {
  quizQuestions.value.push({
    id: `q_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
    question: "",
    type: "single",
    explanation: "",
    options: [
      { id: `opt_1`, text: "", isCorrect: true },
      { id: `opt_2`, text: "", isCorrect: false },
    ],
  });
}

function removeQuizQuestion(qIdx: number) {
  quizQuestions.value.splice(qIdx, 1);
}

function addQuizOption(question: any) {
  question.options.push({
    id: `opt_${Date.now()}_${Math.random().toString(36).substring(2, 5)}`,
    text: "",
    isCorrect: false,
  });
}

function removeQuizOption(question: any, optIdx: number) {
  if (question.options.length <= 2) return;
  question.options.splice(optIdx, 1);
}

function toggleOptionCorrect(question: any, optIdx: number) {
  if (question.type === 'single') {
    question.options.forEach((o: any, idx: number) => {
      o.isCorrect = idx === optIdx;
    });
  } else {
    question.options[optIdx].isCorrect = !question.options[optIdx].isCorrect;
  }
}

async function saveQuiz() {
  if (!selectedLessonForQuiz.value) return;
  quizSaving.value = true;
  try {
    const res = await apiFetch(`/api/courses/${cid.value}/lessons/${selectedLessonForQuiz.value.id}/quiz`, {
      method: 'POST',
      body: JSON.stringify({ questions: quizQuestions.value }),
    });
    if (res.ok) {
      await loadCourseData();
      showQuizModal.value = false;
    }
  } finally {
    quizSaving.value = false;
  }
}

async function toggleRequiresPrevious(lesson: any) {
  const requiresPrevious = !lesson.requiresPrevious;
  try {
    const res = await apiFetch(`/api/courses/${cid.value}/lessons/${lesson.id}/requires-previous`, {
      method: 'PATCH',
      body: JSON.stringify({ requiresPrevious }),
    });
    if (!res.ok) throw new Error("Failed to update");
    lesson.requiresPrevious = requiresPrevious;
  } catch (e) {
    console.error('Failed to toggle requires-previous:', e);
    triggerToast("Could not update lesson", "error");
  }
}

async function deleteLesson(lessonId: string) {
  if (!confirm("Remove this lesson from course? Action is permanent.")) return;
  try {
    const res = await apiFetch(`/api/courses/${cid.value}/lessons/${lessonId}`, { method: 'DELETE' });
    if (res.ok) await loadCourseData();
  } catch (e) { }
}

async function deleteCourse() {
  if (!confirm('EXTREME CAUTION: This will purge the entire course, all lessons, and enrollment records. Continue?')) return;
  deleting.value = true;
  try {
    const res = await apiFetch(`/api/courses/${encodeURIComponent(cid.value)}`, { method: 'DELETE' });
    if (res.ok) await router.push('/teacher');
    else alert('Could not delete. Make sure you own this course.');
  } finally {
    deleting.value = false;
  }
}

async function onThumbnailFileChange(ev: Event) {
  const input = ev.target as HTMLInputElement;
  const file = input.files?.[0];
  if (!file) return;
  thumbnailUploading.value = true;
  thumbnailMessage.value = "";
  thumbnailError.value = "";
  try {
    const form = new FormData();
    form.append("file", file);
    const up = await apiFetch(`/api/courses/${encodeURIComponent(cid.value)}/thumbnail/upload`, { method: "POST", body: form });
    if (up.ok) thumbnailMessage.value = "Cover image updated successfully.";
    else thumbnailError.value = "Cover image upload failed. Max size is 2MB.";
  } finally {
    thumbnailUploading.value = false;
    input.value = "";
  }
}

const recentStudents = ref<any[]>([]);
const tabs = [
  { id: 'overview', label: 'Overview', icon: OverviewIcon },
  { id: 'curriculum', label: 'Curriculum', icon: CurriculumIcon },
  { id: 'students', label: 'Students', icon: UsersIcon },
  { id: 'analytics', label: 'Analytics', icon: TrendingUpIcon },
  { id: 'settings', label: 'Settings', icon: SettingsIcon }
] as const;
</script>

<template>
  <div class="bg-gray-50 min-h-screen py-8">
    <AppToast 
      :show="toastState.show" 
      :message="toastState.message" 
      :type="toastState.type" 
      @close="hideToast" 
    />
    <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
      <!-- Nav Header -->
      <div class="mb-10">
        <router-link to="/teacher/courses" class="inline-flex items-center text-blue-600 hover:text-blue-700 font-bold text-xs uppercase tracking-widest mb-6">
          <ArrowLeftIcon class="w-4 h-4 mr-2" /> Back to Listings
        </router-link>
        
        <div class="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div class="max-w-3xl">
            <div class="flex items-center gap-3 mb-3">
              <span :class="['px-2.5 py-0.5 rounded-md text-[10px] font-black uppercase tracking-tighter border', 
                            course.status === 'published' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-amber-50 text-amber-700 border-amber-200']">
                {{ course.status }}
              </span>
              <span class="w-1.5 h-1.5 rounded-full bg-gray-300"></span>
              <p class="text-xs font-bold text-gray-500 uppercase tracking-widest">Workspace ID: {{ cid.slice(0,8) }}</p>
            </div>
            <h1 class="text-4xl font-black text-gray-900 leading-tight">{{ displayTitle }}</h1>
          </div>
          <div class="flex items-center gap-3">
            <router-link :to="`/course/${cid}`" class="px-6 py-3 bg-white border-2 border-gray-200 text-gray-700 font-bold rounded-xl hover:border-blue-600 hover:text-blue-600 transition-all flex items-center shadow-sm">
              <EyeIcon class="w-4 h-4 mr-2" /> Preview Public
            </router-link>
            <button v-if="course.status === 'draft'" @click="updateStatus('published')" class="px-8 py-3 bg-blue-600 text-white font-black rounded-xl hover:bg-blue-700 shadow-lg shadow-blue-200 transition-all">
              Go Live
            </button>
            <button v-else @click="updateStatus('draft')" class="px-8 py-3 bg-gray-900 text-white font-black rounded-xl hover:bg-black transition-all">
              Revert to Draft
            </button>
          </div>
        </div>
      </div>

      <!-- Content Area -->
      <div class="grid lg:grid-cols-4 gap-8">
        <!-- Sidebar Tabs -->
        <div class="lg:col-span-1 space-y-2">
          <button v-for="tab in tabs" :key="tab.id" @click="activeTab = tab.id"
            :class="['w-full flex items-center px-5 py-4 rounded-2xl text-left transition-all font-bold group', 
                     activeTab === tab.id ? 'bg-blue-600 text-white shadow-xl shadow-blue-100' : 'text-gray-500 hover:bg-white hover:text-gray-900']">
            <component :is="tab.icon" class="w-5 h-5 mr-3 transition-transform group-hover:scale-110" />
            {{ tab.label }}
          </button>
        </div>

        <!-- Main Workspace -->
        <div class="lg:col-span-3 space-y-6">
          
          <!-- OVERVIEW -->
          <div v-if="activeTab === 'overview'" class="space-y-6">
            <div class="grid sm:grid-cols-3 gap-6">
              <div class="bg-white p-6 rounded-3xl border border-gray-200 shadow-sm">
                <div class="p-3 bg-green-50 text-green-600 rounded-xl w-fit mb-4"><DollarSignIcon class="w-6 h-6" /></div>
                <p class="text-xs font-bold text-gray-400 uppercase tracking-widest mb-1">Gross Revenue</p>
                <p class="text-3xl font-black text-gray-900">${{ course.revenue.toFixed(2) }}</p>
              </div>
              <div class="bg-white p-6 rounded-3xl border border-gray-200 shadow-sm">
                <div class="p-3 bg-blue-50 text-blue-600 rounded-xl w-fit mb-4"><UsersIcon class="w-6 h-6" /></div>
                <p class="text-xs font-bold text-gray-400 uppercase tracking-widest mb-1">Total Students</p>
                <p class="text-3xl font-black text-gray-900">{{ course.students }}</p>
              </div>
              <div class="bg-white p-6 rounded-3xl border border-gray-200 shadow-sm">
                <div class="p-3 bg-amber-50 text-amber-500 rounded-xl w-fit mb-4"><StarIcon class="w-6 h-6 fill-amber-500" /></div>
                <p class="text-xs font-bold text-gray-400 uppercase tracking-widest mb-1">Avg Rating</p>
                <p class="text-3xl font-black text-gray-900">{{ course.rating }}</p>
              </div>
            </div>

            <div class="bg-white p-8 rounded-3xl border border-gray-200 shadow-sm">
              <h3 class="text-xl font-bold text-gray-900 mb-6 flex items-center">
                <OverviewIcon class="w-5 h-5 mr-3 text-blue-600" /> Recent Enrollment Stream
              </h3>
              <div class="space-y-4">
                <div v-for="(student, idx) in recentStudents" :key="idx" class="flex items-center justify-between p-4 bg-gray-50 rounded-2xl border border-transparent hover:border-gray-200 transition-all">
                  <div class="flex items-center">
                    <div class="w-10 h-10 rounded-full bg-blue-600 flex items-center justify-center text-white font-black text-sm mr-4 shadow-md">{{ student.avatar }}</div>
                    <div>
                      <p class="font-bold text-gray-900 text-sm">{{ student.name }}</p>
                      <p class="text-[10px] font-bold text-gray-400 uppercase tracking-tighter">Joined {{ student.enrolledDate }}</p>
                    </div>
                  </div>
                  <div class="text-right">
                    <p class="text-xs font-black text-blue-600">{{ student.progress }}% Progress</p>
                    <div class="w-24 h-1.5 bg-gray-200 rounded-full mt-1 overflow-hidden"><div class="bg-blue-600 h-full" :style="{width: student.progress + '%'}"></div></div>
                  </div>
                </div>
                <div v-if="recentStudents.length === 0" class="text-center py-10">
                  <p class="text-sm text-gray-400 font-medium italic">No active students found in this course trajectory.</p>
                </div>
              </div>
            </div>
          </div>

          <!-- CURRICULUM -->
          <div v-else-if="activeTab === 'curriculum'" class="space-y-6">
            <div class="flex items-center justify-between mb-4">
              <div>
                <h3 class="text-2xl font-black text-gray-900">Learning Path</h3>
                <p class="text-sm text-gray-500 font-medium">Organize lessons into modules. Each lesson can carry a video, a PDF and a quiz. Optionally make one module a free Module 0 preview.</p>
              </div>
              <button @click="openModuleModal()" class="px-6 py-3 bg-emerald-600 text-white font-black rounded-xl hover:bg-emerald-700 shadow-lg shadow-emerald-100 flex items-center transition-all">
                <PlusIcon class="w-4 h-4 mr-2" /> Add Module
              </button>
            </div>

            <div v-if="moduleGroups.length === 0" class="bg-white p-12 rounded-3xl border border-dashed border-gray-300 text-center">
              <LayersIcon class="w-10 h-10 text-gray-300 mx-auto mb-4" />
              <p class="text-sm text-gray-500 font-medium mb-6">No modules yet. Create the first module, then add lessons to it.</p>
              <button @click="openModuleModal()" class="px-6 py-3 bg-blue-600 text-white font-black rounded-xl hover:bg-blue-700 inline-flex items-center transition-all">
                <PlusIcon class="w-4 h-4 mr-2" /> Create Module 1
              </button>
            </div>

            <div v-for="(group, gIdx) in moduleGroups" :key="group.id ?? 'orphans'" class="bg-gray-100/70 rounded-3xl border border-gray-200 p-4 space-y-3">
              <!-- Module Header -->
              <div class="flex items-center gap-4 px-2 py-1">
                <div v-if="group.id && !group.isFree" class="flex flex-col gap-1 flex-shrink-0">
                  <button
                    @click="moveModule(gIdx, 'up')"
                    :disabled="gIdx === 0 || moduleGroups[gIdx - 1]?.isFree || reordering"
                    class="p-1 text-gray-400 hover:text-blue-600 disabled:opacity-20 disabled:hover:text-gray-400 transition-colors"
                    title="Move Module Up"
                  >
                    ▲
                  </button>
                  <button
                    @click="moveModule(gIdx, 'down')"
                    :disabled="gIdx === course.modules.length - 1 || reordering"
                    class="p-1 text-gray-400 hover:text-blue-600 disabled:opacity-20 disabled:hover:text-gray-400 transition-colors"
                    title="Move Module Down"
                  >
                    ▼
                  </button>
                </div>
                <div class="flex-grow min-w-0">
                  <p class="text-[10px] font-black text-blue-600 uppercase tracking-widest flex items-center gap-2">
                    Module {{ group.number }}
                    <span v-if="group.isFree" class="px-1.5 py-0.5 bg-emerald-100 text-emerald-700 rounded text-[8px] font-black">Free · No enrollment needed</span>
                  </p>
                  <h4 class="text-lg font-black text-gray-900 truncate">{{ group.title }}</h4>
                  <p class="text-[10px] font-bold text-gray-400 uppercase tracking-tighter">{{ group.lessons.length }} lesson{{ group.lessons.length === 1 ? '' : 's' }}</p>
                </div>
                <div v-if="group.id" class="flex-shrink-0 flex items-center gap-2">
                  <button @click="openAddLesson(group.id)" class="px-3 py-1.5 bg-white border border-gray-200 text-gray-700 font-bold rounded-xl hover:border-blue-400 hover:text-blue-600 text-xs flex items-center gap-1.5 transition-all">
                    <PlusIcon class="w-3.5 h-3.5" /> Add Lesson
                  </button>
                  <button
                    @click="toggleFreeModule(group)"
                    :class="['px-3 py-1.5 border font-bold rounded-xl text-xs flex items-center gap-1.5 transition-all',
                             group.isFree ? 'bg-emerald-50 border-emerald-300 text-emerald-700 hover:bg-emerald-100' : 'bg-white border-gray-200 text-gray-500 hover:border-emerald-400 hover:text-emerald-600']"
                    :title="group.isFree ? 'Make this a normal (enrolled-only) module' : 'Let logged-in users watch this module without enrolling'"
                  >
                    <UnlockIcon class="w-3.5 h-3.5" /> {{ group.isFree ? 'Free Module 0' : 'Make Free' }}
                  </button>
                  <button @click="openModuleModal(group)" class="p-2 text-gray-400 hover:text-blue-600 transition-colors" title="Rename Module">
                    <PencilIcon class="w-4 h-4" />
                  </button>
                  <button @click="deleteModule(group)" class="p-2 text-gray-400 hover:text-red-600 transition-colors" title="Delete Module">
                    <TrashIcon class="w-4 h-4" />
                  </button>
                </div>
              </div>

              <!-- Lessons -->
              <div
                v-for="(item, pos) in group.lessons"
                :key="item.lesson.id"
                class="bg-white p-5 rounded-2xl border border-gray-200 shadow-sm flex items-center gap-5 group hover:border-blue-300 transition-all"
              >
                <!-- Up/Down Reorder Controls (within the module) -->
                <div class="flex flex-col gap-1 flex-shrink-0">
                  <button
                    @click="moveLesson(group, pos, 'up')"
                    :disabled="pos === 0 || reordering"
                    class="p-1 text-gray-400 hover:text-blue-600 disabled:opacity-20 disabled:hover:text-gray-400 transition-colors"
                    title="Move Up"
                  >
                    ▲
                  </button>
                  <button
                    @click="moveLesson(group, pos, 'down')"
                    :disabled="pos === group.lessons.length - 1 || reordering"
                    class="p-1 text-gray-400 hover:text-blue-600 disabled:opacity-20 disabled:hover:text-gray-400 transition-colors"
                    title="Move Down"
                  >
                    ▼
                  </button>
                </div>

                <!-- Lesson Info -->
                <div class="flex-grow min-w-0">
                  <div class="flex items-center gap-1.5 mb-1">
                    <span v-if="item.lesson.hasVideo" class="px-1.5 py-0.5 bg-blue-50 text-blue-600 rounded text-[8px] font-black uppercase flex items-center gap-1"><VideoIcon class="w-2.5 h-2.5" /> Video</span>
                    <span v-if="item.lesson.hasPdf" class="px-1.5 py-0.5 bg-gray-100 text-gray-600 rounded text-[8px] font-black uppercase flex items-center gap-1"><FileTextIcon class="w-2.5 h-2.5" /> PDF</span>
                    <span v-if="item.lesson.hasQuiz" class="px-1.5 py-0.5 bg-amber-50 text-amber-700 rounded text-[8px] font-black uppercase flex items-center gap-1"><HelpCircleIcon class="w-2.5 h-2.5" /> Quiz</span>
                  </div>
                  <h4 class="font-bold text-gray-900 truncate group-hover:text-blue-600 transition-colors">{{ item.lesson.title }}</h4>
                </div>

                <!-- Requires previous lesson (the first lesson of the course has nothing before it) -->
                <button
                  v-if="item.index > 0"
                  @click="toggleRequiresPrevious(item.lesson)"
                  :class="['flex-shrink-0 px-3 py-1.5 border font-bold rounded-xl text-xs flex items-center gap-1.5 transition-all',
                           item.lesson.requiresPrevious ? 'bg-violet-50 border-violet-300 text-violet-700 hover:bg-violet-100' : 'bg-white border-gray-200 text-gray-400 hover:border-violet-400 hover:text-violet-600']"
                  :title="item.lesson.requiresPrevious ? 'Learners must complete the previous lesson first. Click to turn off.' : 'Require learners to complete the previous lesson first'"
                >
                  <LinkIcon class="w-3.5 h-3.5" /> {{ item.lesson.requiresPrevious ? 'Requires Previous' : 'Open' }}
                </button>

                <!-- Actions -->
                <div class="flex-shrink-0 flex items-center gap-2">
                  <select
                    v-if="course.modules.length > 1"
                    :disabled="reordering"
                    class="px-2 py-1.5 bg-white border border-gray-200 rounded-xl text-xs font-bold text-gray-600 focus:outline-none focus:border-blue-600"
                    title="Move to another module"
                    @change="(e: any) => { const v = e.target.value; e.target.value = ''; if (v) moveLessonToModule(item.lesson.id, v); }"
                  >
                    <option value="">Move to…</option>
                    <template v-for="target in moduleGroups" :key="target.id ?? 'orphans'">
                      <option v-if="target.id && target.id !== group.id" :value="target.id">Module {{ target.number }}: {{ target.title }}</option>
                    </template>
                  </select>
                  <button
                    @click="openQuizModal(item.lesson)"
                    class="px-3 py-1.5 bg-amber-50 border border-amber-200 text-amber-700 font-bold rounded-xl hover:bg-amber-100 text-xs flex items-center gap-1.5 transition-all"
                  >
                    <HelpCircleIcon class="w-3.5 h-3.5" /> Quiz Builder
                  </button>
                  <button @click="deleteLesson(item.lesson.id)" class="p-2 text-gray-400 hover:text-red-600 transition-colors">
                    <TrashIcon class="w-4.5 h-4.5" />
                  </button>
                </div>
              </div>

              <div v-if="group.lessons.length === 0" class="p-6 text-center text-xs font-bold text-gray-400 uppercase tracking-widest bg-white/60 rounded-2xl border border-dashed border-gray-200">
                No lessons in this module yet
              </div>
            </div>
          </div>

          <!-- SETTINGS -->
          <div v-else-if="activeTab === 'settings'" class="space-y-8">
            <div class="bg-white p-8 rounded-3xl border border-gray-200 shadow-sm">
              <h3 class="text-xl font-bold text-gray-900 mb-6 flex items-center">
                <DollarSignIcon class="w-5 h-5 mr-3 text-blue-600" /> Course Price
              </h3>
              <p class="text-sm text-gray-500 font-medium mb-6">Price in US dollars. Set 0 to make the course free. The price can be changed once every 24 hours; students who already paid are not affected.</p>
              <div class="flex flex-wrap items-center gap-4">
                <div class="relative">
                  <span class="absolute left-4 top-1/2 -translate-y-1/2 font-bold text-gray-400">$</span>
                  <input v-model="priceInput" type="number" min="0" max="10000" step="0.01" :disabled="priceLocked || priceSaving"
                    class="w-40 pl-8 pr-4 py-4 bg-gray-50 border-2 border-transparent rounded-2xl focus:outline-none focus:bg-white focus:border-blue-600 transition-all font-bold text-gray-900 disabled:opacity-60" />
                </div>
                <button @click="savePrice" :disabled="priceLocked || priceSaving"
                  class="px-8 py-4 bg-gray-900 text-white font-black uppercase tracking-widest text-xs rounded-xl hover:bg-black transition-all shadow-xl shadow-gray-200 disabled:opacity-50">
                  {{ priceSaving ? 'Saving...' : 'Save Price' }}
                </button>
              </div>
              <p v-if="priceLocked" class="mt-4 text-xs font-bold text-amber-600">You can change the price again after {{ nextPriceChangeAt!.toLocaleString() }}.</p>
              <p v-if="priceError" class="mt-4 text-xs font-bold text-red-600">{{ priceError }}</p>
            </div>

            <div class="bg-white p-8 rounded-3xl border border-gray-200 shadow-sm">
              <h3 class="text-xl font-bold text-gray-900 mb-6 flex items-center">
                <ImageIcon class="w-5 h-5 mr-3 text-blue-600" /> Course Cover Image
              </h3>
              <p class="text-sm text-gray-500 font-medium mb-6">Upload a thumbnail image (PNG, JPG, or WebP up to 2MB) to customize your course banner.</p>
              <div class="flex items-center gap-6">
                <input id="thumbnail-up" type="file" accept="image/*" class="hidden" @change="onThumbnailFileChange" />
                <label for="thumbnail-up" :class="['px-8 py-4 bg-gray-900 text-white font-black uppercase tracking-widest text-xs rounded-xl cursor-pointer hover:bg-black transition-all shadow-xl shadow-gray-200', {'opacity-50 pointer-events-none': thumbnailUploading}]">
                  {{ thumbnailUploading ? 'Syncing...' : 'Upload Cover Image' }}
                </label>
                <div v-if="thumbnailMessage" class="text-xs font-bold text-emerald-600 animate-pulse">{{ thumbnailMessage }}</div>
                <div v-if="thumbnailError" class="text-xs font-bold text-red-600">{{ thumbnailError }}</div>
              </div>
            </div>

            <div class="bg-red-50 p-8 rounded-3xl border border-red-100 shadow-sm">
              <h3 class="text-xl font-bold text-red-700 mb-2">Destruction Protocol</h3>
              <p class="text-sm text-red-600/70 font-medium mb-8 leading-relaxed">Warning: This process is absolute. All database nodes will be purged of this course data, including student progress records and media clusters.</p>
              <button @click="deleteCourse" :disabled="deleting" class="px-10 py-4 bg-red-600 text-white font-black uppercase tracking-widest text-xs rounded-xl hover:bg-red-700 transition-all shadow-xl shadow-red-200">
                {{ deleting ? 'Purging Nodes...' : 'Purge Course From System' }}
              </button>
            </div>
          </div>

          <!-- ANALYTICS / STUDENTS Placeholder -->
          <div v-else class="bg-white p-20 rounded-3xl border border-gray-200 shadow-sm text-center">
            <div class="w-16 h-16 bg-gray-50 rounded-full flex items-center justify-center mx-auto mb-6"><TrendingUpIcon class="w-8 h-8 text-gray-300" /></div>
            <h3 class="text-xl font-black text-gray-900 uppercase tracking-widest">Workspace Optimization</h3>
            <p class="text-gray-500 mt-2">The {{ activeTab }} dashboard is currently being calibrated for your data stream.</p>
          </div>
        </div>
      </div>
    </div>

    <!-- MODULE MODAL (create / rename) -->
    <div v-if="showModuleModal" class="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-gray-900/80 backdrop-blur-sm">
      <div class="bg-white w-full max-w-md rounded-3xl shadow-2xl overflow-hidden animate-in fade-in zoom-in duration-200">
        <div class="p-8 border-b border-gray-100 bg-gray-50">
          <h3 class="text-2xl font-black text-gray-900">{{ moduleForm.id ? 'Rename Module' : `New Module ${course.modules.filter((m) => !m.isFree).length + 1}` }}</h3>
          <p class="text-sm text-gray-500 font-medium">Modules are numbered automatically by their order.</p>
        </div>
        <div class="p-8">
          <label class="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-2">Module Title</label>
          <input v-model="moduleForm.title" type="text" maxlength="200" placeholder="e.g. Getting Started" @keyup.enter="saveModule" class="w-full px-5 py-4 bg-gray-50 border-2 border-transparent rounded-2xl focus:outline-none focus:bg-white focus:border-blue-600 transition-all font-bold text-gray-900" />
        </div>
        <div class="p-8 bg-gray-50 border-t border-gray-100 flex gap-4">
          <button @click="showModuleModal = false" class="flex-1 px-8 py-4 bg-white border-2 border-gray-200 text-gray-500 font-black uppercase tracking-widest text-[10px] rounded-2xl hover:bg-gray-100 transition-all">Cancel</button>
          <button @click="saveModule" :disabled="moduleSaving || !moduleForm.title.trim()" class="flex-[2] px-8 py-4 bg-blue-600 text-white font-black uppercase tracking-widest text-[10px] rounded-2xl hover:bg-blue-700 shadow-xl shadow-blue-100 transition-all disabled:opacity-50">
            {{ moduleSaving ? 'Saving...' : (moduleForm.id ? 'Save Title' : 'Create Module') }}
          </button>
        </div>
      </div>
    </div>

    <!-- ADD LESSON MODAL -->
    <div v-if="showAddLessonModal" class="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-gray-900/80 backdrop-blur-sm">
      <div class="bg-white w-full max-w-xl rounded-3xl shadow-2xl overflow-hidden animate-in fade-in zoom-in duration-200">
        <div class="p-8 border-b border-gray-100 bg-gray-50">
          <h3 class="text-2xl font-black text-gray-900">New Lesson</h3>
          <p class="text-sm text-gray-500 font-medium">
            Adding to
            <template v-for="g in moduleGroups" :key="g.id ?? 'orphans'"><span v-if="g.id === addLessonModuleId" class="font-bold text-gray-700">Module {{ g.number }}: {{ g.title }}</span></template>
          </p>
        </div>
        <div class="p-8 space-y-6">
          <div>
            <label class="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-2">Unit Title</label>
            <input v-model="newLesson.title" type="text" placeholder="e.g. Mastering The Template Logic" class="w-full px-5 py-4 bg-gray-50 border-2 border-transparent rounded-2xl focus:outline-none focus:bg-white focus:border-blue-600 transition-all font-bold text-gray-900" />
          </div>
          <div class="grid grid-cols-2 gap-4">
            <div>
              <label class="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-2">Duration Hint</label>
              <input v-model="newLesson.duration" type="text" placeholder="12:45" class="w-full px-5 py-4 bg-gray-50 border-2 border-transparent rounded-2xl focus:outline-none focus:bg-white focus:border-blue-600 transition-all font-bold text-gray-900" />
            </div>
            <div>
              <label class="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-2">Unit Description</label>
              <textarea v-model="newLesson.description" placeholder="A short brief..." class="w-full px-5 py-4 bg-gray-50 border-2 border-transparent rounded-2xl focus:outline-none focus:bg-white focus:border-blue-600 transition-all font-bold text-gray-900"></textarea>
            </div>
          </div>
          <label class="flex items-start gap-3 p-4 bg-gray-50 rounded-2xl cursor-pointer">
            <input v-model="newLesson.requiresPrevious" type="checkbox" class="mt-0.5 h-4 w-4 rounded text-blue-600" />
            <span>
              <span class="block text-sm font-bold text-gray-900">Require previous lesson</span>
              <span class="block text-xs text-gray-500 font-medium">Learners must complete the lesson before this one (including the last lesson of the previous module) to open it.</span>
            </span>
          </label>
          <div class="grid grid-cols-2 gap-4">
            <div class="relative">
              <input type="file" accept="video/*" class="hidden" id="lv" @change="(e:any) => newLesson.videoFile = e.target.files[0]" />
              <label for="lv" :class="['flex items-center justify-center gap-2 p-4 border-2 border-dashed rounded-2xl cursor-pointer transition-all font-bold text-xs', newLesson.videoFile ? 'bg-blue-50 border-blue-500 text-blue-700' : 'bg-gray-50 border-gray-200 text-gray-500 hover:border-blue-400']">
                <VideoIcon class="w-4 h-4" /> {{ newLesson.videoFile ? 'Video Ready' : 'Add Video' }}
              </label>
            </div>
            <div class="relative">
              <input type="file" accept="application/pdf" class="hidden" id="lp" @change="(e:any) => newLesson.pdfFile = e.target.files[0]" />
              <label for="lp" :class="['flex items-center justify-center gap-2 p-4 border-2 border-dashed rounded-2xl cursor-pointer transition-all font-bold text-xs', newLesson.pdfFile ? 'bg-blue-50 border-blue-500 text-blue-700' : 'bg-gray-50 border-gray-200 text-gray-500 hover:border-blue-400']">
                <FileTextIcon class="w-4 h-4" /> {{ newLesson.pdfFile ? 'Doc Ready' : 'Add PDF' }}
              </label>
            </div>
          </div>
        </div>
        <div class="p-8 bg-gray-50 border-t border-gray-100 flex gap-4">
          <button @click="showAddLessonModal = false" class="flex-1 px-8 py-4 bg-white border-2 border-gray-200 text-gray-500 font-black uppercase tracking-widest text-[10px] rounded-2xl hover:bg-gray-100 transition-all">Cancel</button>
          <button @click="addLesson" :disabled="lessonUploading || !newLesson.title" class="flex-[2] px-8 py-4 bg-blue-600 text-white font-black uppercase tracking-widest text-[10px] rounded-2xl hover:bg-blue-700 shadow-xl shadow-blue-100 transition-all disabled:opacity-50">
            {{ lessonUploading ? 'Piping Assets...' : 'Initialize Unit' }}
          </button>
        </div>
      </div>
    </div>

    <!-- QUIZ BUILDER MODAL -->
    <div v-if="showQuizModal" class="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-gray-900/80 backdrop-blur-sm">
      <div class="bg-white w-full max-w-3xl rounded-3xl shadow-2xl overflow-hidden animate-in fade-in zoom-in duration-200 flex flex-col max-h-[90vh]">
        <div class="p-6 border-b border-gray-100 bg-gray-50 flex items-center justify-between">
          <div>
            <h3 class="text-xl font-black text-gray-900">Quiz Builder: {{ selectedLessonForQuiz?.title }}</h3>
            <p class="text-xs text-gray-500 font-medium">Add multiple-choice questions with single or multiple answer selection keys.</p>
          </div>
          <button @click="showQuizModal = false" class="p-2 text-gray-400 hover:text-gray-700"><XIcon class="w-5 h-5" /></button>
        </div>

        <div class="p-6 space-y-6 overflow-y-auto custom-scrollbar flex-1">
          <div v-for="(q, qIdx) in quizQuestions" :key="q.id" class="p-5 border border-gray-200 rounded-2xl bg-gray-50/50 space-y-4">
            <div class="flex items-center justify-between gap-4">
              <span class="text-xs font-black uppercase text-gray-400">Question #{{ qIdx + 1 }}</span>
              <div class="flex items-center gap-3">
                <select v-model="q.type" class="px-3 py-1 bg-white border border-gray-200 rounded-lg text-xs font-bold text-gray-700">
                  <option value="single">Single Choice (Radio)</option>
                  <option value="multiple">Multiple Select (Checkboxes)</option>
                </select>
                <button @click="removeQuizQuestion(qIdx)" class="text-red-500 hover:text-red-700 text-xs font-bold"><TrashIcon class="w-4 h-4" /></button>
              </div>
            </div>

            <div>
              <input v-model="q.question" type="text" placeholder="Enter question statement..." class="w-full px-4 py-3 bg-white border border-gray-200 rounded-xl font-bold text-sm text-gray-900 focus:outline-none focus:border-blue-600" />
            </div>

            <!-- Options Builder -->
            <div class="space-y-2">
              <label class="block text-[10px] font-black uppercase text-gray-400">Answer Options (Click key icon to toggle correct key)</label>
              <div v-for="(opt, optIdx) in q.options" :key="opt.id" class="flex items-center gap-2">
                <button 
                  type="button"
                  @click="toggleOptionCorrect(q, optIdx)"
                  :class="['px-3 py-2 rounded-xl text-xs font-black border transition-all', opt.isCorrect ? 'bg-emerald-50 border-emerald-300 text-emerald-700' : 'bg-white border-gray-200 text-gray-400']"
                >
                  {{ opt.isCorrect ? '✓ Correct' : 'Option' }}
                </button>

                <input v-model="opt.text" type="text" placeholder="Option text..." class="flex-1 px-4 py-2 bg-white border border-gray-200 rounded-xl text-xs font-medium text-gray-800 focus:outline-none focus:border-blue-600" />
                
                <button @click="removeQuizOption(q, optIdx)" :disabled="q.options.length <= 2" class="p-2 text-gray-300 hover:text-red-500 disabled:opacity-30">
                  <XIcon class="w-4 h-4" />
                </button>
              </div>

              <button @click="addQuizOption(q)" class="mt-2 text-xs font-bold text-blue-600 hover:underline inline-flex items-center">
                <PlusIcon class="w-3.5 h-3.5 mr-1" /> Add Option
              </button>
            </div>

            <div>
              <input v-model="q.explanation" type="text" placeholder="Optional answer feedback / explanation..." class="w-full px-4 py-2 bg-white border border-gray-100 rounded-xl text-xs text-gray-600" />
            </div>
          </div>

          <button @click="addQuizQuestion" class="w-full py-3 bg-gray-100 hover:bg-gray-200 border border-dashed border-gray-300 text-gray-700 font-bold rounded-2xl text-xs flex items-center justify-center transition-all">
            <PlusIcon class="w-4 h-4 mr-2" /> Add Question Block
          </button>
        </div>

        <div class="p-6 bg-gray-50 border-t border-gray-100 flex justify-end gap-3">
          <button @click="showQuizModal = false" class="px-6 py-3 bg-white border border-gray-200 text-gray-600 font-bold text-xs rounded-xl hover:bg-gray-100">Cancel</button>
          <button @click="saveQuiz" :disabled="quizSaving" class="px-8 py-3 bg-amber-600 text-white font-black text-xs uppercase tracking-widest rounded-xl hover:bg-amber-700 shadow-md shadow-amber-200 disabled:opacity-50">
            {{ quizSaving ? 'Saving Quiz...' : 'Save Quiz Data' }}
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.custom-scrollbar::-webkit-scrollbar {
    width: 6px;
}
.custom-scrollbar::-webkit-scrollbar-track {
    background: transparent;
}
.custom-scrollbar::-webkit-scrollbar-thumb {
    background: #e2e8f0;
    border-radius: 10px;
}
</style>
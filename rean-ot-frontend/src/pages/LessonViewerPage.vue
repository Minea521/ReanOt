<script setup lang="ts">
import { ref, computed, onMounted, watch } from "vue";
import { useRoute } from "vue-router";
import {
    ArrowLeft as ArrowLeftIcon,
    PlayCircle as PlayCircleIcon,
    CheckCircle as CheckCircleIcon,
    ChevronRight as ChevronRightIcon,
    ChevronLeft as ChevronLeftIcon,
    ChevronDown as ChevronDownIcon,
    Download as DownloadIcon,
    FileText as FileTextIcon,
    Clock as ClockIcon,
    List as ListIcon,
    HelpCircle as HelpCircleIcon,
    RotateCcw as RotateCcwIcon,
    Lock as LockIcon,
} from "lucide-vue-next";
import { apiFetch } from "../composables/api";
import { useLangStore } from "../stores/useLang";
import { groupLessonsByModule, type ModuleRow } from "../composables/curriculum";

const route = useRoute();
const courseId = String(route.params.courseId || "");
const langStore = useLangStore();

type QuizOption = {
    id: string;
    text: string;
    isCorrect: boolean;
};

type QuizQuestion = {
    id: string;
    question: string;
    type: 'single' | 'multiple';
    options: QuizOption[];
    explanation?: string;
};

type LessonRow = {
    id: string;
    moduleId: string | null;
    title: string;
    duration: string;
    completed: boolean;
    hasVideo: boolean;
    hasPdf: boolean;
    hasQuiz?: boolean;
    /** Not enrolled and outside the free Module 0. */
    locked: boolean;
    requiresPrevious: boolean;
    /** Requires the previous lesson, which is not completed yet. */
    blocked: boolean;
    description: string;
};

const mediaFinished = ref(false);
const currentLessonIdx = ref(0);
const loadError = ref("");
const videoUrl = ref<string | null>(null);
const pdfUrl = ref<string | null>(null);
const quizQuestions = ref<QuizQuestion[]>([]);
const userAnswers = ref<Record<string, string[]>>({});
const quizSubmitted = ref(false);
const score = ref(0);
const loadingMedia = ref(false);
const videoRef = ref<HTMLVideoElement | null>(null);
const initialPlayRequired = ref(true);
const showMobileLessonList = ref(false);

// Active viewer mode: 'media' (Video/PDF) or 'quiz'
const activeViewerTab = ref<'media' | 'quiz'>('media');

const course = ref({
    id: courseId,
    title: "Course",
    teacher: "",
    teacherId: "",
    enrolled: true,
    modules: [] as ModuleRow[],
    lessons: [] as LessonRow[],
    resources: [] as { id: string; name: string; sizeLabel: string; hasFile: boolean }[],
});

const lesson = computed(() => course.value.lessons[currentLessonIdx.value]);

// Sidebar grouping only; navigation still uses the flat (module-ordered) lesson index.
const lessonGroups = computed(() => groupLessonsByModule(course.value.modules, course.value.lessons));
const currentGroup = computed(() =>
    lessonGroups.value.find((g) => g.lessons.some((x) => x.index === currentLessonIdx.value)),
);

const progress = computed(() => {
    const list = course.value.lessons;
    if (!list.length) return 0;
    return Math.round((list.filter((l) => l.completed).length / list.length) * 100);
});

async function loadMedia(idx: number) {
    const l = course.value.lessons[idx];
    if (!l) return;

    loadingMedia.value = true;
    videoUrl.value = null;
    pdfUrl.value = null;
    quizQuestions.value = [];
    quizSubmitted.value = false;
    userAnswers.value = {};
    activeViewerTab.value = 'media';

    if (l.locked || l.blocked) {
        loadingMedia.value = false;
        return;
    }

    try {
        const tasks = [];
        if (l.hasVideo) {
            tasks.push(apiFetch(`/api/courses/${encodeURIComponent(courseId)}/lessons/${encodeURIComponent(l.id)}/play-url`).then(r => r.ok ? r.json() : null));
        } else {
            tasks.push(Promise.resolve(null));
        }

        if (l.hasPdf) {
            tasks.push(apiFetch(`/api/courses/${encodeURIComponent(courseId)}/lessons/${encodeURIComponent(l.id)}/pdf-url`).then(r => r.ok ? r.json() : null));
        } else {
            tasks.push(Promise.resolve(null));
        }

        if (l.hasQuiz) {
            tasks.push(
                apiFetch(`/api/courses/${encodeURIComponent(courseId)}/lessons/${encodeURIComponent(l.id)}/quiz`)
                    .then(r => r.ok ? r.json() : null)
                    .catch(() => null)
            );
        } else {
            tasks.push(Promise.resolve(null));
        }

        const [vRes, pRes, qRes] = await Promise.all(tasks);
        if (vRes) videoUrl.value = vRes.url;
        if (pRes) pdfUrl.value = pRes.url;
        if (qRes && qRes.questions) {
            quizQuestions.value = qRes.questions;
            qRes.questions.forEach((q: QuizQuestion) => {
                userAnswers.value[q.id] = [];
            });
        }
    } catch (e) {
        console.error("Media load error:", e);
    } finally {
        loadingMedia.value = false;
    }
}

async function loadCourse() {
    loadError.value = "";
    try {
        const res = await apiFetch(`/api/courses/${encodeURIComponent(courseId)}/learning`);
        if (!res.ok) {
            loadError.value =
                res.status === 403
                    ? "Enroll in this course to watch lessons."
                    : res.status === 401
                      ? "Log in to view lessons."
                      : "Could not load course content.";
            return;
        }
        const d = (await res.json());
        course.value.title = d.title;
        course.value.teacher = d.teacherName;
        course.value.teacherId = d.teacherId;
        course.value.enrolled = d.enrolled ?? true;
        course.value.modules = d.modules || [];
        course.value.lessons = (d.lessons || []).map((l: any) => ({
            id: l.id,
            moduleId: l.moduleId ?? null,
            title: l.title,
            duration: l.duration,
            description: l.description || "",
            completed: l.completed ?? false,
            hasVideo: l.hasVideo ?? false,
            hasPdf: l.hasPdf ?? false,
            hasQuiz: l.hasQuiz ?? false,
            locked: l.locked ?? false,
            requiresPrevious: l.requiresPrevious ?? false,
            blocked: l.blocked ?? false,
        }));
        course.value.resources = d.resources || [];
        
        const lessons = course.value.lessons;
        const firstUnfinished = lessons.findIndex((l) => !l.completed && !l.locked && !l.blocked);
        const firstOpen = lessons.findIndex((l) => !l.locked);
        currentLessonIdx.value = firstUnfinished !== -1 ? firstUnfinished : Math.max(firstOpen, 0);
        
        if (course.value.lessons.length) {
            await loadMedia(currentLessonIdx.value);
        }
    } catch (e) {
        loadError.value = "Network error loading course.";
    }
}

function selectSingleOption(questionId: string, optionId: string) {
    if (quizSubmitted.value) return;
    userAnswers.value[questionId] = [optionId];
}

function toggleMultipleOption(questionId: string, optionId: string) {
    if (quizSubmitted.value) return;
    const current = userAnswers.value[questionId] || [];
    if (current.includes(optionId)) {
        userAnswers.value[questionId] = current.filter(id => id !== optionId);
    } else {
        userAnswers.value[questionId] = [...current, optionId];
    }
}

function isQuestionCorrect(q: QuizQuestion): boolean {
    const selected = (userAnswers.value[q.id] || []).slice().sort();
    const correctOptions = q.options.filter((o) => o.isCorrect).map((o) => o.id).sort();

    return (
        selected.length === correctOptions.length &&
        selected.every((val, index) => val === correctOptions[index])
    );
}

function submitQuiz() {
    if (!quizQuestions.value.length) return;
    let correctCount = 0;

    quizQuestions.value.forEach((q) => {
        if (isQuestionCorrect(q)) {
            correctCount++;
        }
    });

    score.value = Math.round((correctCount / quizQuestions.value.length) * 100);
    quizSubmitted.value = true;

    if (score.value >= 70) {
        // Mark complete without auto-routing to next lesson
        void markLessonComplete(false);
    }
}

function resetQuiz() {
    quizSubmitted.value = false;
    score.value = 0;
    quizQuestions.value.forEach((q) => {
        userAnswers.value[q.id] = [];
    });
}

function goToNextLesson() {
    if (currentLessonIdx.value < course.value.lessons.length - 1) {
        currentLessonIdx.value++;
    }
}

function handleVideoEnded() {
    if (document.fullscreenElement || 
        (videoRef.value && (videoRef.value as any).webkitDisplayingFullscreen)) {
        if (document.exitFullscreen) {
            document.exitFullscreen().catch(() => {});
        } else if ((document as any).webkitExitFullscreen) {
            (document as any).webkitExitFullscreen();
        }
    }
    mediaFinished.value = true;

    if (quizQuestions.value.length) {
        activeViewerTab.value = 'quiz';
    }
}

function handleVideoPlayback() {
    if (mediaFinished.value) {
        mediaFinished.value = false;
    }
}

function handleKeyDown(event: KeyboardEvent) {
    if (!videoRef.value) return;
    const target = event.target as HTMLElement;
    if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA') return;

    switch (event.code) {
        case "Space":
            event.preventDefault();
            const container = videoRef.value.closest('.relative') as HTMLElement;
            if (container) container.focus();
            if (videoRef.value.paused) videoRef.value.play();
            else videoRef.value.pause();
            break;
            
        case "ArrowLeft":
            event.preventDefault();
            videoRef.value.currentTime = Math.max(0, videoRef.value.currentTime - 5);
            break;
            
        case "ArrowRight":
            event.preventDefault();
            videoRef.value.currentTime = Math.min(videoRef.value.duration || 0, videoRef.value.currentTime + 5);
            break;
    }
}

function startModulePlayback() {
    initialPlayRequired.value = false;
    setTimeout(() => {
        if (videoRef.value) {
            videoRef.value.play().catch(() => {});
        }
    }, 50);
}

function selectLessonMobile(idx: number) {
    currentLessonIdx.value = idx;
    showMobileLessonList.value = false;
}

watch(currentLessonIdx, (idx) => {
    mediaFinished.value = false;
    initialPlayRequired.value = true;
    void loadMedia(idx);
});

onMounted(() => {
    void loadCourse();
});

async function markLessonComplete(autoAdvance = true) {
    const l = lesson.value;
    if (!l) return;
    try {
        const res = await apiFetch(
            `/api/courses/${encodeURIComponent(courseId)}/lessons/${encodeURIComponent(l.id)}/complete`,
            { method: "POST" },
        );
        if (res.ok) {
            l.completed = true;
            // Completing this lesson unlocks the next one if it was waiting on it (also across modules)
            const next = course.value.lessons[course.value.lessons.indexOf(l) + 1];
            if (next?.requiresPrevious) next.blocked = false;
            if (autoAdvance && currentLessonIdx.value < course.value.lessons.length - 1) {
                currentLessonIdx.value++;
            }
        }
    } catch (e) { }
}

const downloadingId = ref<string | null>(null);

async function downloadResource(resourceId: string, resourceName: string) {
  downloadingId.value = resourceId;
  try {
    const res = await apiFetch(
      `/api/courses/${encodeURIComponent(courseId)}/resources/${encodeURIComponent(resourceId)}/download`
    );
    if (!res.ok) return;
    const { url } = await res.json() as { url: string };
    const a = document.createElement('a');
    a.href = url;
    a.download = resourceName;
    a.target = '_blank';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  } finally {
    downloadingId.value = null;
  }
}
</script>

<template>
    <div class="flex min-h-screen flex-col bg-gray-50 text-gray-900">
        <div v-if="loadError" class="bg-amber-50 border-b border-amber-200 px-4 py-3 text-center text-sm text-amber-800 font-medium">
            {{ loadError }}
            <router-link to="/courses" class="ml-2 underline hover:text-amber-950">Browse courses</router-link>
        </div>

        <!-- Progress Header Component -->
        <div class="border-b border-gray-200 bg-white px-4 lg:px-6 py-4 shadow-sm">
            <div class="mx-auto flex max-w-7xl items-center justify-between">
                <router-link to="/courses" class="flex items-center text-gray-600 hover:text-blue-600 font-bold transition-colors">
                    <ArrowLeftIcon class="mr-2 h-4 w-4" />
                    <span class="text-xs uppercase tracking-widest">{{ langStore.t.lessonViewer.backToExplore }}</span>
                </router-link>
                <div class="flex items-center space-x-4 lg:space-x-6">
                    <div class="text-right">
                        <p class="text-[10px] font-black text-gray-400 uppercase tracking-widest">{{ langStore.t.lessonViewer.progress }}</p>
                        <p class="text-xs font-bold text-gray-800">{{ progress }}% {{ langStore.t.lessonViewer.complete }}</p>
                    </div>
                    <div class="h-2 w-20 sm:w-36 rounded-full bg-gray-200 overflow-hidden">
                        <div class="h-full bg-blue-600 transition-all duration-500" :style="{ width: `${progress}%` }"></div>
                    </div>
                </div>
            </div>
        </div>

        <div class="flex flex-grow flex-col lg:flex-row overflow-hidden mx-auto max-w-7xl w-full px-4 lg:px-8 py-6 lg:py-8 gap-6 lg:gap-8">
            
            <!-- MOBILE LESSON SELECTOR ACCORDION -->
            <div class="block lg:hidden bg-white rounded-2xl border border-gray-200 overflow-hidden shadow-sm">
                <button 
                    type="button"
                    @click="showMobileLessonList = !showMobileLessonList"
                    class="w-full flex items-center justify-between p-4 text-left font-bold text-gray-900 bg-gray-50/80 active:bg-gray-100 transition-colors"
                >
                    <div class="flex items-center space-x-3 min-w-0 pr-2">
                        <ListIcon class="w-5 h-5 text-blue-600 flex-shrink-0" />
                        <div class="truncate">
                            <p class="text-[10px] font-black text-gray-400 uppercase tracking-widest">
                                <template v-if="currentGroup">{{ langStore.t.course.module }} {{ currentGroup.number }}: {{ currentGroup.title }}</template>
                            </p>
                            <p class="text-sm truncate">{{ lesson?.title || 'Select a lesson' }}</p>
                        </div>
                    </div>
                    <ChevronDownIcon class="w-5 h-5 text-gray-400 transition-transform duration-200 flex-shrink-0" :class="{ 'rotate-180': showMobileLessonList }" />
                </button>

                <div v-if="showMobileLessonList" class="p-2 space-y-1 border-t border-gray-100 max-h-72 overflow-y-auto custom-scrollbar">
                    <template v-for="group in lessonGroups" :key="group.id ?? 'orphans'">
                    <p class="px-3 pt-3 pb-1 text-[10px] font-black text-gray-400 uppercase tracking-widest truncate">
                        {{ langStore.t.course.module }} {{ group.number }}: {{ group.title }}
                        <span v-if="group.isFree && !course.enrolled" class="ml-1 text-emerald-600">· {{ langStore.t.course.freeModule }}</span>
                    </p>
                    <button 
                        v-for="{ lesson: l, index: idx } in group.lessons" 
                        :key="l.id"
                        @click="selectLessonMobile(idx)"
                        :class="['w-full flex items-start gap-3 p-3 rounded-xl transition-all text-left border group',
                                 currentLessonIdx === idx 
                                   ? 'bg-blue-600 border-blue-600 text-white shadow-md' 
                                   : 'bg-white border-transparent text-gray-600 active:bg-gray-50']"
                    >
                        <div class="mt-0.5 flex-shrink-0">
                            <LockIcon v-if="l.locked || l.blocked" class="w-4 h-4" :class="currentLessonIdx === idx ? 'text-white' : 'text-gray-300'" />
                            <CheckCircleIcon v-else-if="l.completed" :class="currentLessonIdx === idx ? 'text-white' : 'text-green-500'" class="w-4 h-4" />
                            <PlayCircleIcon v-else-if="l.hasVideo" class="w-4 h-4" :class="currentLessonIdx === idx ? 'text-white' : 'text-gray-400'" />
                            <HelpCircleIcon v-else-if="l.hasQuiz" class="w-4 h-4" :class="currentLessonIdx === idx ? 'text-white' : 'text-amber-500'" />
                            <FileTextIcon v-else class="w-4 h-4" :class="currentLessonIdx === idx ? 'text-white' : 'text-gray-400'" />
                        </div>
                        <div class="min-w-0 flex-grow">
                            <p class="text-xs font-bold leading-snug mb-1">{{ l.title }}</p>
                            <div class="flex items-center gap-2 opacity-80 text-[9px] font-black uppercase tracking-widest">
                                <span v-if="l.hasVideo" class="flex items-center"><ClockIcon class="w-2.5 h-2.5 mr-1" /> {{ l.duration }}</span>
                                <span v-if="l.hasQuiz" :class="currentLessonIdx === idx ? 'text-amber-100' : 'text-amber-600'">Quiz</span>
                                <span v-if="l.hasPdf" :class="currentLessonIdx === idx ? 'text-blue-100' : 'text-blue-500'">Document</span>
                            </div>
                        </div>
                    </button>
                    </template>
                </div>
            </div>

            <!-- Main Pipeline Content Loop -->
            <div class="flex flex-grow flex-col overflow-y-auto custom-scrollbar lg:w-2/3 space-y-6">
                
                <!-- Fixed Dynamic Theater View Area Container -->
                <div 
                    tabindex="0"
                    class="relative w-full bg-gray-900 rounded-2xl overflow-hidden shadow-md border border-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-500/20 min-h-[320px]"
                    @keydown="handleKeyDown"
                >
                    <div v-if="loadingMedia" class="absolute inset-0 flex flex-col items-center justify-center bg-gray-900 text-center min-h-[300px]">
                        <div class="w-10 h-10 border-4 border-blue-500 border-t-transparent rounded-full animate-spin mb-4"></div>
                        <p class="text-xs font-bold text-gray-400 uppercase tracking-widest">Loading Lesson Assets...</p>
                    </div>

                    <template v-else-if="lesson">
                        <!-- LOCKED (not enrolled, outside free Module 0) -->
                        <div v-if="lesson.locked" class="absolute inset-0 flex flex-col items-center justify-center bg-gray-900 p-8 text-center min-h-[320px]">
                            <div class="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-white/10">
                                <LockIcon class="h-7 w-7 text-white" />
                            </div>
                            <p class="text-lg font-black text-white">{{ langStore.t.lessonViewer.lockedTitle }}</p>
                            <p class="mt-1 text-sm text-gray-400">{{ langStore.t.lessonViewer.lockedHint }}</p>
                            <router-link :to="`/course/${courseId}`" class="mt-6 px-8 py-3 bg-blue-600 hover:bg-blue-700 text-white font-black uppercase tracking-widest text-xs rounded-xl shadow-md transition-all">
                                {{ langStore.t.lessonViewer.enrollToUnlock }}
                            </router-link>
                        </div>

                        <!-- BLOCKED (requires the previous lesson to be completed) -->
                        <div v-else-if="lesson.blocked" class="absolute inset-0 flex flex-col items-center justify-center bg-gray-900 p-8 text-center min-h-[320px]">
                            <div class="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-white/10">
                                <LockIcon class="h-7 w-7 text-white" />
                            </div>
                            <p class="text-lg font-black text-white">{{ langStore.t.lessonViewer.blockedTitle }}</p>
                            <p class="mt-1 text-sm text-gray-400">{{ langStore.t.lessonViewer.blockedHint }}</p>
                            <button type="button" @click="currentLessonIdx--" class="mt-6 px-8 py-3 bg-blue-600 hover:bg-blue-700 text-white font-black uppercase tracking-widest text-xs rounded-xl shadow-md transition-all">
                                {{ langStore.t.lessonViewer.goToPrevious }}
                            </button>
                        </div>

                        <!-- VIDEO MEDIA FRAME -->
                        <div v-else-if="videoUrl && activeViewerTab === 'media'" class="relative w-full aspect-video flex items-center justify-center bg-black">
                            <video 
                                ref="videoRef"
                                :key="videoUrl" 
                                :src="videoUrl" 
                                controls 
                                playsinline 
                                class="h-full w-full object-contain rounded-2xl" 
                                controlsList="nodownload"
                                @ended="handleVideoEnded"
                                @play="handleVideoPlayback"
                                @seeking="handleVideoPlayback" 
                                @webkitendfullscreen="handleVideoPlayback"
                            />

                            <div 
                                v-if="initialPlayRequired && !mediaFinished" 
                                class="absolute inset-0 z-[9] flex flex-col items-center justify-center bg-black/50 backdrop-blur-[3px] rounded-2xl transition-all duration-300"
                            >
                                <button
                                    type="button"
                                    class="flex h-16 w-16 items-center justify-center rounded-full bg-white/20 backdrop-blur-md transition-all hover:scale-110 hover:bg-white/35 active:scale-95 shadow-lg border border-white/10"
                                    aria-label="Start module learning loop"
                                    @click="startModulePlayback"
                                >
                                    <PlayCircleIcon class="h-10 w-10 text-white" />
                                </button>
                                <div class="mt-4 text-xs font-black uppercase tracking-widest text-white/90 drop-shadow-md">
                                    Click to Start Learning Unit
                                </div>
                            </div>
                        </div>
                        
                        <!-- PDF MEDIA FRAME -->
                        <div v-else-if="pdfUrl && activeViewerTab === 'media'" class="w-full h-[65vh] sm:h-[75vh] lg:h-[80vh] overflow-y-auto scrolling-touch">
                            <object :data="pdfUrl" type="application/pdf" class="w-full h-full hidden md:block border-none bg-gray-100">
                                <iframe :src="pdfUrl" class="w-full h-full border-none bg-gray-100"></iframe>
                            </object>
                            <iframe :src="`https://docs.google.com/gview?url=${encodeURIComponent(pdfUrl)}&embedded=true`" class="w-full h-full border-none bg-gray-100 block md:hidden"></iframe>
                        </div>

                        <!-- QUIZ FRAME -->
                        <div v-else-if="quizQuestions.length && (activeViewerTab === 'quiz' || (!videoUrl && !pdfUrl))" class="w-full bg-white p-6 sm:p-8 space-y-6 text-gray-900 overflow-y-auto max-h-[80vh]">
                            <div class="border-b pb-4 flex items-center justify-between">
                                <div>
                                    <span class="px-2.5 py-1 bg-amber-50 text-amber-700 text-[10px] font-black uppercase tracking-widest rounded border border-amber-200">
                                        {{ langStore.t.lessonViewer.lessonAssessment }}
                                    </span>
                                    <h2 class="text-xl font-black mt-2">{{ langStore.t.lessonViewer.evaluationQuiz }}</h2>
                                    <p class="text-xs text-gray-500 font-medium mt-1">{{ langStore.t.lessonViewer.quizInstruction }}</p>
                                </div>
                                <button 
                                    v-if="videoUrl || pdfUrl" 
                                    @click="activeViewerTab = 'media'"
                                    class="px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 text-xs font-bold rounded-xl transition-all"
                                >
                                    {{ langStore.t.lessonViewer.backToMedia }}
                                </button>
                            </div>

                            <!-- Question Cards with Red/Green outer border on submit -->
                            <div 
                                v-for="(q, qIdx) in quizQuestions" 
                                :key="q.id" 
                                :class="[
                                    'p-5 rounded-2xl transition-all border-2 space-y-3',
                                    !quizSubmitted 
                                        ? 'border-gray-200 bg-gray-50/70' 
                                        : isQuestionCorrect(q) 
                                            ? 'border-emerald-500 bg-emerald-50/20 shadow-sm' 
                                            : 'border-red-500 bg-red-50/20 shadow-sm'
                                ]"
                            >
                                <div class="flex items-center justify-between">
                                    <h4 class="font-bold text-gray-900 text-sm sm:text-base">Q{{ qIdx + 1 }}. {{ q.question }}</h4>
                                    <span class="text-[9px] font-black uppercase px-2 py-0.5 rounded bg-blue-100 text-blue-700">
                                        {{ q.type === 'single' ? 'Single Choice' : 'Multiple Select' }}
                                    </span>
                                </div>

                                <div class="space-y-2">
                                    <div 
                                        v-for="opt in q.options" 
                                        :key="opt.id"
                                        @click="q.type === 'single' ? selectSingleOption(q.id, opt.id) : toggleMultipleOption(q.id, opt.id)"
                                        :class="[
                                            'p-3.5 rounded-xl border font-medium text-xs sm:text-sm cursor-pointer transition-all flex items-center justify-between',
                                            userAnswers[q.id]?.includes(opt.id) ? 'bg-blue-50 border-blue-500 text-blue-900 font-bold shadow-sm' : 'bg-white border-gray-200 hover:border-blue-300'
                                        ]"
                                    >
                                        <span>{{ opt.text }}</span>
                                        <input 
                                            :type="q.type === 'single' ? 'radio' : 'checkbox'" 
                                            :checked="userAnswers[q.id]?.includes(opt.id)"
                                            class="h-4 w-4 text-blue-600 rounded"
                                            readonly
                                        />
                                    </div>
                                </div>

                                <div v-if="quizSubmitted && q.explanation" class="mt-2 text-xs text-gray-600 italic bg-white p-3 rounded-xl border border-gray-100">
                                    Explanation: {{ q.explanation }}
                                </div>
                            </div>

                            <!-- Bottom Action Panel (Submit / Try Again / Next Unit) -->
                            <div class="pt-4 border-t flex flex-col sm:flex-row items-center justify-between gap-4">
                                <div>
                                    <button 
                                        v-if="!quizSubmitted"
                                        @click="submitQuiz" 
                                        class="w-full sm:w-auto px-8 py-3 bg-blue-600 text-white font-black uppercase tracking-widest text-xs rounded-xl hover:bg-blue-700 shadow-md shadow-blue-200 transition-all"
                                    >
                                        {{ langStore.t.lessonViewer.submitAnswers }}
                                    </button>

                                    <!-- Try Again Button (When Score < 70%) -->
                                    <button 
                                        v-else-if="score < 70"
                                        @click="resetQuiz"
                                        class="w-full sm:w-auto px-8 py-3 bg-red-600 hover:bg-red-700 text-white font-black uppercase tracking-widest text-xs rounded-xl shadow-md shadow-red-200 transition-all flex items-center justify-center gap-2"
                                    >
                                        <RotateCcwIcon class="w-4 h-4" /> {{ langStore.t.lessonViewer.tryAgain }}
                                    </button>

                                    <!-- Next Blue Button (When Score >= 70%) -->
                                    <button 
                                        v-else-if="currentLessonIdx < course.lessons.length - 1"
                                        @click="goToNextLesson"
                                        class="w-full sm:w-auto px-8 py-3 bg-blue-600 hover:bg-blue-700 text-white font-black uppercase tracking-widest text-xs rounded-xl shadow-md shadow-blue-200 transition-all flex items-center justify-center gap-2"
                                    >
                                        {{ langStore.t.lessonViewer.nextUnit }} <ChevronRightIcon class="w-4 h-4" />
                                    </button>
                                </div>

                                <div v-if="quizSubmitted" class="text-center sm:text-right">
                                    <span class="text-[10px] text-gray-400 uppercase font-bold block">Final Score</span>
                                    <span :class="['text-2xl font-black', score >= 70 ? 'text-emerald-600' : 'text-red-600']">
                                        {{ score }}% — {{ score >= 70 ? 'Unit Verified!' : 'Try Again' }}
                                    </span>
                                </div>
                            </div>
                        </div>

                        <!-- Fallback Empty State -->
                        <div v-else class="absolute inset-0 flex flex-col items-center justify-center bg-gray-100 p-8 text-center min-h-[250px]">
                            <FileTextIcon class="mb-3 h-12 w-12 text-gray-300" />
                            <p class="text-gray-500 font-bold uppercase tracking-widest text-xs">No media or quiz assets linked for this unit</p>
                        </div>
                    </template>

                    <!-- Visual Metadata Badge Label -->
                    <div class="absolute bottom-4 left-4 z-[5] pointer-events-none">
                        <p class="text-[9px] font-black text-white/50 bg-black/30 px-2 py-0.5 rounded backdrop-blur-sm uppercase tracking-widest">
                            <template v-if="currentGroup">{{ langStore.t.course.module }} {{ currentGroup.number }}</template>
                        </p>
                    </div>
                </div>

                <!-- Course/Lesson Meta Panel Block -->
                <div class="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm">
                    <div class="flex flex-col sm:flex-row sm:items-start justify-between gap-6">
                        <div class="space-y-2">
                            <h1 class="text-xl sm:text-2xl font-black text-gray-900 tracking-tight leading-tight">{{ lesson?.title }}</h1>
                            <p class="text-sm text-gray-600 leading-relaxed max-w-2xl">{{ lesson?.description || 'No summary description provided for this operational unit.' }}</p>
                        </div>

                        <!-- DYNAMIC ACTION BUTTON CONTAINER -->
                        <div v-if="!lesson?.locked && !lesson?.blocked" class="flex-shrink-0">
                            <!-- RULE 1: Has Quiz AND Media (Video/PDF) -->
                            <template v-if="lesson?.hasQuiz && (lesson?.hasVideo || lesson?.hasPdf)">
                                <button 
                                    v-if="!lesson.completed && activeViewerTab !== 'quiz'"
                                    @click="activeViewerTab = 'quiz'"
                                    class="w-full sm:w-auto flex items-center justify-center gap-2 px-6 py-3 bg-amber-600 hover:bg-amber-700 text-white font-black uppercase tracking-widest text-xs rounded-xl shadow-md shadow-amber-200 transition-all active:scale-95"
                                >
                                    <HelpCircleIcon class="w-4 h-4" /> {{ langStore.t.lessonViewer.openQuiz }}
                                </button>
                                <div v-else-if="lesson.completed" class="flex items-center gap-2 px-6 py-3 bg-gray-100 text-gray-400 text-xs font-black uppercase tracking-widest rounded-xl border border-gray-200 cursor-not-allowed">
                                    <CheckCircleIcon class="w-4 h-4 text-green-500" /> {{ langStore.t.lessonViewer.unitVerified }}
                                </div>
                            </template>

                            <!-- RULE 2: Has Quiz ONLY (No Video/PDF) -->
                            <template v-else-if="lesson?.hasQuiz">
                                <div v-if="!lesson.completed" class="text-right">
                                    <span class="text-xs font-bold text-amber-700 bg-amber-50 border border-amber-200 px-4 py-3 rounded-xl block">
                                        {{ langStore.t.lessonViewer.passQuizNotice }}
                                    </span>
                                </div>
                                <div v-else class="flex items-center gap-2 px-6 py-3 bg-gray-100 text-gray-400 text-xs font-black uppercase tracking-widest rounded-xl border border-gray-200 cursor-not-allowed">
                                    <CheckCircleIcon class="w-4 h-4 text-green-500" /> {{ langStore.t.lessonViewer.unitVerified }}
                                </div>
                            </template>

                            <!-- RULE 3: No Quiz (Standard Video/PDF/Text) -->
                            <template v-else>
                                <button 
                                    @click="markLessonComplete()" 
                                    :disabled="lesson?.completed"
                                    :class="['w-full sm:w-auto flex items-center justify-center gap-2 px-6 py-3 font-black uppercase tracking-widest text-xs rounded-xl transition-all',
                                             lesson?.completed ? 'bg-gray-100 text-gray-400 cursor-not-allowed border border-gray-200' : 'bg-blue-600 text-white hover:bg-blue-700 shadow-md shadow-blue-150 active:scale-95']">
                                    <CheckCircleIcon class="w-4 h-4" />
                                        {{ lesson?.completed ? langStore.t.lessonViewer.unitVerified : langStore.t.lessonViewer.markComplete }}
                                </button>
                            </template>
                        </div>
                    </div>
                </div>

                <!-- Companion Resource Framework Layout -->
                <div v-if="course.enrolled" class="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm">
                    <h3 class="text-xs font-black text-gray-400 uppercase tracking-widest mb-4 flex items-center">
                        <DownloadIcon class="w-4 h-4 mr-2 text-gray-400" />
                        {{ langStore.t.lessonViewer.moduleAttachments }}
                    </h3>

                    <div class="grid sm:grid-cols-2 gap-4">
                        <a v-if="videoUrl && pdfUrl" :href="pdfUrl" target="_blank"
                            class="flex items-center justify-between p-4 bg-gray-50 hover:bg-blue-50/40 border border-gray-200 hover:border-blue-300 rounded-xl transition-all group">
                            <div class="flex items-center gap-4">
                                <div class="w-10 h-10 rounded-xl bg-blue-100 flex items-center justify-center text-blue-600">
                                    <FileTextIcon class="w-5 h-5" />
                                </div>
                                <div>
                                    <p class="text-sm font-bold text-gray-800 group-hover:text-blue-600 transition-colors">Lesson Guide (PDF)</p>
                                    <p class="text-[10px] text-gray-400 font-bold uppercase tracking-tighter">Companion Document</p>
                                </div>
                            </div>
                            <ChevronRightIcon class="w-4 h-4 text-gray-400 group-hover:text-blue-600 transition-colors" />
                        </a>

                        <div v-for="r in course.resources" :key="r.id"
                            @click="r.hasFile && downloadResource(r.id, r.name)"
                            :class="['flex items-center justify-between p-4 border rounded-xl transition-all group',
                                     r.hasFile ? 'bg-gray-50 hover:bg-blue-50/40 border-gray-200 hover:border-blue-300 cursor-pointer' : 'bg-gray-50/50 border-gray-100 opacity-50 cursor-not-allowed']"
                        >
                            <div class="flex items-center gap-4">
                                <div class="w-10 h-10 rounded-xl bg-gray-200/60 flex items-center justify-center text-gray-500 group-hover:text-blue-600">
                                    <DownloadIcon class="w-5 h-5" />
                                </div>
                                <div class="min-w-0">
                                    <p class="text-sm font-bold text-gray-800 group-hover:text-blue-600 transition-colors line-clamp-1">{{ r.name }}</p>
                                    <p class="text-[10px] text-gray-400 font-bold uppercase tracking-tighter">{{ r.sizeLabel }}</p>
                                </div>
                            </div>
                            <ChevronRightIcon v-if="r.hasFile" class="w-4 h-4 text-gray-400 group-hover:text-blue-600 transition-colors" />
                        </div>
                    </div>

                    <div v-if="!course.resources.length && !(videoUrl && pdfUrl)" class="p-8 text-center bg-gray-50 rounded-xl border border-dashed border-gray-200">
                        <p class="text-xs font-bold text-gray-400 uppercase tracking-widest"> {{ langStore.t.lessonViewer.noAttachments}}</p>
                    </div>
                </div>
            </div>

            <!-- Desktop Sidebar Hierarchy Menu -->
            <div class="hidden lg:flex w-80 flex-col bg-white rounded-2xl border border-gray-200 overflow-hidden shadow-sm h-fit">
                <div class="p-5 border-b border-gray-200 bg-gray-50/70">
                    <h3 class="font-black text-gray-900 text-base tracking-tight mb-1 line-clamp-1">{{ course.title }}</h3>
                    <p class="text-[10px] font-bold text-gray-400 uppercase tracking-widest"> {{ langStore.t.lessonViewer.taughtBy }}: {{ course.teacher }}</p>
                </div>
                
                <div class="flex-1 overflow-y-auto max-h-[500px] custom-scrollbar p-3 space-y-1 bg-white">
                    <template v-for="group in lessonGroups" :key="group.id ?? 'orphans'">
                    <p class="px-2 pt-3 pb-1 text-[10px] font-black text-gray-400 uppercase tracking-widest truncate">
                        {{ langStore.t.course.module }} {{ group.number }}: {{ group.title }}
                        <span v-if="group.isFree && !course.enrolled" class="ml-1 text-emerald-600">· {{ langStore.t.course.freeModule }}</span>
                    </p>
                    <button v-for="{ lesson: l, index: idx } in group.lessons" :key="l.id"
                        @click="currentLessonIdx = idx"
                        :class="['w-full flex items-start gap-3 p-3.5 rounded-xl transition-all text-left border group',
                                 currentLessonIdx === idx 
                                   ? 'bg-blue-600 border-blue-600 text-white shadow-md shadow-blue-100' 
                                   : 'bg-white border-transparent text-gray-600 hover:bg-gray-50 hover:text-gray-900']"
                    >
                        <div class="mt-0.5 flex-shrink-0">
                            <LockIcon v-if="l.locked || l.blocked" class="w-4 h-4" :class="currentLessonIdx === idx ? 'text-white' : 'text-gray-300'" />
                            <CheckCircleIcon v-else-if="l.completed" :class="currentLessonIdx === idx ? 'text-white' : 'text-green-500'" class="w-4 h-4" />
                            <PlayCircleIcon v-else-if="l.hasVideo" class="w-4 h-4" :class="currentLessonIdx === idx ? 'text-white' : 'text-gray-400 group-hover:text-blue-500'" />
                            <HelpCircleIcon v-else-if="l.hasQuiz" class="w-4 h-4" :class="currentLessonIdx === idx ? 'text-white' : 'text-amber-500 group-hover:text-amber-600'" />
                            <FileTextIcon v-else class="w-4 h-4" :class="currentLessonIdx === idx ? 'text-white' : 'text-gray-400 group-hover:text-blue-500'" />
                        </div>
                        <div class="min-w-0">
                            <p class="text-xs font-bold leading-snug mb-1">{{ l.title }}</p>
                            <div class="flex items-center gap-2 opacity-80">
                                <span v-if="l.hasVideo" class="flex items-center text-[9px] font-black uppercase tracking-widest">
                                    <ClockIcon class="w-2.5 h-2.5 mr-1" /> {{ l.duration }}
                                </span>
                                <span v-if="l.hasQuiz" class="text-[9px] font-black uppercase tracking-widest text-amber-500" :class="{'text-amber-100': currentLessonIdx === idx}">
                                    {{ langStore.t.lessonViewer.quiz }}
                                </span>
                                <span v-if="l.hasPdf" class="text-[9px] font-black uppercase tracking-widest text-blue-500" :class="{'text-blue-100': currentLessonIdx === idx}">
                                    {{ langStore.t.lessonViewer.document }}
                                </span>
                            </div>
                        </div>
                    </button>
                    </template>
                </div>
            </div>
        </div>
    </div>
</template>

<style scoped>
.custom-scrollbar::-webkit-scrollbar {
    width: 5px;
}
.custom-scrollbar::-webkit-scrollbar-track {
    background: transparent;
}
.custom-scrollbar::-webkit-scrollbar-thumb {
    background: #e2e8f0;
    border-radius: 10px;
}
.custom-scrollbar::-webkit-scrollbar-thumb:hover {
    background: #cbd5e1;
}
</style>
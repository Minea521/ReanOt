<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from "vue";
import { useRoute, useRouter } from "vue-router";
import QRCode from "qrcode";
import {
  ArrowLeft as ArrowLeftIcon,
  BookOpen as BookOpenIcon,
  CheckCircle as CheckCircleIcon,
  Clock as ClockIcon,
  Layers as LayersIcon,
  Loader2 as LoaderIcon,
  ShieldCheck as ShieldCheckIcon,
  AlertTriangle as AlertIcon,
} from "lucide-vue-next";
import Header from "../components/Header.vue";
import Footer from "../components/Footer.vue";
import { apiFetch } from "../composables/api";
import { useAuth } from "../composables/useAuth";
import { useLangStore } from "../stores/useLang";

type OrderView = {
  id: string;
  courseTitle: string;
  amount: number;
  currency: "USD";
  billNumber: string;
  merchantName: string;
  status: "pending" | "paid" | "expired" | "review";
  qr: string | null;
  expiresAt: string;
  verifying: boolean;
  canCheckNow: boolean;
  nextCheckAt: string | null;
  fake: boolean;
};

const POLL_MS = 4000;

const route = useRoute();
const router = useRouter();
const { user } = useAuth();
const langStore = useLangStore();
const t = computed(() => langStore.t.checkout);

const courseId = String(route.params.courseId || "");
const course = ref<any>(null);
const loading = ref(true);
const enrolled = ref(false);
const agreed = ref(false);
const order = ref<OrderView | null>(null);
const qrImage = ref("");
const creating = ref(false);
const checking = ref(false);
const errorMsg = ref("");
const now = ref(Date.now());

let pollTimer: ReturnType<typeof setInterval> | undefined;
let clockTimer: ReturnType<typeof setInterval> | undefined;

const lessonCount = computed(() => course.value?.lessons?.length ?? 0);
const moduleCount = computed(() => course.value?.modules?.length ?? 0);

const secondsLeft = computed(() => {
  if (!order.value) return 0;
  return Math.max(0, Math.floor((new Date(order.value.expiresAt).getTime() - now.value) / 1000));
});
const countdown = computed(() => {
  const s = secondsLeft.value;
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
});

function formatAmount(amount: number) {
  return `$${amount.toFixed(2)}`;
}

async function readError(res: Response) {
  const body = (await res.json().catch(() => ({}))) as { message?: string | string[] };
  const m = body.message;
  return Array.isArray(m) ? m.join(", ") : m || t.value.error;
}

onMounted(async () => {
  if (!user.value) {
    router.replace({ path: "/login", query: { redirect: route.fullPath } });
    return;
  }
  try {
    const [cRes, eRes] = await Promise.all([
      apiFetch(`/api/courses/${encodeURIComponent(courseId)}`),
      apiFetch(`/api/enrollments/${encodeURIComponent(courseId)}/status`),
    ]);
    if (!cRes.ok) {
      errorMsg.value = t.value.error;
      return;
    }
    course.value = await cRes.json();
    if (!(course.value.price > 0)) {
      // Free courses are enrolled from the course page.
      router.replace(`/course/${courseId}`);
      return;
    }
    if (eRes.ok) enrolled.value = Boolean((await eRes.json()).enrolled);
  } finally {
    loading.value = false;
  }
  clockTimer = setInterval(() => (now.value = Date.now()), 1000);
});

onUnmounted(() => {
  clearInterval(pollTimer);
  clearInterval(clockTimer);
});

async function applyOrder(o: OrderView) {
  order.value = o;
  qrImage.value = o.qr ? await QRCode.toDataURL(o.qr, { width: 280, margin: 1, errorCorrectionLevel: "M" }) : "";
  if (o.status === "paid") {
    clearInterval(pollTimer);
    enrolled.value = true;
    setTimeout(() => router.push(`/lesson/${courseId}`), 2500);
  } else if (o.status !== "pending") {
    clearInterval(pollTimer);
  }
}

async function getQr() {
  if (!agreed.value || creating.value) return;
  creating.value = true;
  errorMsg.value = "";
  try {
    const res = await apiFetch("/api/payments/orders", {
      method: "POST",
      body: JSON.stringify({ courseId, acceptTerms: true }),
    });
    if (!res.ok) {
      errorMsg.value = await readError(res);
      return;
    }
    await applyOrder(await res.json());
    clearInterval(pollTimer);
    // Polls our own backend (database only); Bakong is only called by the server's scheduled checks and "I've paid".
    pollTimer = setInterval(refresh, POLL_MS);
  } finally {
    creating.value = false;
  }
}

async function refresh() {
  if (!order.value) return;
  const res = await apiFetch(`/api/payments/orders/${order.value.id}`);
  if (res.ok) await applyOrder(await res.json());
}

async function checkNow() {
  if (!order.value || checking.value || !order.value.canCheckNow) return;
  checking.value = true;
  try {
    const res = await apiFetch(`/api/payments/orders/${order.value.id}/check`, { method: "POST" });
    if (res.ok) await applyOrder(await res.json());
  } finally {
    checking.value = false;
  }
}

async function simulatePaid() {
  if (!order.value) return;
  const res = await apiFetch(`/api/payments/orders/${order.value.id}/dev/simulate-paid`, { method: "POST" });
  if (res.ok) await applyOrder(await res.json());
}

function newQr() {
  order.value = null;
  qrImage.value = "";
  void getQr();
}
</script>

<template>
  <Header />
  <div class="min-h-screen bg-gray-50 py-8">
    <div class="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
      <router-link :to="`/course/${courseId}`" class="mb-6 inline-flex items-center text-sm font-medium text-blue-600 hover:text-blue-700">
        <ArrowLeftIcon class="mr-2 h-4 w-4" /> {{ t.backToCourse }}
      </router-link>
      <h1 class="mb-6 text-3xl font-bold text-gray-900">{{ t.title }}</h1>

      <div v-if="loading" class="flex justify-center py-20">
        <LoaderIcon class="h-8 w-8 animate-spin text-blue-600" />
      </div>

      <div v-else-if="!course" class="rounded-xl border border-red-200 bg-red-50 p-6 text-red-700">{{ errorMsg || t.error }}</div>

      <div v-else class="grid gap-6 lg:grid-cols-5">
        <!-- Order summary -->
        <div class="lg:col-span-2 space-y-4">
          <div class="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
            <h2 class="mb-4 text-sm font-semibold uppercase tracking-wider text-gray-500">{{ t.orderSummary }}</h2>
            <p class="text-lg font-bold text-gray-900">{{ course.title }}</p>
            <p class="mb-4 text-sm text-gray-500">{{ course.teacher }}</p>
            <ul class="mb-5 space-y-2 text-sm text-gray-700">
              <li class="flex items-center"><LayersIcon class="mr-2 h-4 w-4 text-gray-400" /> {{ moduleCount }} {{ langStore.t.course.modulesCount }}</li>
              <li class="flex items-center"><BookOpenIcon class="mr-2 h-4 w-4 text-gray-400" /> {{ lessonCount }} {{ langStore.t.course.lessonsCount }}</li>
              <li class="flex items-center"><CheckCircleIcon class="mr-2 h-4 w-4 text-gray-400" /> {{ t.fullAccess }}</li>
            </ul>
            <div class="flex items-center justify-between border-t border-gray-100 pt-4">
              <span class="font-medium text-gray-600">{{ t.total }}</span>
              <span class="text-2xl font-bold text-gray-900">{{ formatAmount(course.price) }}</span>
            </div>
          </div>
          <p class="flex items-start gap-2 text-xs text-gray-500">
            <ShieldCheckIcon class="mt-0.5 h-4 w-4 flex-shrink-0 text-green-600" /> {{ t.payWith }}
          </p>
        </div>

        <!-- Payment -->
        <div class="lg:col-span-3">
          <!-- Already enrolled / paid -->
          <div v-if="enrolled" class="rounded-2xl border border-green-200 bg-white p-8 text-center shadow-sm">
            <CheckCircleIcon class="mx-auto mb-3 h-14 w-14 text-green-500" />
            <h2 class="text-xl font-bold text-gray-900">{{ order?.status === 'paid' ? t.paidTitle : t.alreadyEnrolled }}</h2>
            <p v-if="order?.status === 'paid'" class="mt-1 text-sm text-gray-500">{{ t.paidBody }}</p>
            <router-link :to="`/lesson/${courseId}`" class="mt-6 inline-block rounded-lg bg-green-600 px-8 py-3 font-bold text-white hover:bg-green-700">
              {{ t.startLearning }}
            </router-link>
          </div>

          <!-- Step 1: agreement -->
          <div v-else-if="!order" class="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
            <h2 class="mb-3 text-lg font-bold text-gray-900">{{ t.agreementTitle }}</h2>
            <ul class="mb-5 list-disc space-y-2 pl-5 text-sm text-gray-600">
              <li v-for="(line, i) in t.agreementLines" :key="i">{{ line }}</li>
            </ul>
            <router-link to="/terms#students" target="_blank" class="mb-5 -mt-2 inline-block text-sm font-semibold text-blue-600 hover:underline">
              {{ langStore.t.terms.readFullStudent }}
            </router-link>
            <label class="mb-5 flex cursor-pointer items-start gap-3 rounded-lg bg-gray-50 p-4">
              <input v-model="agreed" type="checkbox" class="mt-0.5 h-4 w-4 rounded text-blue-600" />
              <span class="text-sm font-medium text-gray-800">{{ t.agree }}</span>
            </label>
            <p v-if="errorMsg" class="mb-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{{ errorMsg }}</p>
            <button
              type="button"
              :disabled="!agreed || creating"
              class="w-full rounded-lg bg-red-600 py-3.5 font-bold text-white shadow-lg shadow-red-600/20 transition-colors hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-40"
              @click="getQr"
            >
              {{ creating ? t.generating : t.getQr }}
            </button>
          </div>

          <!-- Step 2: QR -->
          <div v-else-if="order.status === 'pending' && !order.verifying" class="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
            <div class="flex items-center justify-between bg-red-600 px-6 py-3 text-white">
              <span class="text-lg font-black tracking-wide">KHQR</span>
              <span class="flex items-center gap-1 text-sm font-medium"><ClockIcon class="h-4 w-4" /> {{ t.expiresIn }} {{ countdown }}</span>
            </div>
            <div class="p-6 text-center">
              <p class="text-sm text-gray-500">{{ t.payTo }} <span class="font-semibold text-gray-800">{{ order.merchantName }}</span></p>
              <p class="mb-4 text-3xl font-bold text-gray-900">{{ formatAmount(order.amount) }}</p>
              <img v-if="qrImage" :src="qrImage" alt="KHQR" class="mx-auto h-64 w-64 rounded-lg border border-gray-100" />
              <p class="mt-2 text-xs text-gray-400">{{ t.reference }}: {{ order.billNumber }}</p>
              <p class="mx-auto mt-4 max-w-sm text-sm text-gray-500">{{ t.scanToPay }}</p>
              <button
                type="button"
                :disabled="!order.canCheckNow || checking"
                class="mt-5 w-full rounded-lg bg-blue-600 py-3 font-bold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-40"
                @click="checkNow"
              >
                {{ checking ? t.checking : t.ivePaid }}
              </button>
              <p class="mt-3 text-xs text-gray-400">{{ t.waitingNote }}</p>
              <button v-if="order.fake" type="button" class="mt-4 rounded border border-dashed border-amber-400 px-3 py-1 text-xs font-bold text-amber-700" @click="simulatePaid">
                DEV: simulate payment
              </button>
            </div>
          </div>

          <!-- Expired QR, waiting for the final check -->
          <div v-else-if="order.status === 'pending'" class="rounded-2xl border border-blue-200 bg-white p-8 text-center shadow-sm">
            <LoaderIcon class="mx-auto mb-3 h-10 w-10 animate-spin text-blue-600" />
            <h2 class="text-lg font-bold text-gray-900">{{ t.verifyingTitle }}</h2>
            <p class="mt-1 text-sm text-gray-500">{{ t.verifyingBody }}</p>
            <p class="mt-3 text-xs text-gray-400">{{ t.reference }}: {{ order.billNumber }}</p>
          </div>

          <!-- Expired, no payment -->
          <div v-else-if="order.status === 'expired'" class="rounded-2xl border border-gray-200 bg-white p-8 text-center shadow-sm">
            <ClockIcon class="mx-auto mb-3 h-10 w-10 text-gray-400" />
            <h2 class="text-lg font-bold text-gray-900">{{ t.expiredTitle }}</h2>
            <p class="mt-1 text-sm text-gray-500">{{ t.expiredBody }}</p>
            <button type="button" class="mt-5 rounded-lg bg-red-600 px-8 py-3 font-bold text-white hover:bg-red-700" @click="newQr">{{ t.newQr }}</button>
          </div>

          <!-- Needs manual review -->
          <div v-else-if="order.status === 'review'" class="rounded-2xl border border-amber-200 bg-white p-8 text-center shadow-sm">
            <AlertIcon class="mx-auto mb-3 h-10 w-10 text-amber-500" />
            <h2 class="text-lg font-bold text-gray-900">{{ t.reviewTitle }}</h2>
            <p class="mt-1 text-sm text-gray-500">{{ t.reviewBody }}</p>
            <p class="mt-3 text-sm font-mono text-gray-700">{{ t.reference }}: {{ order.billNumber }}</p>
          </div>
        </div>
      </div>
    </div>
  </div>
  <Footer />
</template>

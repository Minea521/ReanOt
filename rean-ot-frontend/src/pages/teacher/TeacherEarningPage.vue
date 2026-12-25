<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import {
  DollarSign as DollarSignIcon,
  TrendingUp as TrendingUpIcon,
  Download as DownloadIcon,
  Calendar as CalendarIcon,
  ShoppingBag as ShoppingBagIcon,
  Award as AwardIcon,
} from "lucide-vue-next";
import { apiFetch } from "../../composables/api";

type Earnings = {
  /** Teacher's share of each sale, e.g. 0.8. All amounts below are the teacher's share unless named "gross"/"price". */
  shareRate: number;
  totalEarnings: number;
  grossSales: number;
  thisMonth: number;
  lastMonth: number;
  salesThisMonth: number;
  monthly: { month: string; amount: number; sales: number }[];
  courses: { id: string; title: string; price: number; studentCount: number; grossSales: number; totalEarnings: number; status: string }[];
  transactions: { id: string; courseTitle: string; studentName: string; price: number; amount: number; paidAt: string }[];
};

const data = ref<Earnings | null>(null);
const loading = ref(true);
const loadError = ref("");

onMounted(async () => {
  try {
    const r = await apiFetch("/api/payments/teacher/earnings");
    if (!r.ok) throw new Error(String(r.status));
    data.value = (await r.json()) as Earnings;
  } catch {
    loadError.value = "Could not load your earnings. Please try again later.";
  } finally {
    loading.value = false;
  }
});

function money(n: number) {
  return `$${n.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

function monthLabel(key: string) {
  const [y, m] = key.split("-").map(Number);
  return new Date(y!, m! - 1, 1).toLocaleDateString(undefined, { month: "short" });
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" });
}

/** Month-over-month change, e.g. "+12%"; empty when there is nothing to compare with. */
const monthChange = computed(() => {
  const d = data.value;
  if (!d || d.lastMonth <= 0) return "";
  const pct = Math.round(((d.thisMonth - d.lastMonth) / d.lastMonth) * 100);
  return `${pct >= 0 ? "+" : ""}${pct}%`;
});

const bestCourse = computed(() => {
  const top = data.value?.courses[0];
  return top && top.totalEarnings > 0 ? top : null;
});

const sharePct = computed(() => Math.round((data.value?.shareRate ?? 0.8) * 100));

const stats = computed(() => {
  const d = data.value;
  return [
    { label: `Your Earnings (${sharePct.value}% of ${money(d?.grossSales ?? 0)} sales)`, value: money(d?.totalEarnings ?? 0), change: "", icon: DollarSignIcon },
    { label: "This Month", value: money(d?.thisMonth ?? 0), change: monthChange.value, icon: TrendingUpIcon },
    { label: "Sales This Month", value: String(d?.salesThisMonth ?? 0), change: "", icon: ShoppingBagIcon },
    { label: bestCourse.value ? `Top: ${bestCourse.value.title}` : "Top Course", value: bestCourse.value ? money(bestCourse.value.totalEarnings) : "—", change: "", icon: AwardIcon },
  ];
});

const chartMax = computed(() => Math.max(...(data.value?.monthly.map((m) => m.amount) ?? [0]), 0));

function barHeight(amount: number) {
  if (chartMax.value <= 0 || amount <= 0) return "0%";
  return `${Math.max(4, (amount / chartMax.value) * 100)}%`;
}

function exportCsv() {
  const rows = data.value?.transactions ?? [];
  const esc = (v: string) => `"${v.replace(/"/g, '""')}"`;
  const lines = [
    ["Reference", "Date", "Course", "Student", "Price (USD)", "Your share (USD)"].join(","),
    ...rows.map((t) => [esc(t.id), esc(new Date(t.paidAt).toISOString()), esc(t.courseTitle), esc(t.studentName), t.price.toFixed(2), t.amount.toFixed(2)].join(",")),
  ];
  const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `earnings-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}
</script>

<template>
  <div class="space-y-8">
    <div class="flex items-center justify-between">
      <div>
        <h2 class="text-2xl font-bold text-gray-900">Earnings</h2>
        <p class="text-sm text-gray-500">
          You earn {{ sharePct }}% of every confirmed sale; Rean-ot keeps {{ 100 - sharePct }}%.
          <router-link to="/terms#teacher" class="font-semibold text-blue-600 hover:underline">Teacher Agreement</router-link>
        </p>
      </div>
      <button
        :disabled="!data?.transactions.length"
        @click="exportCsv"
        class="inline-flex items-center px-4 py-2 bg-white border border-gray-300 text-gray-700 font-medium rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
      >
        <DownloadIcon class="w-4 h-4 mr-2" /> Export CSV
      </button>
    </div>

    <div v-if="loading" class="bg-white rounded-xl border border-gray-200 p-10 text-center text-gray-500">Loading earnings…</div>
    <div v-else-if="loadError" class="bg-red-50 rounded-xl border border-red-100 p-6 text-red-700 font-medium">{{ loadError }}</div>

    <template v-else-if="data">
      <!-- Stats -->
      <div class="grid grid-cols-2 lg:grid-cols-4 gap-6">
        <div v-for="(stat, idx) in stats" :key="idx" class="bg-white rounded-xl p-6 border border-gray-200 shadow-sm min-w-0">
          <div class="flex items-center justify-between mb-2">
            <component :is="stat.icon" class="w-5 h-5 text-green-600" />
            <span
              v-if="stat.change"
              class="text-xs font-medium px-2 py-0.5 rounded"
              :class="stat.change.startsWith('-') ? 'text-red-600 bg-red-50' : 'text-green-600 bg-green-50'"
              >{{ stat.change }}</span
            >
          </div>
          <p class="text-2xl font-bold text-gray-900">{{ stat.value }}</p>
          <p class="text-sm text-gray-600 mt-1 truncate" :title="stat.label">{{ stat.label }}</p>
        </div>
      </div>

      <!-- Monthly chart -->
      <div class="bg-white rounded-xl border border-gray-200 p-6">
        <h3 class="text-lg font-bold text-gray-900 mb-4 flex items-center">
          <TrendingUpIcon class="w-5 h-5 mr-2 text-green-600" />Monthly Earnings
        </h3>
        <div class="flex items-end gap-3 sm:gap-6 h-48">
          <div v-for="m in data.monthly" :key="m.month" class="flex-1 h-full flex flex-col items-center justify-end">
            <span class="text-[11px] font-semibold text-gray-700 mb-1 whitespace-nowrap">{{ m.amount > 0 ? money(m.amount) : "" }}</span>
            <div
              class="w-full max-w-14 rounded-t-md bg-green-500 transition-all"
              :style="{ height: barHeight(m.amount) }"
              :title="`${m.sales} sale${m.sales === 1 ? '' : 's'}`"
            ></div>
            <div class="w-full border-t border-gray-200"></div>
            <span class="text-xs text-gray-500 mt-2">{{ monthLabel(m.month) }}</span>
          </div>
        </div>
        <p v-if="chartMax === 0" class="text-sm text-gray-500 text-center mt-4">No sales in the last {{ data.monthly.length }} months yet.</p>
      </div>

      <!-- Per course -->
      <div class="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
        <div class="px-6 py-4 border-b border-gray-200">
          <h3 class="text-lg font-bold text-gray-900">Earnings by Course</h3>
        </div>
        <div class="overflow-x-auto">
          <table class="w-full text-sm">
            <thead class="bg-gray-50 border-b border-gray-200">
              <tr>
                <th class="px-6 py-3 text-left text-xs font-bold text-gray-500 uppercase">Course</th>
                <th class="px-6 py-3 text-right text-xs font-bold text-gray-500 uppercase">Price</th>
                <th class="px-6 py-3 text-right text-xs font-bold text-gray-500 uppercase">Students</th>
                <th class="px-6 py-3 text-right text-xs font-bold text-gray-500 uppercase">Sales</th>
                <th class="px-6 py-3 text-right text-xs font-bold text-gray-500 uppercase">Your Share</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-gray-100">
              <tr v-for="c in data.courses" :key="c.id" class="hover:bg-gray-50">
                <td class="px-6 py-4">
                  <router-link :to="`/teacher/manage-course/${c.id}`" class="font-medium text-gray-900 hover:text-blue-600">{{ c.title }}</router-link>
                  <span v-if="c.status !== 'published'" class="ml-2 text-[10px] font-bold uppercase text-gray-400">{{ c.status }}</span>
                </td>
                <td class="px-6 py-4 text-right text-gray-600">{{ c.price > 0 ? money(c.price) : "Free" }}</td>
                <td class="px-6 py-4 text-right text-gray-600">{{ c.studentCount.toLocaleString() }}</td>
                <td class="px-6 py-4 text-right text-gray-600">{{ money(c.grossSales) }}</td>
                <td class="px-6 py-4 text-right font-bold text-green-600">{{ money(c.totalEarnings) }}</td>
              </tr>
              <tr v-if="!data.courses.length">
                <td colspan="5" class="px-6 py-10 text-center text-gray-500">You haven't created any courses yet.</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <!-- Recent sales -->
      <div class="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
        <div class="px-6 py-4 border-b border-gray-200">
          <h3 class="text-lg font-bold text-gray-900">Recent Sales</h3>
          <p class="text-xs text-gray-500 mt-0.5">Your latest {{ data.transactions.length >= 100 ? "100 " : "" }}confirmed KHQR payments.</p>
        </div>
        <div class="overflow-x-auto">
          <table class="w-full text-sm">
            <thead class="bg-gray-50 border-b border-gray-200">
              <tr>
                <th class="px-6 py-3 text-left text-xs font-bold text-gray-500 uppercase">Course</th>
                <th class="px-6 py-3 text-left text-xs font-bold text-gray-500 uppercase">Student</th>
                <th class="px-6 py-3 text-left text-xs font-bold text-gray-500 uppercase">Date</th>
                <th class="px-6 py-3 text-right text-xs font-bold text-gray-500 uppercase">Price</th>
                <th class="px-6 py-3 text-right text-xs font-bold text-gray-500 uppercase">Your Share</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-gray-100">
              <tr v-for="txn in data.transactions" :key="txn.id" class="hover:bg-gray-50">
                <td class="px-6 py-4">
                  <p class="font-medium text-gray-900">{{ txn.courseTitle }}</p>
                  <p class="text-xs text-gray-500">{{ txn.id }}</p>
                </td>
                <td class="px-6 py-4 text-gray-600">{{ txn.studentName }}</td>
                <td class="px-6 py-4 text-gray-600">
                  <span class="inline-flex items-center whitespace-nowrap"><CalendarIcon class="w-3.5 h-3.5 mr-1.5" />{{ formatDate(txn.paidAt) }}</span>
                </td>
                <td class="px-6 py-4 text-right text-gray-600">{{ money(txn.price) }}</td>
                <td class="px-6 py-4 text-right font-bold text-green-600">+{{ money(txn.amount) }}</td>
              </tr>
              <tr v-if="!data.transactions.length">
                <td colspan="5" class="px-6 py-10 text-center text-gray-500">No sales yet. Paid enrollments will show up here.</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </template>
  </div>
</template>

<script setup lang="ts">
import { computed } from "vue";
import { useRoute, useRouter } from "vue-router";
import { FileText as FileTextIcon } from "lucide-vue-next";
import Header from "../components/Header.vue";
import Footer from "../components/Footer.vue";
import { useLangStore } from "../stores/useLang";

const route = useRoute();
const router = useRouter();
const langStore = useLangStore();
const t = computed(() => langStore.t.terms);

/** /terms#teacher or /terms#students (default). */
const tab = computed<"teacher" | "students">(() => (route.hash === "#teacher" ? "teacher" : "students"));
const sections = computed(() => (tab.value === "teacher" ? t.value.teacherSections : t.value.studentSections));

function selectTab(next: "teacher" | "students") {
  router.replace({ hash: `#${next}` });
}
</script>

<template>
  <div class="min-h-screen bg-gray-50">
    <Header />
    <main class="mx-auto max-w-3xl px-4 py-12">
      <div class="mb-8 flex items-center gap-3">
        <div class="rounded-xl bg-blue-50 p-3 text-blue-600"><FileTextIcon class="h-6 w-6" /></div>
        <div>
          <h1 class="text-3xl font-extrabold text-gray-900">{{ t.pageTitle }}</h1>
          <p class="text-sm text-gray-500">{{ t.lastUpdated }}</p>
        </div>
      </div>
      <p class="mb-6 text-gray-600">{{ t.intro }}</p>

      <div class="mb-6 flex flex-wrap gap-2">
        <button
          v-for="opt in (['students', 'teacher'] as const)"
          :key="opt"
          type="button"
          @click="selectTab(opt)"
          :class="[
            'rounded-lg px-4 py-2 text-sm font-bold transition-colors',
            tab === opt ? 'bg-blue-600 text-white' : 'bg-white text-gray-600 border border-gray-200 hover:bg-gray-100',
          ]"
        >
          {{ opt === "teacher" ? t.teacherTab : t.studentTab }}
        </button>
      </div>

      <article class="space-y-6 rounded-2xl border border-gray-200 bg-white p-8 shadow-sm">
        <h2 class="text-2xl font-bold text-gray-900">{{ tab === "teacher" ? t.teacherTab : t.studentTab }}</h2>
        <section v-for="sec in sections" :key="sec.title">
          <h3 class="mb-2 font-bold text-gray-900">{{ sec.title }}</h3>
          <p v-for="(para, i) in sec.body" :key="i" class="mb-2 leading-relaxed text-gray-600">{{ para }}</p>
        </section>
      </article>
    </main>
    <Footer />
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, watch } from "vue";
import { RouterLink } from "vue-router";
import {
  ArrowLeft,
  Calendar,
  Clock,
  DollarSign,
  Repeat,
  Users,
  Video,
} from "lucide-vue-next";
const isSubmitted = ref(false);
const formData = reactive({
  title: "",
  description: "",
  subject: "",
  date: "",
  time: "",
  duration: "60",
  maxStudents: "30",
  price: "",
  isFree: false,
  isRecurring: false,
  recurringDay: "saturday",
  type: "group" as "group" | "one-on-one",
});

watch(
  () => formData.isFree,
  (v) => {
    if (v) formData.price = "";
  },
);

function handleSubmit(e: Event) {
  e.preventDefault();
  isSubmitted.value = true;
}
</script>

<template>
  <div v-if="isSubmitted" class="mx-auto max-w-2xl py-12 text-center">
    <div
      class="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-full bg-green-100"
    >
      <Video class="h-10 w-10 text-green-600" />
    </div>
    <h2 class="mb-2 text-2xl font-bold text-gray-900">Live Class Scheduled!</h2>
    <p class="mb-6 text-gray-600">
      Your class "{{ formData.title }}" has been scheduled. Students can now
      register.
    </p>
    <div class="mx-auto mb-8 max-w-md rounded-xl bg-gray-50 p-6 text-left">
      <div class="space-y-3 text-sm">
        <div class="flex justify-between">
          <span class="text-gray-600">Date</span>
          <span class="font-medium text-gray-900">{{ formData.date }}</span>
        </div>
        <div class="flex justify-between">
          <span class="text-gray-600">Time</span>
          <span class="font-medium text-gray-900">{{ formData.time }}</span>
        </div>
        <div class="flex justify-between">
          <span class="text-gray-600">Duration</span>
          <span class="font-medium text-gray-900"
            >{{ formData.duration }} min</span
          >
        </div>
        <div class="flex justify-between">
          <span class="text-gray-600">Max Students</span>
          <span class="font-medium text-gray-900">{{
            formData.maxStudents
          }}</span>
        </div>
      </div>
    </div>
    <div class="flex justify-center gap-4">
      <button
        type="button"
        class="rounded-lg bg-emerald-600 px-6 py-3 font-bold text-white transition-colors hover:bg-emerald-700"
        @click="isSubmitted = false"
      >
        Schedule Another
      </button>
      <RouterLink
        to="/teacher/schedule"
        class="rounded-lg border border-gray-300 bg-white px-6 py-3 font-bold text-gray-700 transition-colors hover:bg-gray-50"
      >
        View Schedule
      </RouterLink>
    </div>
  </div>

  <div v-else class="mx-auto max-w-3xl">
    <div class="mb-8">
      <RouterLink
        to="/teacher/schedule"
        class="mb-4 inline-flex items-center text-emerald-600 hover:text-emerald-700"
      >
        <ArrowLeft class="mr-2 h-4 w-4" />
        Back to Schedule
      </RouterLink>
      <h1 class="text-2xl font-bold text-gray-900">Schedule a Live Class</h1>
      <p class="mt-1 text-gray-600">
        Set up a live tutoring session for your students
      </p>
    </div>

    <form class="space-y-8" @submit="handleSubmit">
      <div class="rounded-xl border border-gray-200 bg-white p-6">
        <h2 class="mb-4 text-lg font-bold text-gray-900">Class Type</h2>
        <div class="grid grid-cols-2 gap-4">
          <button
            type="button"
            class="rounded-xl border-2 p-5 text-left transition-all"
            :class="
              formData.type === 'group'
                ? 'border-emerald-600 bg-emerald-50'
                : 'border-gray-200 hover:border-gray-300'
            "
            @click="formData.type = 'group'"
          >
            <Users
              :class="
                formData.type === 'group'
                  ? 'mb-3 h-8 w-8 text-emerald-600'
                  : 'mb-3 h-8 w-8 text-gray-400'
              "
            />
            <h3 class="mb-1 font-bold text-gray-900">Group Class</h3>
            <p class="text-sm text-gray-600">
              Teach multiple students at once. Great for lectures and workshops.
            </p>
          </button>
          <button
            type="button"
            class="rounded-xl border-2 p-5 text-left transition-all"
            :class="
              formData.type === 'one-on-one'
                ? 'border-emerald-600 bg-emerald-50'
                : 'border-gray-200 hover:border-gray-300'
            "
            @click="
              formData.type = 'one-on-one';
              formData.maxStudents = '1';
            "
          >
            <Video
              :class="
                formData.type === 'one-on-one'
                  ? 'mb-3 h-8 w-8 text-emerald-600'
                  : 'mb-3 h-8 w-8 text-gray-400'
              "
            />
            <h3 class="mb-1 font-bold text-gray-900">1-on-1 Tutoring</h3>
            <p class="text-sm text-gray-600">
              Private session with one student. Personalized attention.
            </p>
          </button>
        </div>
      </div>

      <div class="rounded-xl border border-gray-200 bg-white p-6">
        <h2 class="mb-4 text-lg font-bold text-gray-900">Class Details</h2>
        <div class="space-y-5">
          <div>
            <label class="mb-2 block text-sm font-medium text-gray-700">
              Class Title <span class="text-red-500">*</span>
            </label>
            <input
              v-model="formData.title"
              type="text"
              required
              placeholder="e.g., Python for Beginners - Live Workshop"
              class="block w-full rounded-lg border border-gray-300 px-4 py-3 focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>
          <div>
            <label class="mb-2 block text-sm font-medium text-gray-700"
              >Description</label
            >
            <textarea
              v-model="formData.description"
              rows="3"
              placeholder="What will students learn in this session?"
              class="block w-full rounded-lg border border-gray-300 px-4 py-3 focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>
          <div>
            <label class="mb-2 block text-sm font-medium text-gray-700">
              Subject <span class="text-red-500">*</span>
            </label>
            <select
              v-model="formData.subject"
              required
              class="block w-full rounded-lg border border-gray-300 px-4 py-3 focus:outline-none focus:ring-2 focus:ring-emerald-500"
            >
              <option value="">Select subject</option>
              <option value="programming">Programming</option>
              <option value="mathematics">Mathematics</option>
              <option value="languages">Languages</option>
              <option value="design">Design</option>
              <option value="business">Business</option>
              <option value="sciences">Sciences</option>
            </select>
          </div>
        </div>
      </div>

      <div class="rounded-xl border border-gray-200 bg-white p-6">
        <h2 class="mb-4 text-lg font-bold text-gray-900">Schedule</h2>
        <div class="space-y-5">
          <div class="grid gap-5 md:grid-cols-2">
            <div>
              <label class="mb-2 block text-sm font-medium text-gray-700">
                <Calendar class="mb-0.5 mr-1 inline h-4 w-4" /> Date
                <span class="text-red-500">*</span>
              </label>
              <input
                v-model="formData.date"
                type="date"
                required
                class="block w-full rounded-lg border border-gray-300 px-4 py-3 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>
            <div>
              <label class="mb-2 block text-sm font-medium text-gray-700">
                <Clock class="mb-0.5 mr-1 inline h-4 w-4" /> Time
                <span class="text-red-500">*</span>
              </label>
              <input
                v-model="formData.time"
                type="time"
                required
                class="block w-full rounded-lg border border-gray-300 px-4 py-3 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>
          </div>
          <div class="grid gap-5 md:grid-cols-2">
            <div>
              <label class="mb-2 block text-sm font-medium text-gray-700"
                >Duration</label
              >
              <select
                v-model="formData.duration"
                class="block w-full rounded-lg border border-gray-300 px-4 py-3 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              >
                <option value="30">30 minutes</option>
                <option value="45">45 minutes</option>
                <option value="60">1 hour</option>
                <option value="90">1.5 hours</option>
                <option value="120">2 hours</option>
              </select>
            </div>
            <div v-if="formData.type === 'group'">
              <label class="mb-2 block text-sm font-medium text-gray-700"
                >Max Students</label
              >
              <input
                v-model="formData.maxStudents"
                type="number"
                min="2"
                max="100"
                class="block w-full rounded-lg border border-gray-300 px-4 py-3 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>
          </div>
          <div
            class="flex items-center justify-between rounded-lg bg-gray-50 p-4"
          >
            <div class="flex items-center">
              <Repeat class="mr-3 h-5 w-5 text-gray-500" />
              <div>
                <p class="text-sm font-medium text-gray-900">Recurring Class</p>
                <p class="text-xs text-gray-500">
                  Repeat this class every week
                </p>
              </div>
            </div>
            <label class="relative inline-flex cursor-pointer items-center">
              <input
                v-model="formData.isRecurring"
                type="checkbox"
                class="peer sr-only"
              />
              <div
                class="peer h-6 w-11 rounded-full bg-gray-200 after:absolute after:left-[2px] after:top-[2px] after:h-5 after:w-5 after:rounded-full after:border after:border-gray-300 after:bg-white after:transition-all peer-checked:bg-emerald-600 peer-checked:after:translate-x-full peer-focus:ring-4 peer-focus:ring-emerald-300"
              ></div>
            </label>
          </div>
        </div>
      </div>

      <div class="rounded-xl border border-gray-200 bg-white p-6">
        <h2 class="mb-4 text-lg font-bold text-gray-900">Pricing</h2>
        <div class="space-y-4">
          <label class="flex cursor-pointer items-center">
            <input
              v-model="formData.isFree"
              type="checkbox"
              class="h-4 w-4 rounded border-gray-300 text-emerald-600 focus:ring-emerald-500"
            />
            <span class="ml-2 text-sm text-gray-700">This is a free class</span>
          </label>
          <div v-if="!formData.isFree" class="max-w-xs">
            <label class="mb-2 block text-sm font-medium text-gray-700">
              <DollarSign class="mb-0.5 mr-1 inline h-4 w-4" /> Price per
              student
            </label>
            <div class="relative">
              <div
                class="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-4"
              >
                <span class="font-medium text-gray-500">$</span>
              </div>
              <input
                v-model="formData.price"
                type="number"
                min="0"
                step="0.01"
                placeholder="0.00"
                class="block w-full rounded-lg border border-gray-300 py-3 pl-8 pr-4 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>
          </div>
        </div>
      </div>

      <div class="flex justify-end gap-4">
        <RouterLink
          to="/teacher/schedule"
          class="rounded-lg border border-gray-300 px-6 py-3 font-medium text-gray-700 transition-colors hover:bg-gray-50"
        >
          Cancel
        </RouterLink>
        <button
          type="submit"
          class="rounded-lg bg-emerald-600 px-8 py-3 font-bold text-white shadow-md transition-colors hover:bg-emerald-700"
        >
          Schedule Class
        </button>
      </div>
    </form>
  </div>
</template>

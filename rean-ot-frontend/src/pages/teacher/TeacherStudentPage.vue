<script setup lang="ts">
import { Search as SearchIcon } from "lucide-vue-next";
import { ref, computed, onMounted } from "vue";
import { apiFetch } from "../../composables/api";

const search = ref("");

type StudentRow = {
  id: string;
  name: string;
  avatar: string;
  color: string;
  course: string;
  progress: number;
  lastActive: string;
  status: string;
  joined: string;
};

const COLORS = [
  'bg-blue-600', 'bg-green-600', 'bg-purple-600',
  'bg-orange-500', 'bg-teal-600', 'bg-red-500', 'bg-indigo-600',
];

const students = ref<StudentRow[]>([]);
const loading = ref(true);

const filtered = computed(() =>
  students.value.filter(
    (s) =>
      s.name.toLowerCase().includes(search.value.toLowerCase()) ||
      s.course.toLowerCase().includes(search.value.toLowerCase()),
  ),
);

const statusStyle = (status: string) =>
  ({
    active: "bg-green-100 text-green-700",
    inactive: "bg-yellow-100 text-yellow-700",
    completed: "bg-blue-100 text-blue-700",
  })[status] || "";

onMounted(async () => {
  try {
    const r = await apiFetch('/api/courses/my-students');
    if (!r.ok) return;
    const list = await r.json() as Array<{
      id: string;
      name: string;
      course: string;
      progress: number;
      status: string;
      joined: string;
      lastActive: string;
    }>;
    students.value = list.map((s, idx) => ({
      ...s,
      avatar: s.name.charAt(0).toUpperCase(),
      color: COLORS[idx % COLORS.length]!,
    }));
  } catch {
    console.error('Failed to load students');
  } finally {
    loading.value = false;
  }
});

</script>

<template>
  <div class="space-y-6">
    <div class="flex items-center justify-between">
      <h2 class="text-2xl font-bold text-gray-900">My Students</h2>
      <div
        class="flex items-center gap-2 text-sm text-gray-600 bg-white border border-gray-200 rounded-lg px-4 py-2"
      >
        <span class="font-bold text-gray-900">{{ students.length }}</span> total
        students
      </div>
    </div>

    <div class="flex gap-3">
      <div class="relative flex-grow">
        <SearchIcon
          class="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400"
        />
        <input
          v-model="search"
          type="text"
          placeholder="Search students..."
          class="block w-full pl-10 pr-4 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
      </div>
    </div>

    <div v-if="loading" class="py-12 text-center text-gray-500">
      Loading students...
    </div>

    <div v-else-if="!students.length" class="py-12 text-center text-gray-500">
      No students enrolled in your courses yet.
    </div>

    <div
      v-else
      class="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden"
    >
      <div class="overflow-x-auto">
        <table class="w-full text-sm">
          <thead class="bg-gray-50 border-b border-gray-200">
            <tr>
              <th
                class="px-6 py-3 text-left text-xs font-bold text-gray-500 uppercase"
              >
                Student
              </th>
              <th
                class="px-6 py-3 text-left text-xs font-bold text-gray-500 uppercase"
              >
                Course
              </th>
              <th
                class="px-6 py-3 text-left text-xs font-bold text-gray-500 uppercase"
              >
                Progress
              </th>
              <th
                class="px-6 py-3 text-left text-xs font-bold text-gray-500 uppercase"
              >
                Status
              </th>
              <th
                class="px-6 py-3 text-left text-xs font-bold text-gray-500 uppercase"
              >
                Last Active
              </th>
              <th
                class="px-6 py-3 text-left text-xs font-bold text-gray-500 uppercase"
              >
                Actions
              </th>
            </tr>
          </thead>
          <tbody class="divide-y divide-gray-100">
            <tr
              v-for="student in filtered"
              :key="student.id"
              class="hover:bg-gray-50"
            >
              <td class="px-6 py-4">
                <div class="flex items-center">
                  <div
                    :class="[
                      'w-8 h-8 rounded-full flex items-center justify-center text-white font-bold text-sm mr-3',
                      student.color,
                    ]"
                  >
                    {{ student.avatar }}
                  </div>
                  <div>
                    <p class="font-medium text-gray-900">{{ student.name }}</p>
                    <p class="text-xs text-gray-500">
                      Joined {{ student.joined }}
                    </p>
                  </div>
                </div>
              </td>
              <td class="px-6 py-4 text-gray-700">{{ student.course }}</td>
              <td class="px-6 py-4">
                <div class="flex items-center gap-2">
                  <div class="w-20 bg-gray-200 rounded-full h-1.5">
                    <div
                      class="bg-blue-600 h-1.5 rounded-full"
                      :style="{ width: `${student.progress}%` }"
                    ></div>
                  </div>
                  <span class="text-xs font-medium text-gray-700"
                    >{{ student.progress }}%</span
                  >
                </div>
              </td>
              <td class="px-6 py-4">
                <span
                  :class="[
                    'text-xs font-bold px-2.5 py-0.5 rounded-full capitalize',
                    statusStyle(student.status),
                  ]"
                  >{{ student.status }}</span
                >
              </td>
              <td class="px-6 py-4 text-gray-500 text-xs">
                {{ student.lastActive }}
              </td>
              <td class="px-6 py-4">
                <button
                  class="text-xs text-blue-600 hover:text-blue-700 font-medium"
                >
                  Message
                </button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  </div>
</template>

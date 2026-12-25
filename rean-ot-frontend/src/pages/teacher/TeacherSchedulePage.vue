<script setup lang="ts">
import {
  Plus as PlusIcon,
  Calendar as CalendarIcon,
  Clock as ClockIcon,
  Users as UsersIcon,
  Video as VideoIcon,
} from "lucide-vue-next";

const sessions = [
  {
    id: "1",
    title: "Live Q&A: Vue.js Best Practices",
    type: "Group",
    date: "Today",
    time: "7:00 PM",
    duration: "1 hour",
    enrolled: 24,
    status: "upcoming",
  },
  {
    id: "2",
    title: "1-on-1: Calculus Tutoring",
    type: "1-on-1",
    date: "Tomorrow",
    time: "3:00 PM",
    duration: "1 hour",
    enrolled: 1,
    student: "Sokha M.",
    status: "upcoming",
  },
  {
    id: "3",
    title: "Python Workshop: Data Visualization",
    type: "Group",
    date: "Fri, May 2",
    time: "6:30 PM",
    duration: "1.5 hours",
    enrolled: 18,
    status: "upcoming",
  },
  {
    id: "4",
    title: "Vue.js Intro Live Session",
    type: "Group",
    date: "Apr 20, 2026",
    time: "7:00 PM",
    duration: "1 hour",
    enrolled: 32,
    status: "completed",
  },
];
</script>

<template>
  <div class="space-y-6">
    <div class="flex items-center justify-between">
      <h2 class="text-2xl font-bold text-gray-900">Schedule</h2>
      <router-link
        to="/teacher/schedule/new"
        class="inline-flex items-center px-4 py-2 bg-emerald-600 text-white font-bold rounded-lg hover:bg-emerald-700"
      >
        <PlusIcon class="w-4 h-4 mr-2" /> Schedule Session
      </router-link>
    </div>

    <!-- Upcoming Sessions -->
    <div>
      <h3 class="text-lg font-bold text-gray-900 mb-4">Upcoming Sessions</h3>
      <div class="space-y-4">
        <div
          v-for="session in sessions.filter((s) => s.status === 'upcoming')"
          :key="session.id"
          class="bg-white rounded-xl border border-gray-200 shadow-sm p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4"
        >
          <div class="flex items-start gap-4">
            <div
              class="w-12 h-12 bg-emerald-100 rounded-xl flex items-center justify-center flex-shrink-0"
            >
              <VideoIcon class="w-6 h-6 text-emerald-600" />
            </div>
            <div>
              <div class="flex items-center gap-2 mb-1">
                <h3 class="font-bold text-gray-900">{{ session.title }}</h3>
                <span
                  class="text-xs bg-blue-100 text-blue-700 px-2 py-0.5 rounded font-medium"
                  >{{ session.type }}</span
                >
              </div>
              <div class="flex items-center gap-4 text-xs text-gray-600">
                <span class="flex items-center"
                  ><CalendarIcon class="w-3.5 h-3.5 mr-1" />{{
                    session.date
                  }}</span
                >
                <span class="flex items-center"
                  ><ClockIcon class="w-3.5 h-3.5 mr-1" />{{ session.time }} ({{
                    session.duration
                  }})</span
                >
                <span class="flex items-center"
                  ><UsersIcon class="w-3.5 h-3.5 mr-1" />{{ session.enrolled }}
                  {{
                    session.type === "1-on-1" ? session.student : "students"
                  }}</span
                >
              </div>
            </div>
          </div>
          <div class="flex gap-2 flex-shrink-0">
            <button
              class="px-4 py-2 bg-emerald-600 text-white text-sm font-medium rounded-lg hover:bg-emerald-700"
            >
              Start Session
            </button>
            <button
              class="px-4 py-2 bg-white border border-gray-300 text-gray-700 text-sm font-medium rounded-lg hover:bg-gray-50"
            >
              Edit
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- Past Sessions -->
    <div>
      <h3 class="text-lg font-bold text-gray-900 mb-4">Past Sessions</h3>
      <div class="space-y-4">
        <div
          v-for="session in sessions.filter((s) => s.status === 'completed')"
          :key="session.id"
          class="bg-white rounded-xl border border-gray-200 p-5 flex items-center justify-between opacity-75"
        >
          <div class="flex items-start gap-4">
            <div
              class="w-12 h-12 bg-gray-100 rounded-xl flex items-center justify-center flex-shrink-0"
            >
              <VideoIcon class="w-6 h-6 text-gray-400" />
            </div>
            <div>
              <h3 class="font-bold text-gray-900">{{ session.title }}</h3>
              <div class="flex items-center gap-4 text-xs text-gray-500">
                <span>{{ session.date }}</span>
                <span>{{ session.enrolled }} attended</span>
              </div>
            </div>
          </div>
          <span
            class="text-xs font-medium text-gray-500 bg-gray-100 px-2.5 py-1 rounded-full"
            >Completed</span
          >
        </div>
      </div>
    </div>
  </div>
</template>

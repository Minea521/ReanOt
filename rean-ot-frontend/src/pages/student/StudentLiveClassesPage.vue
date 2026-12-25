<script setup lang="ts">
import { ref } from 'vue';
import { Video as VideoIcon, Calendar as CalendarIcon, Users as UsersIcon, Clock as ClockIcon } from 'lucide-vue-next';

const filter = ref<'upcoming' | 'past'>('upcoming');

const liveClasses = [
  { id: '1', title: 'Live Q&A: Vue.js Best Practices', teacher: 'Chan Dara', date: 'Today', time: '7:00 PM', duration: '1 hour', enrolled: 24, status: 'upcoming', gradient: 'from-emerald-400 to-teal-600' },
  { id: '2', title: 'Python Workshop: Data Visualization', teacher: 'Lim Vanna', date: 'Tomorrow', time: '6:30 PM', duration: '1.5 hours', enrolled: 18, status: 'upcoming', gradient: 'from-blue-500 to-cyan-600' },
  { id: '3', title: 'IELTS Speaking Practice Session', teacher: 'Sok Sreymom', date: 'Jan 28, 2026', time: '5:00 PM', duration: '1 hour', enrolled: 15, status: 'past', gradient: 'from-purple-400 to-violet-600' }
];

const filtered = () => liveClasses.filter(c => c.status === filter.value);
</script>

<template>
  <div class="space-y-6">
    <div class="flex items-center justify-between">
      <h2 class="text-2xl font-bold text-gray-900">My Live Classes</h2>
      <div class="flex gap-2">
        <button @click="filter = 'upcoming'" :class="['px-4 py-2 rounded-lg font-medium text-sm transition-colors', filter === 'upcoming' ? 'bg-blue-600 text-white' : 'bg-white border border-gray-300 text-gray-700']">Upcoming</button>
        <button @click="filter = 'past'" :class="['px-4 py-2 rounded-lg font-medium text-sm transition-colors', filter === 'past' ? 'bg-blue-600 text-white' : 'bg-white border border-gray-300 text-gray-700']">Past</button>
      </div>
    </div>

    <div v-if="filtered().length === 0" class="bg-white rounded-xl border border-gray-200 p-12 text-center">
      <VideoIcon class="w-16 h-16 text-gray-300 mx-auto mb-4" />
      <h3 class="text-xl font-bold text-gray-900 mb-2">No {{ filter }} live classes</h3>
      <p class="text-gray-600">Browse courses to find upcoming live sessions.</p>
    </div>

    <div v-else class="grid md:grid-cols-2 gap-6">
      <div v-for="cls in filtered()" :key="cls.id" class="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
        <div :class="`h-28 bg-gradient-to-br ${cls.gradient} flex items-center justify-center`">
          <VideoIcon class="w-12 h-12 text-white/80" />
        </div>
        <div class="p-5">
          <h3 class="font-bold text-gray-900 mb-1">{{ cls.title }}</h3>
          <p class="text-sm text-gray-600 mb-3">by {{ cls.teacher }}</p>
          <div class="grid grid-cols-3 gap-3 mb-4 text-xs text-gray-600">
            <div class="flex items-center"><CalendarIcon class="w-3.5 h-3.5 mr-1" />{{ cls.date }}</div>
            <div class="flex items-center"><ClockIcon class="w-3.5 h-3.5 mr-1" />{{ cls.time }}</div>
            <div class="flex items-center"><UsersIcon class="w-3.5 h-3.5 mr-1" />{{ cls.enrolled }}</div>
          </div>
          <button v-if="cls.status === 'upcoming'" class="w-full py-2.5 bg-blue-600 text-white font-medium rounded-lg hover:bg-blue-700 transition-colors">Join Session</button>
          <button v-else class="w-full py-2.5 bg-gray-100 text-gray-500 font-medium rounded-lg cursor-not-allowed">Session Ended</button>
        </div>
      </div>
    </div>
  </div>
</template>

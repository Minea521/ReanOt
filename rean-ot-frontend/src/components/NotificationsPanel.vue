<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted } from 'vue';
import { Bell as BellIcon } from 'lucide-vue-next';

interface Notification {
  id: string;
  type: 'enrollment' | 'message' | 'update';
  title: string;
  message: string;
  time: string;
  read: boolean;
}

const isOpen = ref(false);
const panelRef = ref<HTMLDivElement | null>(null);

const notifications = ref<Notification[]>([
  { id: '1', type: 'enrollment', title: 'New enrollment', message: 'You successfully enrolled in "Intro to Vue.js"', time: '2 hours ago', read: false },
  { id: '2', type: 'message', title: 'New message', message: 'Chan Dara replied to your question', time: '5 hours ago', read: false },
  { id: '3', type: 'update', title: 'Course update', message: 'New lesson added to "Python for Data Science"', time: '1 day ago', read: true }
]);

const unreadCount = computed(() => notifications.value.filter(n => !n.read).length);

const markAsRead = (id: string) => {
  const n = notifications.value.find(n => n.id === id);
  if (n) n.read = true;
};

const markAllAsRead = () => {
  notifications.value.forEach(n => (n.read = true));
};

const handleClickOutside = (event: MouseEvent) => {
  if (panelRef.value && !panelRef.value.contains(event.target as Node)) {
    isOpen.value = false;
  }
};

onMounted(() => document.addEventListener('mousedown', handleClickOutside));
onUnmounted(() => document.removeEventListener('mousedown', handleClickOutside));
</script>

<template>
  <div class="relative" ref="panelRef">
    <button @click="isOpen = !isOpen" class="relative p-2 text-gray-700 hover:bg-gray-100 rounded-lg transition-colors">
      <BellIcon class="w-6 h-6" />
      <span v-if="unreadCount > 0" class="absolute top-0 right-0 w-5 h-5 bg-red-600 text-white text-xs font-bold rounded-full flex items-center justify-center">
        {{ unreadCount }}
      </span>
    </button>

    <div v-if="isOpen" class="absolute right-0 mt-2 w-96 bg-white rounded-xl shadow-xl border border-gray-200 z-50 max-h-[32rem] overflow-hidden flex flex-col">
      <!-- Header -->
      <div class="px-4 py-3 border-b border-gray-200 flex items-center justify-between">
        <h3 class="font-bold text-gray-900">Notifications</h3>
        <button v-if="unreadCount > 0" @click="markAllAsRead" class="text-xs text-blue-600 hover:text-blue-700 font-medium">
          Mark all as read
        </button>
      </div>

      <!-- List -->
      <div class="overflow-y-auto flex-grow">
        <div v-if="notifications.length === 0" class="p-8 text-center">
          <BellIcon class="w-12 h-12 text-gray-300 mx-auto mb-3" />
          <p class="text-gray-600 text-sm">No notifications yet</p>
        </div>
        <div v-else class="divide-y divide-gray-100">
          <div
            v-for="n in notifications" :key="n.id"
            :class="['p-4 hover:bg-gray-50 transition-colors cursor-pointer', !n.read ? 'bg-blue-50' : '']"
            @click="markAsRead(n.id)"
          >
            <div class="flex items-start justify-between mb-1">
              <h4 class="font-medium text-gray-900 text-sm">{{ n.title }}</h4>
              <div v-if="!n.read" class="w-2 h-2 bg-blue-600 rounded-full flex-shrink-0 mt-1"></div>
            </div>
            <p class="text-sm text-gray-600 mb-1">{{ n.message }}</p>
            <p class="text-xs text-gray-500">{{ n.time }}</p>
          </div>
        </div>
      </div>

      <!-- Footer -->
      <div v-if="notifications.length > 0" class="px-4 py-3 border-t border-gray-200 text-center">
        <button class="text-sm text-blue-600 hover:text-blue-700 font-medium">View all notifications</button>
      </div>
    </div>
  </div>
</template>

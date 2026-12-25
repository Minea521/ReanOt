<script setup lang="ts">
import { ref } from 'vue';
import {
  PlayCircle as PlayCircleIcon,
  Lock as LockIcon,
  ChevronDown as ChevronDownIcon,
  ChevronUp as ChevronUpIcon,
  FileText as FileTextIcon,
  HelpCircle as HelpCircleIcon,
} from 'lucide-vue-next';

interface Props {
  title: string;
  duration: string;
  isLocked?: boolean;
  /** Lesson is in the free Module 0 (and the viewer isn't enrolled). */
  isFree?: boolean;
  description?: string;
  hasVideo?: boolean;
  hasPdf?: boolean;
  hasQuiz?: boolean;
}

withDefaults(defineProps<Props>(), {
  isLocked: true,
  isFree: false,
});

const emit = defineEmits<{ previewLesson: [] }>();

const isExpanded = ref(false);

const handlePreview = (e: Event) => {
  e.stopPropagation();
  emit('previewLesson');
};
</script>

<template>
  <div class="border border-gray-200 rounded-lg mb-3 overflow-hidden bg-white">
    <div
      :class="[
        'flex items-center justify-between p-4 cursor-pointer hover:bg-gray-50 transition-colors',
        isExpanded ? 'bg-gray-50 border-b border-gray-200' : ''
      ]"
      @click="isExpanded = !isExpanded"
    >
      <div class="flex items-center space-x-4">
        <div
          :class="[
            'flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center',
            !hasVideo && !hasPdf && hasQuiz ? 'bg-amber-100 text-amber-600' : 'bg-blue-100 text-blue-600'
          ]"
        >
          <PlayCircleIcon v-if="hasVideo" class="w-4 h-4" />
          <FileTextIcon v-else-if="hasPdf" class="w-4 h-4" />
          <HelpCircleIcon v-else-if="hasQuiz" class="w-4 h-4" />
          <FileTextIcon v-else class="w-4 h-4" />
        </div>
        <div>
          <h4 class="font-medium text-gray-900">{{ title }}</h4>
          <div class="flex items-center text-xs text-gray-500 mt-1 space-x-3">
            <span class="flex items-center">
              <PlayCircleIcon v-if="isFree" class="w-3.5 h-3.5 mr-1 text-blue-500" />
              <LockIcon v-else-if="isLocked" class="w-3.5 h-3.5 mr-1 text-gray-400" />
              <PlayCircleIcon v-else class="w-3.5 h-3.5 mr-1 text-green-500" />
              {{ duration }}
            </span>
            <span v-if="hasPdf">PDF</span>
            <span v-if="hasQuiz" class="text-amber-600">Quiz</span>
            <span v-if="isFree" class="text-blue-600 font-medium bg-blue-50 px-2 py-0.5 rounded-full">
              Preview
            </span>
          </div>
        </div>
      </div>

      <div class="text-gray-400">
        <template v-if="description || isFree">
          <ChevronUpIcon v-if="isExpanded" class="w-5 h-5" />
          <ChevronDownIcon v-else class="w-5 h-5" />
        </template>
      </div>
    </div>

    <div v-if="isExpanded && (description || isFree)" class="p-4 bg-white text-sm text-gray-600 border-t border-gray-100">
      <p v-if="description">{{ description }}</p>
      <button
        v-if="isFree"
        @click="handlePreview"
        class="mt-3 text-blue-600 font-medium text-sm hover:text-blue-700 flex items-center"
      >
        <PlayCircleIcon class="w-4 h-4 mr-1.5" />
        Watch Preview
      </button>
    </div>
  </div>
</template>

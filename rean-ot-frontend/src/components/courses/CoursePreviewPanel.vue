<script setup lang="ts">
import { ref, watch, nextTick } from "vue";
import { PlayCircle } from "lucide-vue-next";

const props = defineProps<{
  gradient: string;
  streamSrc: string | null;
  showVideo: boolean;
  busy: boolean;
  error: boolean;
  previewAvailable: boolean;
  hasThumbnailImage?: boolean;
  thumbnailUrlSrc?: string;
}>();

const emit = defineEmits<{ play: []; loadError: [] }>();

const playbackWaiting = ref(false);
const videoRef = ref<HTMLVideoElement | null>(null);

watch(
  () => props.showVideo,
  async (playing) => {
    if (!playing) {
      playbackWaiting.value = false;
      videoRef.value?.pause();
      return;
    }
    
    playbackWaiting.value = true;
    await nextTick();
    try {
      if (videoRef.value) {
        videoRef.value.load();
        // Force the video element to play immediately on the single click event loop
        const playPromise = videoRef.value.play();
        if (playPromise !== undefined) {
          playPromise
            .then(() => {
              playbackWaiting.value = false;
            })
            .catch(() => {
              playbackWaiting.value = false;
            });
        }
      }
    } catch {
      playbackWaiting.value = false;
    }
  },
);

function onPanelWaiting() {
  if (props.showVideo) playbackWaiting.value = true;
}

function onPanelPlaying() {
  if (props.showVideo) playbackWaiting.value = false;
}
</script>

<template>
  <div class="relative aspect-video overflow-hidden rounded-xl border border-gray-700 bg-black shadow-lg">
    
    <!-- Case A: No preview video available -> fallback to custom thumbnail or gradient layout -->
    <template v-if="!previewAvailable">
      <div :class="`absolute inset-0 bg-gradient-to-br ${gradient} opacity-80`" />
      <img
        v-if="hasThumbnailImage && thumbnailUrlSrc"
        :src="thumbnailUrlSrc"
        class="absolute inset-0 h-full w-full object-cover opacity-90"
        alt="Course view cover"
      />
    </template>

    <!-- Case B: Preview video exists -->
    <template v-else>
      <!-- The Video Element remains hidden via CSS conditional layout until clicked, 
           preventing background resource pre-firing -->
      <video
        v-if="showVideo"
        ref="videoRef"
        :src="streamSrc || ''"
        controls
        playsinline
        preload="auto"
        class="absolute inset-0 z-[1] h-full w-full bg-black object-contain"
        @waiting="onPanelWaiting"
        @playing="onPanelPlaying"
        @error="emit('loadError')"
      />

      <!-- Before play state: Matches your reference design image completely -->
      <template v-else>
        <!-- Static background layer using thumbnail image or color gradient blueprint -->
        <div
          :class="[
            'absolute inset-0 bg-gradient-to-br',
            gradient,
            hasThumbnailImage ? 'opacity-0' : 'opacity-100',
          ]"
        />
        <img
          v-if="hasThumbnailImage && thumbnailUrlSrc"
          :src="thumbnailUrlSrc"
          class="absolute inset-0 h-full w-full object-cover"
          alt="Preview poster frame"
        />

        <!-- Dark backdrop layout matching the UI mock -->
        <div class="absolute inset-0 z-[2] flex flex-col items-center justify-center bg-gradient-to-t from-black/60 via-black/20 to-black/10">
          <button
            type="button"
            class="flex h-20 w-20 items-center justify-center rounded-full bg-white/20 backdrop-blur-md transition-all hover:scale-105 hover:bg-white/30 active:scale-95 disabled:cursor-wait"
            :disabled="busy"
            aria-label="Play course preview"
            @click="emit('play')"
          >
            <!-- Customized matching color theme icon element wrapper -->
            <PlayCircle class="h-14 w-14 text-white drop-shadow-lg" />
          </button>
          
          <div class="absolute bottom-6 left-0 right-0 text-center text-lg font-bold text-white tracking-wide drop-shadow-md">
            Preview this course
          </div>
        </div>
      </template>
    </template>

    <!-- Loading feedback indicator container state -->
    <div v-if="busy || playbackWaiting" class="absolute bottom-16 left-0 right-0 z-[3] text-center text-sm font-medium text-white drop-shadow-md">
      Loading preview…
    </div>
    <div v-if="error && !busy && !playbackWaiting" class="absolute bottom-16 left-0 right-0 z-[3] px-4 text-center text-sm font-medium text-amber-200 drop-shadow-md">
      Preview rendering issue occurred.
    </div>
  </div>
</template>
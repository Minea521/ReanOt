<script setup lang="ts">
/**
 * Cloudflare Turnstile ("I am not a robot"). Emits a one-time token via v-model.
 * Renders nothing when VITE_TURNSTILE_SITE_KEY isn't set (the backend then doesn't require it either,
 * as long as TURNSTILE_SECRET_KEY is also unset).
 * Tokens are single-use: call reset() after a submit fails so the user gets a fresh one.
 */
import { onBeforeUnmount, onMounted, ref } from "vue";

declare global {
  interface Window {
    turnstile?: {
      render: (el: HTMLElement, opts: Record<string, unknown>) => string;
      reset: (id?: string) => void;
      remove: (id: string) => void;
    };
  }
}

const SITE_KEY = (import.meta.env.VITE_TURNSTILE_SITE_KEY as string | undefined)?.trim() || "";
const SCRIPT_URL = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";

const token = defineModel<string>({ default: "" });
const el = ref<HTMLElement | null>(null);
const loadError = ref(false);
let widgetId: string | null = null;

let scriptPromise: Promise<void> | null = null;
function loadScript(): Promise<void> {
  if (window.turnstile) return Promise.resolve();
  scriptPromise ??= new Promise<void>((resolve, reject) => {
    const s = document.createElement("script");
    s.src = SCRIPT_URL;
    s.async = true;
    s.onload = () => resolve();
    s.onerror = () => {
      scriptPromise = null;
      reject(new Error("Turnstile failed to load"));
    };
    document.head.appendChild(s);
  });
  return scriptPromise;
}

onMounted(async () => {
  if (!SITE_KEY || !el.value) return;
  try {
    await loadScript();
    widgetId = window.turnstile!.render(el.value, {
      sitekey: SITE_KEY,
      callback: (t: string) => (token.value = t),
      "expired-callback": () => (token.value = ""),
      "error-callback": () => (token.value = ""),
    });
  } catch {
    loadError.value = true;
  }
});

onBeforeUnmount(() => {
  if (widgetId && window.turnstile) window.turnstile.remove(widgetId);
});

function reset() {
  token.value = "";
  if (widgetId && window.turnstile) window.turnstile.reset(widgetId);
}

defineExpose({ reset, enabled: Boolean(SITE_KEY) });
</script>

<template>
  <div v-if="SITE_KEY" class="flex flex-col items-center">
    <div ref="el" />
    <p v-if="loadError" class="mt-1 text-xs text-red-600">
      Could not load the "I am not a robot" check. Please check your connection and reload the page.
    </p>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, onUnmounted } from "vue";
import { useRouter, useRoute } from "vue-router";
import { Mail, ArrowLeft } from "lucide-vue-next";
import { useAuth } from "../composables/useAuth";
import { useLangStore } from "../stores/useLang";
import TurnstileWidget from "../components/TurnstileWidget.vue";

const router = useRouter();
const route = useRoute();
const langStore = useLangStore();
const { verifyEmail, resendVerification } = useAuth();

const email = ref((route.query.email as string) || "");
const code = ref("");
const loading = ref(false);
const resending = ref(false);
const codeSent = ref(false);
const error = ref("");
const success = ref("");
const timer = ref(0);
let interval: any;
const turnstileToken = ref("");
const turnstile = ref<InstanceType<typeof TurnstileWidget> | null>(null);
const needsToken = () => Boolean(turnstile.value?.enabled && !turnstileToken.value);

const startTimer = () => {
  timer.value = 60;
  if (interval) clearInterval(interval);
  interval = setInterval(() => {
    if (timer.value > 0) timer.value--;
    else clearInterval(interval);
  }, 1000);
};

onMounted(() => {
  if (!email.value) {
    router.push("/signup");
    return;
  }
});

onUnmounted(() => {
  if (interval) clearInterval(interval);
});

const handleVerify = async () => {
  if (code.value.length !== 6) {
    error.value = langStore.t.verifyPage?.enterCode || "Please enter the 6-digit code.";
    return;
  }
  error.value = "";
  success.value = "";
  loading.value = true;
  try {
    await verifyEmail(email.value, code.value);
    success.value = langStore.t.verifyPage?.successMsg || "Email verified successfully! Redirecting...";
    setTimeout(() => router.push("/"), 1500);
  } catch (e) {
    const errMsg = e instanceof Error ? e.message : String(e);
    
    if (errMsg.includes('Invalid or expired verification')) {
      error.value = langStore.t.verifyPage?.invalidOrExpired || "Invalid or expired verification code.";
    } else {
      error.value = errMsg || (langStore.t.verifyPage?.failMsg || "Verification failed");
    }
  } finally {
    loading.value = false;
  }
};

const handleResend = async () => {
  if (timer.value > 0) return;
  resending.value = true;
  error.value = "";
  success.value = "";
  try {
    await resendVerification(email.value, turnstileToken.value || undefined);
    success.value = codeSent.value 
      ? (langStore.t.verifyPage?.codeResent || "Verification code resent!") 
      : (langStore.t.verifyPage?.codeSent || "Verification code sent!");
    codeSent.value = true;
    startTimer();
  } catch (e) {
    const msg = e instanceof Error ? e.message : "";
    // Show the backend's reason for rate limits / robot check; generic text otherwise.
    error.value = /wait a minute|not a robot|too many/i.test(msg) ? msg : langStore.t.verifyPage?.sendFail || "Failed to send code";
  } finally {
    // Turnstile tokens are single-use.
    turnstile.value?.reset();
    resending.value = false;
  }
};
</script>

<template>
  <div class="flex flex-1 items-center justify-center bg-[#f0f4f8] px-4 py-[60px] min-h-screen">
    <div class="w-full max-w-[400px] bg-white rounded-[16px] p-10 shadow-[0_4px_24px_rgba(0,0,0,0.08)]">
      
      <!-- Brand Header -->
      <div class="flex items-center justify-center gap-2.5 mb-8">
        <div class="w-[42px] h-[42px] bg-[#2563eb] rounded-[10px] flex items-center justify-center group cursor-pointer" @click="router.push('/')">
          <img src="/logo.png" alt="Logo" class="h-10 w-auto transition-transform group-hover:scale-105" />
        </div>
        <span class="text-[20px] font-bold text-[#0d1b2e] cursor-pointer" @click="router.push('/')">រៀនអត់?</span>
      </div>

      <div class="mb-6 text-center">
        <div class="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-blue-50">
          <Mail class="h-6 w-6 text-[#2563eb]" />
        </div>
        <h2 class="text-[22px] font-bold text-[#0d1b2e] mb-1.5">
          {{ langStore.t.verifyPage?.title || 'Email Verification' }}
        </h2>
        <p class="text-[14px] text-[#6b7280]">
          {{ langStore.t.verifyPage?.accountLabel || 'Account:' }} <span class="font-semibold text-[#111827]">{{ email }}</span>
        </p>
      </div>

      <div v-if="!codeSent" class="space-y-6">
        <p class="text-center text-[13px] text-[#6b7280]">
          {{ langStore.t.verifyPage?.clickToReceive || 'Click the button below to receive your 6-digit verification code.' }}
        </p>
        <p v-if="error" class="text-center text-[13px] font-medium text-[#b91c1c] p-2 bg-red-50 rounded-[6px] border border-red-100">{{ error }}</p>
        <button
          @click="handleResend"
          :disabled="resending || needsToken()"
          class="w-full h-[44px] bg-[#2563eb] hover:bg-[#1d4ed8] text-white text-[15px] font-semibold rounded-[8px] transition-colors disabled:opacity-50"
        >
          {{ resending ? (langStore.t.verifyPage?.sending || 'Sending...') : (langStore.t.verifyPage?.sendCodeButton || 'Send Verification Code') }}
        </button>
      </div>

      <form v-else @submit.prevent="handleVerify" class="space-y-5">
        <div>
          <input
            v-model="code"
            type="text"
            name="one-time-code"
            autocomplete="one-time-code"
            inputmode="numeric"
            pattern="[0-9]*"
            maxlength="6"
            placeholder="000000"
            class="w-full text-center text-3xl font-bold tracking-[0.75em] h-[56px] rounded-[8px] border border-[#d1d5db] focus:border-[#2563eb] focus:ring-2 focus:ring-[#2563eb]/10 outline-none transition-all text-[#111827]"
            @input="code = code.replace(/\D/g, '')"
          />
        </div>

        <div v-if="error || success" class="text-center">
          <p v-if="error" class="text-[13px] font-medium text-[#b91c1c] p-2 bg-red-50 rounded-[6px] border border-red-100">{{ error }}</p>
          <p v-if="success" class="text-[13px] font-medium text-[#15803d] p-2 bg-green-50 rounded-[6px] border border-green-100">{{ success }}</p>
        </div>

        <button
          type="submit"
          :disabled="loading || code.length !== 6"
          class="w-full h-[44px] bg-[#2563eb] hover:bg-[#1d4ed8] text-white text-[15px] font-semibold rounded-[8px] transition-colors disabled:opacity-50"
        >
          {{ loading ? (langStore.t.verifyPage?.verifying || 'Verifying...') : (langStore.t.verifyPage?.verifyButton || 'Verify Email') }}
        </button>

        <div class="mt-6 text-center">
          <p class="text-[13px] text-[#6b7280]">
            {{ langStore.t.verifyPage?.didNotReceive || "Didn't receive the code?" }}
            <button
              type="button"
              @click="handleResend"
              :disabled="timer > 0 || resending || needsToken()"
              class="font-medium text-[#2563eb] hover:underline disabled:text-[#9ca3af] disabled:no-underline ml-1"
            >
              {{ 
                resending 
                  ? (langStore.t.verifyPage?.resending || 'Resending...') 
                  : timer > 0 
                    ? `${langStore.t.verifyPage?.resendIn || 'Resend in'} ${timer}s` 
                    : (langStore.t.verifyPage?.resendNow || 'Resend now') 
              }}
            </button>
          </p>
        </div>
      </form>

      <!-- One "not a robot" check for both Send and Resend -->
      <div class="mt-5">
        <TurnstileWidget ref="turnstile" v-model="turnstileToken" />
      </div>

      <div class="mt-6 text-center pt-2">
        <router-link to="/signup" class="inline-flex items-center text-[13px] font-medium text-[#6b7280] hover:text-[#374151] transition-colors">
          <ArrowLeft class="mr-1.5 h-4 w-4" />
          {{ langStore.t.verifyPage?.useDifferentEmail || 'Use a different email' }}
        </router-link>
      </div>

    </div>
  </div>
</template>
<script setup lang="ts">
import { ref } from "vue";
import { useRouter } from "vue-router";
import { ArrowLeft, CheckCircle, GraduationCap, Mail, Lock, Eye, EyeOff } from "lucide-vue-next";
import { useAuth } from "../composables/useAuth";
import TurnstileWidget from "../components/TurnstileWidget.vue";

const router = useRouter();
const { forgotPassword, resetPassword } = useAuth();

const email = ref("");
const code = ref("");
const newPassword = ref("");
const confirmPassword = ref("");
const isSubmitted = ref(false);
const loading = ref(false);
const error = ref("");
const success = ref("");
const showPassword = ref(false);
const turnstileToken = ref("");
const turnstile = ref<InstanceType<typeof TurnstileWidget> | null>(null);

const handleRequestReset = async () => {
  error.value = "";
  if (!email.value) {
    error.value = "Email is required";
    return;
  }
  if (!/\S+@\S+\.\S+/.test(email.value)) {
    error.value = "Please enter a valid email";
    return;
  }
  
  loading.value = true;
  try {
    await forgotPassword(email.value.trim(), turnstileToken.value || undefined);
    isSubmitted.value = true;
  } catch (e) {
    turnstile.value?.reset();
    error.value = e instanceof Error ? e.message : "Failed to send reset code. Please try again.";
  } finally {
    loading.value = false;
  }
};

const handleResetSubmit = async () => {
  error.value = "";
  if (code.value.length !== 6) {
    error.value = "Please enter the 6-digit code";
    return;
  }
  if (newPassword.value.length < 8) {
    error.value = "Password must be at least 8 characters";
    return;
  }
  if (newPassword.value !== confirmPassword.value) {
    error.value = "Passwords do not match";
    return;
  }

  loading.value = true;
  try {
    await resetPassword(email.value.trim(), code.value, newPassword.value);
    success.value = "Password reset successful! Redirecting to login...";
    setTimeout(() => router.push("/login"), 2000);
  } catch (e) {
    error.value = e instanceof Error ? e.message : "Failed to reset password";
  } finally {
    loading.value = false;
  }
};
</script>
<template>
  <div class="flex min-h-screen items-center justify-center bg-gradient-to-br from-blue-50 via-white to-indigo-50 px-4 py-12">
    <div class="w-full max-w-md">
      <div class="mb-8 text-center"><router-link to="/" class="inline-flex items-center space-x-2"><div class="rounded-lg bg-blue-600 p-2"><GraduationCap class="h-8 w-8 text-white" /></div><span class="text-3xl font-bold text-gray-900">រៀនអត់?</span></router-link></div>
      
      <div class="rounded-2xl border border-gray-100 bg-white p-8 shadow-xl">
        <!-- Step 1: Request Reset Code -->
        <div v-if="!isSubmitted">
          <h2 class="mb-2 text-2xl font-bold text-gray-900">Forgot your password?</h2>
          <p class="mb-6 text-gray-600">Enter your email and we'll send you a reset code.</p>
          <form class="space-y-6" @submit.prevent="handleRequestReset">
            <div class="relative">
              <Mail class="pointer-events-none absolute left-3 top-3.5 h-5 w-5 text-gray-400" />
              <input v-model="email" type="email" name="email" autocomplete="email" class="w-full rounded-lg border border-gray-300 py-3 pl-10 pr-3 outline-none focus:ring-2 focus:ring-blue-100" placeholder="you@example.com" />
            </div>
            <TurnstileWidget ref="turnstile" v-model="turnstileToken" />
            <p v-if="error" class="text-sm text-red-600">{{ error }}</p>
            <button class="w-full rounded-lg bg-blue-600 py-3 font-bold text-white transition-all hover:bg-blue-700 disabled:opacity-50" :disabled="loading || (turnstile?.enabled && !turnstileToken)">
              {{ loading ? "Sending..." : "Send Reset Code" }}
            </button>
          </form>
        </div>

        <!-- Step 2: Enter Code and New Password -->
        <div v-else-if="!success" class="space-y-6">
          <div class="text-center">
            <div class="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-blue-50">
              <Mail class="h-8 w-8 text-blue-600" />
            </div>
            <h2 class="mb-2 text-2xl font-bold text-gray-900">Check your email</h2>
            <p class="text-gray-600">We've sent a 6-digit code to <strong>{{ email }}</strong>.</p>
          </div>

          <form class="space-y-4" autocomplete="off" @submit.prevent="handleResetSubmit">
            <!-- Tells password managers which account this is, so they offer to update its saved
                 password instead of guessing which visible field is the username. -->
            <input type="text" name="username" autocomplete="username" :value="email" readonly hidden />
            <div>
              <label class="block text-xs font-bold uppercase tracking-wider text-gray-500 mb-1">Reset Code</label>
              <input
                v-model="code"
                type="text"
                name="one-time-code"
                autocomplete="one-time-code"
                inputmode="numeric"
                pattern="[0-9]*"
                maxlength="6"
                @input="code = code.replace(/\D/g, '')"
                class="w-full text-center text-2xl font-bold tracking-[0.5em] rounded-lg border border-gray-300 py-3 outline-none focus:ring-2 focus:ring-blue-100" placeholder="000000" />
            </div>

            <div>
              <label class="block text-xs font-bold uppercase tracking-wider text-gray-500 mb-1">New Password</label>
              <div class="relative">
                <Lock class="pointer-events-none absolute left-3 top-3 h-5 w-5 text-gray-400" />
                <input v-model="newPassword" :type="showPassword ? 'text' : 'password'" name="new-password" autocomplete="new-password" class="w-full rounded-lg border border-gray-300 py-3 pl-10 pr-10 outline-none focus:ring-2 focus:ring-blue-100" placeholder="Min 8 characters" />
                <button type="button" @click="showPassword = !showPassword" class="absolute right-3 top-3 text-gray-400">
                  <EyeOff v-if="showPassword" class="h-5 w-5" />
                  <Eye v-else class="h-5 w-5" />
                </button>
              </div>
            </div>

            <div>
              <label class="block text-xs font-bold uppercase tracking-wider text-gray-500 mb-1">Confirm Password</label>
              <div class="relative">
                <Lock class="pointer-events-none absolute left-3 top-3 h-5 w-5 text-gray-400" />
                <input v-model="confirmPassword" :type="showPassword ? 'text' : 'password'" name="confirm-password" autocomplete="new-password" class="w-full rounded-lg border border-gray-300 py-3 pl-10 pr-10 outline-none focus:ring-2 focus:ring-blue-100" placeholder="Repeat new password" />
              </div>
            </div>

            <p v-if="error" class="text-sm text-red-600">{{ error }}</p>
            
            <button class="w-full rounded-lg bg-blue-600 py-3 font-bold text-white transition-all hover:bg-blue-700 disabled:opacity-50" :disabled="loading">
              {{ loading ? "Updating Password..." : "Reset Password" }}
            </button>
          </form>

          <div class="text-center">
            <button @click="isSubmitted = false" class="text-sm font-medium text-blue-600 hover:underline">
              Didn't receive a code? Try again.
            </button>
          </div>
        </div>

        <!-- Success Message -->
        <div v-else class="text-center">
          <div class="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-green-100"><CheckCircle class="h-8 w-8 text-green-600" /></div>
          <h2 class="mb-2 text-2xl font-bold text-gray-900">Success!</h2>
          <p class="text-gray-600">{{ success }}</p>
        </div>

        <div class="mt-6 text-center"><router-link to="/login" class="inline-flex items-center text-sm font-medium text-blue-600"><ArrowLeft class="mr-1 h-4 w-4" />Back to Sign In</router-link></div>
      </div>
    </div>
  </div>
</template>

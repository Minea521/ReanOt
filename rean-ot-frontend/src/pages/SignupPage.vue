<script setup lang="ts">
import { reactive, ref } from "vue";
import { useRouter } from "vue-router";
import { Eye, EyeOff } from "lucide-vue-next";
import { useAuth } from "../composables/useAuth";
import { useLangStore } from "../stores/useLang";
import TurnstileWidget from "../components/TurnstileWidget.vue";

const router = useRouter();
const langStore = useLangStore();
const { registerAccount } = useAuth();

const form = reactive({
  name: "",
  email: "",
  password: "",
  confirmPassword: "",
});
const showPassword = ref(false);
const showConfirmPassword = ref(false);
const loading = ref(false);
const apiError = ref("");
const turnstileToken = ref("");
const turnstile = ref<InstanceType<typeof TurnstileWidget> | null>(null);

const submit = async () => {
  apiError.value = "";
  if (!form.name?.trim()) {
    apiError.value = langStore.t.signupPage?.nameRequired || "Name is required.";
    return;
  }

  if (form.password.length < 8) {
    apiError.value = langStore.t.signupPage?.passwordLength || "Password must be at least 8 characters.";
    return;
  }
  if (form.password !== form.confirmPassword) {
    apiError.value = langStore.t.signupPage?.passwordMismatch || "Passwords do not match.";
    return;
  }
  loading.value = true;
  try {
    await registerAccount(form.name.trim(), form.email.trim(), form.password, turnstileToken.value || undefined);
    router.push({ name: "verify-email", query: { email: form.email.trim() } });
  } catch (e) {
    turnstile.value?.reset();
    apiError.value =
      e instanceof Error ? e.message : langStore.t.signupPage?.createFailed || "Could not create account.";
  } finally {
    loading.value = false;
  }
};
</script>

<template>
  <div class="flex flex-1 items-center justify-center bg-[#f0f4f8] px-4 py-[60px] min-h-screen">
    <div class="w-full max-w-[400px] bg-white rounded-[16px] p-10 shadow-[0_4px_24px_rgba(0,0,0,0.08)]">
      
      <!-- Brand Header -->
      <div class="flex items-center justify-center gap-2.5 mb-5">
        <div class="w-[42px] h-[42px] bg-[#2563eb] rounded-[10px] flex items-center justify-center group cursor-pointer" @click="router.push('/')">
          <img src="/logo.png" alt="Logo" class="h-10 w-auto transition-transform group-hover:scale-105" />
        </div>
        <span class="text-[20px] font-bold text-[#0d1b2e] cursor-pointer" @click="router.push('/')">រៀនអត់?</span>
      </div>

      <h2 class="text-center text-[22px] font-bold text-[#0d1b2e] mb-1.5">
        {{ langStore.t.signupPage?.createAccount || 'Create your account' }}
      </h2>
      <p class="text-center text-[14px] text-[#6b7280] mb-7">
        {{ langStore.t.signupPage?.subtitle || 'Join thousands of learners' }}
      </p>

      <!-- Error Banner -->
      <div v-if="apiError" class="mb-5 p-3 bg-red-50 border border-red-200 rounded-[8px] text-center">
        <p class="text-[13px] font-semibold text-[#b91c1c]">{{ apiError }}</p>
      </div>

      <!-- Form -->
      <form class="space-y-4" @submit.prevent="submit">
        <div>
          <label class="block text-[13px] font-medium text-[#374151] mb-1.5">
            {{ langStore.t.signupPage?.nameLabel || 'Full Name' }}
          </label>
          <input
            v-model="form.name"
            type="text"
            required
            :placeholder="langStore.t.signupPage?.namePlaceholder || 'John Doe'"
            class="w-full h-[42px] rounded-[8px] border border-[#d1d5db] px-[14px] text-[14px] text-[#111827] outline-none transition-all focus:border-[#2563eb] focus:ring-2 focus:ring-[#2563eb]/10"
          />
        </div>

        <div>
          <label class="block text-[13px] font-medium text-[#374151] mb-1.5">
            {{ langStore.t.signupPage?.emailLabel || 'Email' }}
          </label>
          <input
            v-model="form.email"
            type="email"
            required
            :placeholder="langStore.t.signupPage?.emailPlaceholder || 'you@example.com'"
            class="w-full h-[42px] rounded-[8px] border border-[#d1d5db] px-[14px] text-[14px] text-[#111827] outline-none transition-all focus:border-[#2563eb] focus:ring-2 focus:ring-[#2563eb]/10"
          />
        </div>

        <div>
          <label class="block text-[13px] font-medium text-[#374151] mb-1.5">
            {{ langStore.t.signupPage?.passwordLabel || 'Password (min 8)' }}
          </label>
          <div class="relative">
            <input
              v-model="form.password"
              :type="showPassword ? 'text' : 'password'"
              required
              placeholder="••••••••"
              class="w-full h-[42px] rounded-[8px] border border-[#d1d5db] pl-[14px] pr-[42px] text-[14px] text-[#111827] outline-none transition-all focus:border-[#2563eb] focus:ring-2 focus:ring-[#2563eb]/10"
            />
            <button
              type="button"
              class="absolute right-3 top-1/2 -translate-y-1/2 text-[#9ca3af] hover:text-[#374151] transition-colors"
              @click="showPassword = !showPassword"
            >
              <EyeOff v-if="showPassword" class="w-[18px] h-[18px]" />
              <Eye v-else class="w-[18px] h-[18px]" />
            </button>
          </div>
        </div>

        <div>
          <label class="block text-[13px] font-medium text-[#374151] mb-1.5">
            {{ langStore.t.signupPage?.confirmPasswordLabel || 'Confirm Password' }}
          </label>
          <div class="relative">
            <input
              v-model="form.confirmPassword"
              :type="showConfirmPassword ? 'text' : 'password'"
              required
              placeholder="••••••••"
              class="w-full h-[42px] rounded-[8px] border border-[#d1d5db] pl-[14px] pr-[42px] text-[14px] text-[#111827] outline-none transition-all focus:border-[#2563eb] focus:ring-2 focus:ring-[#2563eb]/10"
            />
            <button
              type="button"
              class="absolute right-3 top-1/2 -translate-y-1/2 text-[#9ca3af] hover:text-[#374151] transition-colors"
              @click="showConfirmPassword = !showConfirmPassword"
            >
              <EyeOff v-if="showConfirmPassword" class="w-[18px] h-[18px]" />
              <Eye v-else class="w-[18px] h-[18px]" />
            </button>
          </div>
        </div>

        <TurnstileWidget ref="turnstile" v-model="turnstileToken" />

        <button
          type="submit"
          :disabled="loading || (turnstile?.enabled && !turnstileToken)"
          class="w-full h-[44px] bg-[#2563eb] hover:bg-[#1d4ed8] text-white text-[15px] font-semibold rounded-[8px] transition-colors disabled:opacity-50 mt-2"
        >
          <span v-if="loading">{{ langStore.t.signupPage?.creatingAccount || 'Creating account...' }}</span>
          <span v-else>{{ langStore.t.signupPage?.createButton || 'Create account' }}</span>
        </button>
      </form>

      <!-- Google Signup (Commented Out) -->
      <!--
      <div class="flex items-center gap-3 my-[20px]">
        <hr class="flex-1 border-t border-[#e5e7eb]" />
        <span class="text-[13px] text-[#9ca3af]">{{ langStore.t.signupPage?.orContinueWith || 'Or continue with' }}</span>
        <hr class="flex-1 border-t border-[#e5e7eb]" />
      </div>

      <button 
        type="button" 
        class="w-full h-[44px] border border-[#d1d5db] bg-white hover:bg-[#f9fafb] rounded-[8px] flex items-center justify-center gap-2.5 text-[14px] font-medium text-[#374151] transition-colors"
      >
        <svg width="18" height="18" viewBox="0 0 48 48">
          <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/>
          <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/>
          <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/>
          <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.18 1.48-4.97 2.31-8.16 2.31-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/>
        </svg>
        {{ langStore.t.signupPage?.signUpGoogle || 'Sign up with Google' }}
      </button>
      -->

      <!-- Footer Text -->
      <p class="text-center text-[13px] text-[#6b7280] mt-5">
        {{ langStore.t.signupPage?.alreadyHaveAccount || 'Already have an account?' }}
        <router-link to="/login" class="text-[#2563eb] font-medium hover:underline ml-1">
          {{ langStore.t.signupPage?.signInText || 'Sign in' }}
        </router-link>
      </p>

    </div>
  </div>
</template>
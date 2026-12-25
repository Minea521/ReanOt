<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router' 
import { Eye, EyeOff, Mail, Lock } from 'lucide-vue-next'
import { useAuth } from '../composables/useAuth'
import { useLangStore } from '../stores/useLang'
import TurnstileWidget from '../components/TurnstileWidget.vue'

const router = useRouter()
const langStore = useLangStore()
const { loginWithPassword } = useAuth()

const email = ref('')
const password = ref('')
const rememberMe = ref(false)
const showPassword = ref(false)
const loading = ref(false)
const error = ref<string | null>(null)
const notRegistered = ref(false)
const turnstileToken = ref('')
const turnstile = ref<InstanceType<typeof TurnstileWidget> | null>(null)

const handleLogin = async () => {
  error.value = null
  notRegistered.value = false
  loading.value = true
  try {
    await loginWithPassword(email.value.trim(), password.value, rememberMe.value, turnstileToken.value || undefined)
    router.push('/')
  } catch (e) {
    // Turnstile tokens are single-use: get a fresh one for the next attempt.
    turnstile.value?.reset()
    const msg = (e as Error)?.message ?? 'Login failed'
    if (msg.includes('not a robot')) {
      error.value = msg
    } else if (msg === 'EMAIL_NOT_VERIFIED') {
      router.push({ name: 'verify-email', query: { email: email.value.trim() } })
    } else if (msg.includes('EMAIL_NOT_REGISTERED')) {
      notRegistered.value = true
      error.value = langStore.t.loginPage.accountNotFound
    } else {
      error.value = langStore.t.loginPage.invalidCredentials
    }
  } finally {
    loading.value = false
  }
}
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
        {{ langStore.t.loginPage.welcomeBack }}
      </h2>
      <p class="text-center text-[14px] text-[#6b7280] mb-7">
        {{ langStore.t.loginPage.subtitle }}
      </p>

      <!-- Form -->
      <form @submit.prevent="handleLogin" class="space-y-4">
        <div>
          <label class="block text-[13px] font-medium text-[#374151] mb-1.5">
            {{ langStore.t.loginPage.emailLabel }}
          </label>
          <input 
            type="email" 
            v-model="email" 
            required
            placeholder="you@example.com"
            class="w-full h-[42px] rounded-[8px] border border-[#d1d5db] px-[14px] text-[14px] text-[#111827] outline-none transition-all focus:border-[#2563eb] focus:ring-2 focus:ring-[#2563eb]/10"
          />
        </div>

        <div>
          <label class="block text-[13px] font-medium text-[#374151] mb-1.5">
            {{ langStore.t.loginPage.passwordLabel }}
          </label>
          <div class="relative">
            <input 
              :type="showPassword ? 'text' : 'password'" 
              v-model="password" 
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

        <!-- Options Row -->
        <div class="flex items-center justify-between text-[13px] pt-1">
          <label class="flex items-center gap-2 text-[#374151] cursor-pointer">
            <input 
              type="checkbox" 
              v-model="rememberMe" 
              class="w-[14px] h-[14px] accent-[#2563eb] rounded" 
            /> 
            {{ langStore.t.loginPage.rememberMe }}
          </label>
          <router-link to="/forgot-password" class="text-[#2563eb] font-medium hover:underline">
            {{ langStore.t.loginPage.forgotPassword }}
          </router-link>
        </div>

        <TurnstileWidget ref="turnstile" v-model="turnstileToken" />

        <!-- Primary Action Button -->
        <button 
          type="submit" 
          :disabled="loading || (turnstile?.enabled && !turnstileToken)"
          class="w-full h-[44px] bg-[#2563eb] hover:bg-[#1d4ed8] text-white text-[15px] font-semibold rounded-[8px] transition-colors disabled:opacity-50 mt-2"
        >
          <span v-if="loading">{{ langStore.t.loginPage.signingIn }}</span>
          <span v-else>{{ langStore.t.loginPage.signInButton }}</span>
        </button>
      </form>

      <!-- Error / Unregistered Email Banner -->
      <div v-if="error" class="mt-3 p-3 bg-red-50 border border-red-200 rounded-[8px] text-center">
        <p class="text-[13px] font-semibold text-[#b91c1c]">{{ error }}</p>
        <router-link 
          v-if="notRegistered" 
          to="/signup" 
          class="inline-block text-[12px] font-bold text-[#2563eb] hover:underline mt-1"
        >
          {{ langStore.t.loginPage.clickToSignUp }}
        </router-link>
      </div>

      <!-- Divider -->
      <!-- <div class="flex items-center gap-3 my-[20px]">
        <hr class="flex-1 border-t border-[#e5e7eb]" />
        <span class="text-[13px] text-[#9ca3af]">{{ langStore.t.loginPage.orContinueWith }}</span>
        <hr class="flex-1 border-t border-[#e5e7eb]" />
      </div> -->

      <!-- Google Button -->
      <!-- <button 
        type="button" 
        class="w-full h-[44px] border border-[#d1d5db] bg-white hover:bg-[#f9fafb] rounded-[8px] flex items-center justify-center gap-2.5 text-[14px] font-medium text-[#374151] transition-colors"
      >
        <svg width="18" height="18" viewBox="0 0 48 48">
          <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/>
          <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/>
          <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/>
          <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.18 1.48-4.97 2.31-8.16 2.31-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/>
        </svg>
        {{ langStore.t.loginPage.signInGoogle }}
      </button> -->

      <!-- Footer Text -->
      <p class="text-center text-[13px] text-[#6b7280] mt-5">
        {{ langStore.t.loginPage.dontHaveAccount }}
        <router-link to="/signup" class="text-[#2563eb] font-medium hover:underline ml-1">
          {{ langStore.t.loginPage.signUpFree }}
        </router-link>
      </p>

    </div>
  </div>
</template>
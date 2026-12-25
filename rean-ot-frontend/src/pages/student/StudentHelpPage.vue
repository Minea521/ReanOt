<script setup lang="ts">
import { HelpCircle as HelpCircleIcon, MessageSquare as MessageSquareIcon, Mail as MailIcon, ChevronDown as ChevronDownIcon, ChevronUp as ChevronUpIcon } from 'lucide-vue-next';
import { ref, computed } from 'vue';

const openFaq = ref<string | null>(null);
const search = ref('');

const faqs = [
  { id: '1', q: 'How do I access my enrolled courses?', a: 'Go to Dashboard → My Courses to see all your enrolled courses and continue learning.' },
  { id: '2', q: 'How can I message my teacher?', a: 'Use the Messages section in your dashboard or click on the teacher\'s profile and start a conversation.' },
  { id: '3', q: 'How do I join a live class?', a: 'Go to Dashboard → Live Classes. Upcoming sessions will have a "Join Session" button when active.' },
  { id: '4', q: 'Can I download course materials?', a: 'Yes! Inside each lesson, look for the Resources tab where teachers upload PDFs and other files.' },
  { id: '5', q: 'How do I get a certificate?', a: 'Complete all lessons in a course. Your certificate will appear in Dashboard → My Certificates.' }
];

const filteredFaqs = computed(() => faqs.filter(f => f.q.toLowerCase().includes(search.value.toLowerCase())));
const toggle = (id: string) => { openFaq.value = openFaq.value === id ? null : id; };
</script>

<template>
  <div class="space-y-8">
    <div>
      <h2 class="text-2xl font-bold text-gray-900 mb-2">Help Center</h2>
      <p class="text-gray-600">Find answers to common questions or contact our support team</p>
    </div>

    <div class="relative max-w-2xl">
      <input v-model="search" type="text" placeholder="Search help articles..." class="block w-full pl-4 pr-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 shadow-sm" />
    </div>

    <div>
      <h3 class="text-lg font-bold text-gray-900 mb-4">Frequently Asked Questions</h3>
      <div class="space-y-3">
        <div v-for="faq in filteredFaqs" :key="faq.id" class="bg-white rounded-xl border border-gray-200 overflow-hidden">
          <button @click="toggle(faq.id)" class="w-full flex items-center justify-between p-5 text-left hover:bg-gray-50">
            <span class="font-medium text-gray-900">{{ faq.q }}</span>
            <ChevronUpIcon v-if="openFaq === faq.id" class="w-5 h-5 text-gray-500 flex-shrink-0" />
            <ChevronDownIcon v-else class="w-5 h-5 text-gray-500 flex-shrink-0" />
          </button>
          <div v-if="openFaq === faq.id" class="px-5 pb-5 text-gray-600 border-t border-gray-100 pt-4 text-sm">{{ faq.a }}</div>
        </div>
        <div v-if="filteredFaqs.length === 0" class="bg-white rounded-xl border border-gray-200 p-8 text-center">
          <HelpCircleIcon class="w-12 h-12 text-gray-300 mx-auto mb-3" />
          <p class="text-gray-600">No results found for "{{ search }}"</p>
        </div>
      </div>
    </div>

    <div class="bg-white rounded-2xl border border-gray-200 p-8 text-center">
      <h3 class="text-xl font-bold text-gray-900 mb-2">Still need help?</h3>
      <p class="text-gray-600 mb-6">Our support team is available Mon-Fri, 9 AM - 6 PM</p>
      <div class="flex flex-col sm:flex-row gap-4 justify-center">
        <a href="mailto:support@rienot.com" class="inline-flex items-center justify-center px-6 py-3 bg-blue-600 text-white font-bold rounded-lg hover:bg-blue-700">
          <MailIcon class="w-5 h-5 mr-2" /> Email Support
        </a>
        <button class="inline-flex items-center justify-center px-6 py-3 bg-white border border-gray-300 text-gray-700 font-bold rounded-lg hover:bg-gray-50">
          <MessageSquareIcon class="w-5 h-5 mr-2" /> Live Chat
        </button>
      </div>
    </div>
  </div>
</template>

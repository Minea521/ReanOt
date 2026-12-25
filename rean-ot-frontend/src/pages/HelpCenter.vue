<script setup lang="ts">
import { ref, computed } from 'vue';
import { Search as SearchIcon, ChevronDown as ChevronDownIcon, ChevronUp as ChevronUpIcon, BookOpen as BookOpenIcon, CreditCard as CreditCardIcon, User as UserIcon, MessageSquare as MessageSquareIcon, Shield as ShieldIcon, Mail as MailIcon } from 'lucide-vue-next';
import Header from "../components/Header.vue";
import Footer from "../components/Footer.vue";
import CategoryNav from "../components/CategoryNav.vue";

const openFaq = ref<string | null>(null);
const searchQuery = ref('');

const categories = [
    { name: 'Getting Started', icon: BookOpenIcon, count: 12 },
    { name: 'Payments & Billing', icon: CreditCardIcon, count: 8 },
    { name: 'Account & Profile', icon: UserIcon, count: 10 },
    { name: 'Courses & Learning', icon: BookOpenIcon, count: 15 },
    { name: 'Teaching', icon: MessageSquareIcon, count: 11 },
    { name: 'Privacy & Security', icon: ShieldIcon, count: 6 }
];

const faqs = [
    { id: '1', question: 'How do I enroll in a course?', answer: 'Browse our course catalog, select a course and click "Enroll Now". Pay with credit card or PayPal. Once payment is confirmed, you\'ll have immediate access to all course materials.' },
    { id: '2', question: 'Can I get a refund?', answer: "Yes! We offer a 30-day money-back guarantee on all courses. Contact support within 30 days of purchase for a full refund." },
    { id: '3', question: 'How do I become a teacher?', answer: 'Click "Become a Teacher" in the navigation, fill out your profile, and submit for review. Our team typically approves applications within 2-3 business days.' },
    { id: '4', question: 'How do live classes work?', answer: "Teachers schedule live classes that you can join via video call directly on the platform. You'll receive a notification before the class starts." },
    { id: '5', question: 'How do I book a 1-on-1 tutoring session?', answer: 'Visit a teacher\'s profile, check their availability, and click "Book 1-on-1 Session". Select your preferred time, complete payment, and receive a confirmation.' },
    { id: '6', question: 'When do teachers get paid?', answer: 'Teachers can request payouts at any time once their balance reaches $10. Payouts are processed within 3-5 business days.' },
    { id: '7', question: 'How do I get a certificate?', answer: 'Complete all lessons in a course to automatically receive a certificate of completion. Download it as a PDF or share it to LinkedIn from your dashboard.' },
    { id: '8', question: 'Is my payment information secure?', answer: 'Yes. We use industry-standard SSL encryption and never store your full credit card details. All payments are processed through secure providers.' }
];

const filteredFaqs = computed(() =>
    faqs.filter(f => f.question.toLowerCase().includes(searchQuery.value.toLowerCase()) || f.answer.toLowerCase().includes(searchQuery.value.toLowerCase()))
);

function onLiveChatClick() {
    window.alert("Live chat coming soon! Please email us at support@rienot.com");
}

const toggleFaq = (id: string) => { openFaq.value = openFaq.value === id ? null : id; };
</script>

<template>
    <div class="min-h-screen bg-gray-50">
        <Header />
        <CategoryNav />
        <!-- Hero -->
        <div class="bg-gradient-to-r from-blue-600 to-indigo-700 text-white py-16">
            <div class="max-w-4xl mx-auto px-4 text-center">
                <h1 class="text-4xl font-bold mb-4">How can we help you?</h1>
                <p class="text-blue-100 text-lg mb-8">Search our knowledge base or browse categories below</p>
                <div class="relative max-w-2xl mx-auto">
                    <SearchIcon class="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                    <input v-model="searchQuery" type="text" placeholder="Search for help articles..."
                        class="w-full pl-12 pr-4 py-4 rounded-xl text-gray-900 focus:outline-none focus:ring-2 focus:ring-white shadow-xl" />
                </div>
            </div>
        </div>

        <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
            <!-- Categories -->
            <div class="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4 mb-12">
                <button v-for="(cat, idx) in categories" :key="idx"
                    class="bg-white p-4 rounded-xl border border-gray-200 shadow-sm hover:shadow-md hover:border-blue-300 transition-all text-center">
                    <component :is="cat.icon" class="w-8 h-8 text-blue-600 mx-auto mb-2" />
                    <p class="font-medium text-gray-900 text-sm">{{ cat.name }}</p>
                    <p class="text-xs text-gray-500 mt-1">{{ cat.count }} articles</p>
                </button>
            </div>

            <!-- FAQs -->
            <div class="max-w-3xl mx-auto">
                <h2 class="text-2xl font-bold text-gray-900 mb-6">Frequently Asked Questions</h2>
                <div class="space-y-3">
                    <div v-for="faq in filteredFaqs" :key="faq.id"
                        class="bg-white rounded-xl border border-gray-200 overflow-hidden">
                        <button @click="toggleFaq(faq.id)"
                            class="w-full flex items-center justify-between p-5 text-left hover:bg-gray-50 transition-colors">
                            <span class="font-medium text-gray-900 pr-4">{{ faq.question }}</span>
                            <ChevronUpIcon v-if="openFaq === faq.id" class="w-5 h-5 text-gray-500 flex-shrink-0" />
                            <ChevronDownIcon v-else class="w-5 h-5 text-gray-500 flex-shrink-0" />
                        </button>
                        <div v-if="openFaq === faq.id" class="px-5 pb-5 text-gray-600 border-t border-gray-100 pt-4">{{
                            faq.answer }}</div>
                    </div>
                </div>

                <div v-if="filteredFaqs.length === 0"
                    class="bg-white rounded-xl border border-gray-200 p-8 text-center">
                    <p class="text-gray-600">No results found for "{{ searchQuery }}". Try different keywords.</p>
                </div>

                <!-- Contact Support -->
                <div class="mt-12 bg-white rounded-2xl border border-gray-200 p-8 text-center">
                    <h3 class="text-xl font-bold text-gray-900 mb-2">Still need help?</h3>
                    <p class="text-gray-600 mb-6">Our support team is available Mon-Fri, 9 AM - 6 PM (Cambodia Time)</p>
                    <div class="flex flex-col sm:flex-row gap-4 justify-center">
                        <a href="mailto:support@rienot.com"
                            class="inline-flex items-center justify-center px-6 py-3 bg-blue-600 text-white font-bold rounded-lg hover:bg-blue-700 transition-colors">
                            <MailIcon class="w-5 h-5 mr-2" /> Email Support
                        </a>
                        <button @click="onLiveChatClick"
                            class="inline-flex items-center justify-center px-6 py-3 bg-white border border-gray-300 text-gray-700 font-bold rounded-lg hover:bg-gray-50 transition-colors">
                            <MessageSquareIcon class="w-5 h-5 mr-2" /> Live Chat
                        </button>
                    </div>
                </div>
            </div>
        </div>
        <Footer />
    </div>
</template>

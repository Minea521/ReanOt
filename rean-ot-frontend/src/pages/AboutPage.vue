<script setup lang="ts">
import { GraduationCap as GraduationCapIcon, Users as UsersIcon, Globe as GlobeIcon, Heart as HeartIcon, ArrowRight as ArrowRightIcon } from 'lucide-vue-next';
import Header from "../components/Header.vue";
import Footer from "../components/Footer.vue";

// const stats = [
//     { value: '10', label: 'Students' },
//     { value: '2', label: 'Teachers' },
//     { value: '2', label: 'Courses' },
//     { value: '2', label: 'Subjects' }
// ];

// const team = [
//     { name: 'Pholl Chanphayuk', role: 'Founder & CEO', file: "phayuk.jpg" },
// ];
</script>

<template>
    <div class="min-h-screen bg-white">
        <Header />
        <section class="bg-gradient-to-br from-blue-900 via-blue-800 to-indigo-900 text-white py-20">
            <div class="max-w-4xl mx-auto px-4 text-center">
                <div class="inline-flex items-center space-x-2 mb-6">
                    <img src="/logo.png" alt="Logo" class="h-10 w-auto transition-transform group-hover:scale-105" />
                    <span class="font-bold text-3xl">រៀនអត់?</span>
                </div>
                <h1 class="text-4xl md:text-5xl font-extrabold mb-6">Empowering Cambodia Through Education</h1>
                <p class="text-xl text-blue-100 max-w-2xl mx-auto">We believe everyone has something to teach and
                    something to learn. Our platform connects knowledge seekers with knowledge sharers across Cambodia.
                </p>
            </div>
        </section>

        <!-- <section class="py-12 border-b border-gray-200">
            <div class="max-w-7xl mx-auto px-4">
                <div class="grid grid-cols-2 md:grid-cols-4 gap-8">
                    <div v-for="(stat, idx) in stats" :key="idx" class="text-center">
                        <p class="text-3xl font-bold text-blue-600">{{ stat.value }}</p>
                        <p class="text-gray-600 mt-1">{{ stat.label }}</p>
                    </div>
                </div>
            </div>
        </section> -->

        <section class="py-20">
            <div class="max-w-4xl mx-auto px-4">
                <div class="grid md:grid-cols-2 gap-12">
                    <div>
                        <h2 class="text-3xl font-bold text-gray-900 mb-4">Our Mission</h2>
                        <p class="text-gray-600 leading-relaxed mb-4">រៀនអត់? was born from a simple observation:
                            Cambodia has incredible talent - university students, professionals, artists, and experts -
                            but no easy platform to share their knowledge.</p>
                    </div>
                    <div>
                        <h2 class="text-3xl font-bold text-gray-900 mb-4">Our Vision</h2>
                        <p class="text-gray-600 leading-relaxed mb-4">We envision a Cambodia where quality education is
                            accessible to everyone, regardless of location or background. Where anyone with expertise
                            can become a teacher and build a sustainable income.</p>
                    </div>
                </div>
            </div>
        </section>

        <section class="py-20 bg-gray-50">
            <div class="max-w-7xl mx-auto px-4">
                <h2 class="text-3xl font-bold text-gray-900 text-center mb-12">Our Values</h2>
                <div class="grid md:grid-cols-3 gap-8">
                    <div class="bg-white p-8 rounded-2xl border border-gray-200 text-center">
                        <GlobeIcon class="w-12 h-12 text-blue-600 mx-auto mb-4" />
                        <h3 class="text-xl font-bold text-gray-900 mb-2">Accessibility</h3>
                        <p class="text-gray-600">Education should be affordable and available to everyone in Cambodia,
                            in Khmer and English.</p>
                    </div>
                    <div class="bg-white p-8 rounded-2xl border border-gray-200 text-center">
                        <UsersIcon class="w-12 h-12 text-emerald-600 mx-auto mb-4" />
                        <h3 class="text-xl font-bold text-gray-900 mb-2">Community</h3>
                        <p class="text-gray-600">We build connections between learners and teachers, creating a
                            supportive educational community.</p>
                    </div>
                    <div class="bg-white p-8 rounded-2xl border border-gray-200 text-center">
                        <HeartIcon class="w-12 h-12 text-red-500 mx-auto mb-4" />
                        <h3 class="text-xl font-bold text-gray-900 mb-2">Quality</h3>
                        <p class="text-gray-600">Every course and teacher is reviewed to ensure students receive the
                            best learning experience.</p>
                    </div>
                </div>
            </div>
        </section>

        <!-- <section class="py-20">
            <div class="max-w-7xl mx-auto px-4">
                <h2 class="text-3xl font-bold text-gray-900 text-center mb-12">Our Team</h2>
                <div class="grid grid-cols-2 md:grid-cols-3 gap-8">
                    <div v-for="(member, idx) in team" :key="idx" class="text-center">
                        <div class="w-24 h-24 rounded-full overflow-hidden mx-auto mb-4 bg-gray-200 border border-gray-100">
                            <img 
                                :src="`/${member.file}`" 
                                :alt="member.name"
                                class="w-full h-full object-cover"
                            />
                        </div>
                        <h3 class="font-bold text-gray-900">{{ member.name }}</h3>
                        <p class="text-sm text-gray-600">{{ member.role }}</p>
                    </div>
                </div>
            </div>
        </section> -->

        <section class="py-20 bg-blue-600 text-white text-center">
            <div class="max-w-3xl mx-auto px-4">
                <h2 class="text-3xl font-bold mb-4">Join Our Learning Community</h2>
                <p class="text-blue-100 text-lg mb-8">Whether you want to learn or teach, there's a place for you here.
                </p>
                <div class="flex flex-col sm:flex-row gap-4 justify-center">
                    <router-link to="/courses"
                        class="inline-flex items-center justify-center px-8 py-4 bg-white text-blue-700 font-bold rounded-lg hover:bg-gray-50 transition-colors">
                        Start Learning
                        <ArrowRightIcon class="w-5 h-5 ml-2" />
                    </router-link>
                    <router-link to="/become-teacher"
                        class="inline-flex items-center justify-center px-8 py-4 border-2 border-white text-white font-bold rounded-lg hover:bg-blue-700 transition-colors">
                        Start Teaching
                    </router-link>
                </div>
            </div>
        </section>
        <Footer />
    </div>
</template>
<script setup lang="ts">
import { DollarSign, Users, Clock, ArrowRight, Star } from "lucide-vue-next";
import Header from "../components/Header.vue";
import Footer from "../components/Footer.vue";

const benefits = [
  {
    icon: DollarSign,
    title: "Earn Money",
    description:
      "Set your own prices for courses and tutoring sessions. Get paid directly.",
  },
  {
    icon: Users,
    title: "Reach Students",
    description:
      "Access thousands of students across Cambodia looking to learn.",
  },
  {
    icon: Clock,
    title: "Flexible Schedule",
    description:
      "Teach on your own time. Create recorded courses or host live sessions.",
  },
  {
    icon: Star,
    title: "Build Reputation",
    description:
      "Grow your teaching profile with ratings, reviews, and certificates.",
  },
];

const steps = [
  {
    title: "Create Your Profile",
    description:
      "Tell us about your expertise, education, and teaching experience.",
  },
  {
    title: "Set Up Your Offerings",
    description:
      "Create your first course or set your tutoring availability and rates.",
  },
  {
    title: "Get Verified",
    description:
      "Our team reviews your profile to ensure quality for students.",
  },
  {
    title: "Start Teaching",
    description:
      "Once approved, students can find you and enroll in your courses.",
  },
];
</script>

<template>
  <div class="min-h-screen bg-white">
    <Header />
    <!-- Hero -->
    <section
      class="bg-gradient-to-br from-emerald-600 via-emerald-700 to-teal-800 text-white py-20"
    >
      <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div class="max-w-3xl mx-auto text-center">
          <h1 class="text-4xl md:text-5xl font-extrabold mb-6">
            Share Your Knowledge.<br /><span class="text-emerald-200"
              >Earn While You Teach.</span
            >
          </h1>
          <p class="text-xl text-emerald-100 mb-8">
            Join 500+ teachers on Cambodia's premier learning marketplace.
            Create courses, offer tutoring, and build your teaching career.
          </p>
          <router-link
            to="/application"
            class="inline-flex items-center justify-center px-8 py-4 bg-white text-emerald-700 font-bold rounded-lg hover:bg-gray-50 transition-colors shadow-lg text-lg"
          >
            Start Teaching Today <ArrowRight class="ml-2 h-5 w-5" />
          </router-link>
        </div>
      </div>
    </section>

    <!-- Benefits -->
    <section class="py-20 bg-gray-50">
      <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <h2 class="text-3xl font-bold text-gray-900 text-center mb-12">
          Why Teach on រៀនអត់?
        </h2>
        <div class="grid md:grid-cols-2 lg:grid-cols-4 gap-8">
          <div
            v-for="(benefit, idx) in benefits"
            :key="idx"
            class="bg-white p-6 rounded-xl border border-gray-200 shadow-sm text-center"
          >
            <div
              class="w-14 h-14 bg-emerald-100 text-emerald-600 rounded-xl flex items-center justify-center mx-auto mb-4"
            >
              <component :is="benefit.icon" class="w-7 h-7" />
            </div>
            <h3 class="text-lg font-bold text-gray-900 mb-2">
              {{ benefit.title }}
            </h3>
            <p class="text-gray-600 text-sm">{{ benefit.description }}</p>
          </div>
        </div>
      </div>
    </section>

    <!-- How it Works -->
    <section class="py-20">
      <div class="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <h2 class="text-3xl font-bold text-gray-900 text-center mb-12">
          How to Get Started
        </h2>
        <div class="space-y-6">
          <div v-for="(s, idx) in steps" :key="idx" class="flex items-start">
            <div
              class="w-10 h-10 bg-emerald-600 text-white rounded-full flex items-center justify-center font-bold text-lg flex-shrink-0 mr-6"
            >
              {{ idx + 1 }}
            </div>
            <div class="pt-1">
              <h3 class="text-xl font-bold text-gray-900 mb-1">
                {{ s.title }}
              </h3>
              <p class="text-gray-600">{{ s.description }}</p>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- CTA -->
    <section class="py-20 bg-emerald-600 text-white text-center">
      <div class="max-w-3xl mx-auto px-4">
        <h2 class="text-3xl font-bold mb-4">Ready to Start Teaching?</h2>
        <p class="text-emerald-100 text-lg mb-8">
          Join our community of educators and start earning today.
        </p>
        <router-link
          to="/application"
          class="inline-flex items-center px-8 py-4 bg-white text-emerald-700 font-bold rounded-lg hover:bg-gray-50 transition-colors shadow-lg text-lg"
        >
          Apply Now <ArrowRight class="ml-2 h-5 w-5" />
        </router-link>
      </div>
    </section>
  </div>
  <Footer />
</template>

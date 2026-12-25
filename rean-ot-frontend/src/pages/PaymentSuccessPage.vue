<script setup lang="ts">
import { CheckCircle as CheckCircleIcon, BookOpen as BookOpenIcon, Download as DownloadIcon, ArrowRight as ArrowRightIcon } from 'lucide-vue-next';

const order = {
  id: 'ORD-2024-001234',
  date: 'March 31, 2026',
  total: 50.0,
  items: [
    { id: '1', title: 'Intro to Vue.js for Beginners', teacher: 'Chan Dara', price: 20.0 },
    { id: '3', title: 'Python for Data Science', teacher: 'Lim Vanna', price: 30.0 }
  ]
};
</script>

<template>
  <div class="min-h-screen bg-gray-50 py-12">
    <div class="max-w-2xl mx-auto px-4">
      <div class="text-center mb-8">
        <div class="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-6">
          <CheckCircleIcon class="w-10 h-10 text-green-600" />
        </div>
        <h1 class="text-3xl font-bold text-gray-900 mb-2">Payment Successful!</h1>
        <p class="text-lg text-gray-600">Thank you for your purchase. You're ready to start learning.</p>
      </div>

      <div class="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden mb-8">
        <div class="px-6 py-4 bg-gray-50 border-b border-gray-200 flex justify-between items-center">
          <div>
            <p class="text-sm text-gray-600">Order #{{ order.id }}</p>
            <p class="text-xs text-gray-500">{{ order.date }}</p>
          </div>
          <button class="flex items-center text-sm text-blue-600 hover:text-blue-700 font-medium">
            <DownloadIcon class="w-4 h-4 mr-1" /> Receipt
          </button>
        </div>
        <div class="divide-y divide-gray-100">
          <div v-for="item in order.items" :key="item.id" class="px-6 py-4 flex items-center justify-between">
            <div>
              <h3 class="font-medium text-gray-900">{{ item.title }}</h3>
              <p class="text-sm text-gray-600">by {{ item.teacher }}</p>
            </div>
            <span class="font-bold text-gray-900">${{ item.price.toFixed(2) }}</span>
          </div>
        </div>
        <div class="px-6 py-4 bg-gray-50 border-t border-gray-200 flex justify-between items-center">
          <span class="font-bold text-gray-900">Total Paid</span>
          <span class="text-xl font-bold text-gray-900">${{ order.total.toFixed(2) }}</span>
        </div>
      </div>

      <div class="bg-blue-50 border border-blue-200 rounded-xl p-4 mb-8 text-center">
        <p class="text-sm text-blue-800">A confirmation email has been sent to your registered email address.</p>
      </div>

      <div class="flex flex-col sm:flex-row gap-4 justify-center">
        <router-link to="/dashboard/my-courses"
          class="inline-flex items-center justify-center px-6 py-3 bg-blue-600 text-white font-bold rounded-lg hover:bg-blue-700 transition-colors shadow-md">
          <BookOpenIcon class="w-5 h-5 mr-2" /> Start Learning
        </router-link>
        <router-link to="/courses"
          class="inline-flex items-center justify-center px-6 py-3 bg-white border border-gray-300 text-gray-700 font-bold rounded-lg hover:bg-gray-50 transition-colors">
          Browse More Courses <ArrowRightIcon class="w-5 h-5 ml-2" />
        </router-link>
      </div>
    </div>
  </div>
</template>

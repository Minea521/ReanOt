<script setup lang="ts">
import { TrendingUp as TrendingUpIcon, Users as UsersIcon, BookOpen as BookOpenIcon, DollarSign as DollarSignIcon } from 'lucide-vue-next';

const metrics = [
    { label: 'Total Revenue', value: '$45,230', change: '+18%', icon: DollarSignIcon, color: 'text-green-600' },
    { label: 'New Users', value: '+320', change: 'this month', icon: UsersIcon, color: 'text-blue-600' },
    { label: 'Course Enrollments', value: '1,840', change: '+24%', icon: BookOpenIcon, color: 'text-purple-600' },
    { label: 'Avg. Session Time', value: '42 min', change: '+6 min', icon: TrendingUpIcon, color: 'text-orange-600' }
];

const topCourses = [
    { rank: 1, title: 'Intro to Vue.js for Beginners', teacher: 'Chan Dara', enrollments: 1240, revenue: '$24,800' },
    { rank: 2, title: 'Mastering React & Tailwind', teacher: 'Chan Dara', enrollments: 890, revenue: '$35,600' },
    { rank: 3, title: 'IELTS Masterclass', teacher: 'Sok Sreymom', enrollments: 654, revenue: '$19,620' },
    { rank: 4, title: 'Python for Data Science', teacher: 'Lim Vanna', enrollments: 540, revenue: '$16,200' }
];
</script>

<template>
    <div class="space-y-8">
        <h2 class="text-2xl font-bold text-gray-900">Analytics</h2>

        <div class="grid grid-cols-2 lg:grid-cols-4 gap-6">
            <div v-for="(m, idx) in metrics" :key="idx"
                class="bg-white rounded-xl p-6 border border-gray-200 shadow-sm">
                <div :class="['mb-2', m.color]">
                    <component :is="m.icon" class="w-6 h-6" />
                </div>
                <p class="text-2xl font-bold text-gray-900">{{ m.value }}</p>
                <p class="text-sm text-gray-600 mt-1">{{ m.label }}</p>
                <p class="text-xs text-green-600 mt-1">{{ m.change }}</p>
            </div>
        </div>

        <div class="grid lg:grid-cols-2 gap-6">
            <div class="bg-white rounded-xl border border-gray-200 p-6">
                <h3 class="text-lg font-bold text-gray-900 mb-4">Revenue Trend</h3>
                <div
                    class="h-48 bg-gray-50 rounded-lg border-2 border-dashed border-gray-200 flex items-center justify-center">
                    <p class="text-gray-500 text-sm">Revenue chart — integrate with Chart.js</p>
                </div>
            </div>
            <div class="bg-white rounded-xl border border-gray-200 p-6">
                <h3 class="text-lg font-bold text-gray-900 mb-4">User Growth</h3>
                <div
                    class="h-48 bg-gray-50 rounded-lg border-2 border-dashed border-gray-200 flex items-center justify-center">
                    <p class="text-gray-500 text-sm">User growth chart — integrate with Chart.js</p>
                </div>
            </div>
        </div>

        <div class="bg-white rounded-xl border border-gray-200 shadow-sm">
            <div class="px-6 py-4 border-b border-gray-200">
                <h3 class="text-lg font-bold text-gray-900">Top Performing Courses</h3>
            </div>
            <table class="w-full text-sm">
                <thead class="bg-gray-50 border-b border-gray-200">
                    <tr>
                        <th class="px-6 py-3 text-left text-xs font-bold text-gray-500 uppercase">#</th>
                        <th class="px-6 py-3 text-left text-xs font-bold text-gray-500 uppercase">Course</th>
                        <th class="px-6 py-3 text-left text-xs font-bold text-gray-500 uppercase">Teacher</th>
                        <th class="px-6 py-3 text-right text-xs font-bold text-gray-500 uppercase">Enrollments</th>
                        <th class="px-6 py-3 text-right text-xs font-bold text-gray-500 uppercase">Revenue</th>
                    </tr>
                </thead>
                <tbody class="divide-y divide-gray-100">
                    <tr v-for="course in topCourses" :key="course.rank" class="hover:bg-gray-50">
                        <td class="px-6 py-4 font-bold text-gray-500">{{ course.rank }}</td>
                        <td class="px-6 py-4 font-medium text-gray-900">{{ course.title }}</td>
                        <td class="px-6 py-4 text-gray-600">{{ course.teacher }}</td>
                        <td class="px-6 py-4 text-right text-gray-900 font-medium">{{
                            course.enrollments.toLocaleString() }}</td>
                        <td class="px-6 py-4 text-right font-bold text-green-600">{{ course.revenue }}</td>
                    </tr>
                </tbody>
            </table>
        </div>
    </div>
</template>

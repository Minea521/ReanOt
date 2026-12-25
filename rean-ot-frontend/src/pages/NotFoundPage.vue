<script setup lang="ts">
import { Home as HomeIcon, Search as SearchIcon } from 'lucide-vue-next';
import Header from "../components/Header.vue";
import Footer from "../components/Footer.vue";
import CategoryNav from "../components/CategoryNav.vue";

</script>

<template>
    <Header />
    <CategoryNav />
    <div
        class="min-h-screen bg-gradient-to-br from-blue-50 via-white to-indigo-50 flex items-center justify-center px-4">
        <div class="max-w-2xl w-full text-center">
            <div class="mb-8">
                <h1 class="text-9xl font-bold text-blue-600 mb-4">404</h1>
                <div class="w-32 h-1 bg-blue-600 mx-auto rounded-full"></div>
            </div>
            <h2 class="text-3xl font-bold text-gray-900 mb-4">Page Not Found</h2>
            <p class="text-lg text-gray-600 mb-8 max-w-md mx-auto">
                Sorry, we couldn't find the page you're looking for. It might have been moved or deleted.
            </p>
            <div class="flex flex-col sm:flex-row gap-4 justify-center">
                <router-link to="/"
                    class="inline-flex items-center justify-center px-6 py-3 bg-blue-600 text-white font-bold rounded-lg hover:bg-blue-700 transition-colors shadow-md">
                    <HomeIcon class="w-5 h-5 mr-2" /> Go Home
                </router-link>
                <router-link to="/courses"
                    class="inline-flex items-center justify-center px-6 py-3 bg-white border-2 border-gray-300 text-gray-700 font-bold rounded-lg hover:bg-gray-50 transition-colors">
                    <SearchIcon class="w-5 h-5 mr-2" /> Browse Courses
                </router-link>
            </div>
            <div class="mt-12 pt-8 border-t border-gray-200">
                <p class="text-sm text-gray-600 mb-4">Need help finding something?</p>
                <div class="flex flex-wrap justify-center gap-4 text-sm">
                    <router-link to="/courses"
                        class="text-blue-600 hover:text-blue-700 font-medium">Courses</router-link>
                    <router-link to="/teachers"
                        class="text-blue-600 hover:text-blue-700 font-medium">Teachers</router-link>
                    <router-link to="/requests"
                        class="text-blue-600 hover:text-blue-700 font-medium">Requests</router-link>
                    <router-link to="/dashboard"
                        class="text-blue-600 hover:text-blue-700 font-medium">Dashboard</router-link>
                </div>
            </div>
        </div>
    </div>
    <Footer />
</template>

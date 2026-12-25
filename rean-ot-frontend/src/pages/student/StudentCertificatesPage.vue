<script setup lang="ts">
import { Award as AwardIcon, Download as DownloadIcon, Share2 as ShareIcon, Calendar as CalendarIcon } from 'lucide-vue-next';

const certificates = [
    { id: '1', courseName: 'English Conversation Masterclass', teacher: 'Sok Sreymom', completedDate: 'March 20, 2026', certificateId: 'CERT-2026-00456', grade: 'A', hoursCompleted: 4 }
];
</script>

<template>
    <div class="space-y-8">
        <h2 class="text-2xl font-bold text-gray-900">My Certificates</h2>

        <div v-if="certificates.length === 0" class="bg-white rounded-xl border border-gray-200 p-12 text-center">
            <AwardIcon class="w-16 h-16 text-gray-300 mx-auto mb-4" />
            <h3 class="text-xl font-bold text-gray-900 mb-2">No certificates yet</h3>
            <p class="text-gray-600">Complete a course to earn your first certificate!</p>
        </div>

        <div v-else class="space-y-6">
            <div v-for="cert in certificates" :key="cert.id"
                class="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
                <div class="bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-700 p-8 text-white text-center">
                    <AwardIcon class="w-16 h-16 mx-auto mb-4 text-yellow-300" />
                    <p class="text-sm uppercase tracking-widest text-blue-200 mb-2">Certificate of Completion</p>
                    <h3 class="text-2xl font-bold mb-2">{{ cert.courseName }}</h3>
                    <p class="text-blue-200">Taught by {{ cert.teacher }}</p>
                    <div class="mt-6 inline-flex items-center bg-white/20 backdrop-blur-sm px-4 py-2 rounded-full">
                        <span class="text-sm font-medium">Grade: {{ cert.grade }} • {{ cert.hoursCompleted }} hours
                            completed</span>
                    </div>
                </div>
                <div class="p-6">
                    <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
                        <div class="space-y-1">
                            <div class="flex items-center text-sm text-gray-600">
                                <CalendarIcon class="w-4 h-4 mr-2" /> Completed on {{ cert.completedDate }}
                            </div>
                            <p class="text-xs text-gray-500">Certificate ID: {{ cert.certificateId }}</p>
                        </div>
                        <div class="flex gap-3">
                            <button
                                class="inline-flex items-center px-4 py-2 bg-blue-600 text-white font-medium rounded-lg hover:bg-blue-700">
                                <DownloadIcon class="w-4 h-4 mr-2" /> Download PDF
                            </button>
                            <button
                                class="inline-flex items-center px-4 py-2 bg-white border border-gray-300 text-gray-700 font-medium rounded-lg hover:bg-gray-50">
                                <ShareIcon class="w-4 h-4 mr-2" /> Share
                            </button>
                        </div>
                    </div>
                    <div class="bg-green-50 border border-green-200 rounded-lg p-4 text-sm text-green-800">
                        <p class="font-medium">✓ This certificate is verified and can be shared with employers.</p>
                    </div>
                </div>
            </div>
        </div>
    </div>
</template>

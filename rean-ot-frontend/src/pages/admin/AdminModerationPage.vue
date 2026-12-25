<script setup lang="ts">
import { AlertTriangle as AlertTriangleIcon, CheckCircle as CheckCircleIcon, XCircle as XCircleIcon, Eye as EyeIcon } from 'lucide-vue-next';

const reports = [
    { id: '1', type: 'Inappropriate Content', target: 'Comment on Vue.js course', reporter: 'Sokha M.', date: '2 hours ago', status: 'pending', severity: 'medium' },
    { id: '2', type: 'Spam', target: 'Message from user Rithy P.', reporter: 'Vireak T.', date: '5 hours ago', status: 'pending', severity: 'low' },
    { id: '3', type: 'Copyright Violation', target: 'Course: Advanced Python', reporter: 'Lim V.', date: '1 day ago', status: 'resolved', severity: 'high' },
    { id: '4', type: 'Misleading Information', target: 'Review on React course', reporter: 'Bopha K.', date: '2 days ago', status: 'dismissed', severity: 'low' }
];

const severityStyle = (s: string) => ({ high: 'bg-red-100 text-red-700', medium: 'bg-yellow-100 text-yellow-700', low: 'bg-blue-100 text-blue-700' }[s] || '');
const statusStyle = (s: string) => ({ pending: 'bg-orange-100 text-orange-700', resolved: 'bg-green-100 text-green-700', dismissed: 'bg-gray-100 text-gray-600' }[s] || '');
</script>

<template>
    <div class="space-y-6">
        <div class="flex items-center justify-between">
            <h2 class="text-2xl font-bold text-gray-900">Content Moderation</h2>
            <div class="flex items-center gap-2">
                <span class="text-xs bg-orange-100 text-orange-700 font-bold px-2.5 py-1 rounded-full">
                    {{reports.filter(r => r.status === 'pending').length}} pending
                </span>
            </div>
        </div>

        <div class="space-y-4">
            <div v-for="report in reports" :key="report.id"
                class="bg-white rounded-xl border border-gray-200 shadow-sm p-5">
                <div class="flex items-start justify-between mb-3">
                    <div class="flex items-start gap-3">
                        <AlertTriangleIcon
                            :class="['w-5 h-5 mt-0.5 flex-shrink-0', report.severity === 'high' ? 'text-red-500' : report.severity === 'medium' ? 'text-yellow-500' : 'text-blue-500']" />
                        <div>
                            <div class="flex items-center gap-2 mb-1">
                                <span
                                    :class="['text-xs font-bold px-2.5 py-0.5 rounded-full', severityStyle(report.severity)]">{{
                                    report.severity }} severity</span>
                                <span
                                    :class="['text-xs font-bold px-2.5 py-0.5 rounded-full capitalize', statusStyle(report.status)]">{{
                                    report.status }}</span>
                            </div>
                            <h3 class="font-bold text-gray-900">{{ report.type }}</h3>
                            <p class="text-sm text-gray-600">{{ report.target }}</p>
                            <p class="text-xs text-gray-500 mt-1">Reported by {{ report.reporter }} • {{ report.date }}
                            </p>
                        </div>
                    </div>
                </div>
                <div v-if="report.status === 'pending'" class="flex gap-2 mt-3">
                    <button
                        class="inline-flex items-center px-3 py-1.5 bg-green-600 text-white text-xs font-bold rounded-lg hover:bg-green-700">
                        <CheckCircleIcon class="w-3.5 h-3.5 mr-1" /> Resolve
                    </button>
                    <button
                        class="inline-flex items-center px-3 py-1.5 bg-white border border-gray-300 text-gray-700 text-xs font-bold rounded-lg hover:bg-gray-50">
                        <EyeIcon class="w-3.5 h-3.5 mr-1" /> Review
                    </button>
                    <button
                        class="inline-flex items-center px-3 py-1.5 bg-white border border-red-300 text-red-600 text-xs font-bold rounded-lg hover:bg-red-50">
                        <XCircleIcon class="w-3.5 h-3.5 mr-1" /> Dismiss
                    </button>
                </div>
            </div>
        </div>
    </div>
</template>

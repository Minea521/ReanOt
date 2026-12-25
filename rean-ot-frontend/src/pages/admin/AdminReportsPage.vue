<script setup lang="ts">
import { ref, computed } from "vue";
import { AlertCircle, CheckCircle, XCircle } from "lucide-vue-next";

const filterStatus = ref("all");
const reports = [
    { id: "RPT-001", reportedBy: "Sokha M.", item: "Course Review", reason: "Inappropriate language", date: "Jan 25, 2024", status: "open" as const },
    { id: "RPT-002", reportedBy: "Vireak T.", item: "User Profile", reason: "Spam content", date: "Jan 24, 2024", status: "open" as const },
    { id: "RPT-003", reportedBy: "Bopha K.", item: "Course Content", reason: "Copyright violation", date: "Jan 23, 2024", status: "resolved" as const },
    { id: "RPT-004", reportedBy: "Rithy P.", item: "Message", reason: "Harassment", date: "Jan 22, 2024", status: "dismissed" as const },
];

const filteredReports = computed(() =>
    filterStatus.value === "all" ? reports : reports.filter((r) => r.status === filterStatus.value)
);

const notify = (msg: string) => window.alert(msg);
</script>

<template>
    <div class="mx-auto max-w-7xl">
        <h1 class="mb-8 text-2xl font-bold text-gray-900">Reports & Flags</h1>

        <div class="mb-6 flex gap-4">
            <select v-model="filterStatus"
                class="rounded-lg border border-gray-300 px-4 py-3 focus:outline-none focus:ring-2 focus:ring-red-500">
                <option value="all">All Reports</option>
                <option value="open">Open</option>
                <option value="resolved">Resolved</option>
                <option value="dismissed">Dismissed</option>
            </select>
        </div>

        <div class="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
            <div class="overflow-x-auto">
                <table class="w-full">
                    <thead class="border-b border-gray-200 bg-gray-50">
                        <tr>
                            <th class="px-6 py-3 text-left text-xs font-bold uppercase text-gray-700">Report ID</th>
                            <th class="px-6 py-3 text-left text-xs font-bold uppercase text-gray-700">Reported By</th>
                            <th class="px-6 py-3 text-left text-xs font-bold uppercase text-gray-700">Item</th>
                            <th class="px-6 py-3 text-left text-xs font-bold uppercase text-gray-700">Reason</th>
                            <th class="px-6 py-3 text-left text-xs font-bold uppercase text-gray-700">Date</th>
                            <th class="px-6 py-3 text-left text-xs font-bold uppercase text-gray-700">Status</th>
                            <th class="px-6 py-3 text-left text-xs font-bold uppercase text-gray-700">Actions</th>
                        </tr>
                    </thead>
                    <tbody class="divide-y divide-gray-200">
                        <tr v-for="report in filteredReports" :key="report.id" class="hover:bg-gray-50">
                            <td class="whitespace-nowrap px-6 py-4">
                                <span class="font-mono text-sm text-gray-900">{{ report.id }}</span>
                            </td>
                            <td class="whitespace-nowrap px-6 py-4">
                                <span class="text-sm text-gray-900">{{ report.reportedBy }}</span>
                            </td>
                            <td class="whitespace-nowrap px-6 py-4">
                                <span class="text-sm text-gray-600">{{ report.item }}</span>
                            </td>
                            <td class="px-6 py-4">
                                <span class="text-sm text-gray-600">{{ report.reason }}</span>
                            </td>
                            <td class="whitespace-nowrap px-6 py-4">
                                <span class="text-sm text-gray-600">{{ report.date }}</span>
                            </td>
                            <td class="whitespace-nowrap px-6 py-4">
                                <span v-if="report.status === 'open'"
                                    class="inline-flex w-fit items-center rounded-full bg-amber-100 px-2.5 py-1 text-xs font-bold text-amber-700">
                                    <AlertCircle class="mr-1 h-3 w-3" />
                                    Open
                                </span>
                                <span v-else-if="report.status === 'resolved'"
                                    class="inline-flex w-fit items-center rounded-full bg-green-100 px-2.5 py-1 text-xs font-bold text-green-700">
                                    <CheckCircle class="mr-1 h-3 w-3" />
                                    Resolved
                                </span>
                                <span v-else
                                    class="inline-flex w-fit items-center rounded-full bg-gray-100 px-2.5 py-1 text-xs font-bold text-gray-700">
                                    <XCircle class="mr-1 h-3 w-3" />
                                    Dismissed
                                </span>
                            </td>
                            <td class="whitespace-nowrap px-6 py-4">
                                <div v-if="report.status === 'open'" class="flex gap-2">
                                    <button type="button"
                                        class="rounded-lg bg-green-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-green-700"
                                        @click="notify(`Report ${report.id} resolved.`)">
                                        Resolve
                                    </button>
                                    <button type="button"
                                        class="rounded-lg bg-gray-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-gray-700"
                                        @click="notify(`Report ${report.id} dismissed.`)">
                                        Dismiss
                                    </button>
                                </div>
                            </td>
                        </tr>
                    </tbody>
                </table>
            </div>
        </div>
    </div>
</template>

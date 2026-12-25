<script setup lang="ts">
import { ref, computed } from "vue";
import { CreditCard, DollarSign, RefreshCw, TrendingUp } from "lucide-vue-next";

const filterStatus = ref("all");
const stats = {
    totalRevenue: 45280.5,
    totalTransactions: 1847,
    refundRate: 2.3,
    avgOrderValue: 24.5,
};

const transactions = [
    { id: "TXN-001", student: "Sokha M.", item: "Intro to Vue.js", amount: 19.99, method: "Credit Card", date: "Jan 25, 2024", status: "completed" as const },
    { id: "TXN-002", student: "Vireak T.", item: "Python Masterclass", amount: 29.99, method: "PayPal", date: "Jan 25, 2024", status: "completed" as const },
    { id: "TXN-003", student: "Bopha K.", item: "UI/UX Design", amount: 34.99, method: "ABA Pay", date: "Jan 24, 2024", status: "refunded" as const },
    { id: "TXN-004", student: "Rithy P.", item: "IELTS Speaking", amount: 24.99, method: "Wing", date: "Jan 24, 2024", status: "pending" as const },
];

const filteredTransactions = computed(() =>
    filterStatus.value === "all" ? transactions : transactions.filter((t) => t.status === filterStatus.value)
);
</script>

<template>
    <div class="mx-auto max-w-7xl">
        <h1 class="mb-8 text-2xl font-bold text-gray-900">Transactions</h1>

        <div class="mb-8 grid gap-4 sm:grid-cols-4">
            <div class="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
                <div class="mb-2 flex h-10 w-10 items-center justify-center rounded-lg bg-green-100">
                    <DollarSign class="h-5 w-5 text-green-600" />
                </div>
                <p class="text-2xl font-bold text-gray-900">${{ stats.totalRevenue.toLocaleString() }}</p>
                <p class="text-sm font-medium text-gray-600">Total Revenue</p>
            </div>
            <div class="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
                <div class="mb-2 flex h-10 w-10 items-center justify-center rounded-lg bg-blue-100">
                    <CreditCard class="h-5 w-5 text-blue-600" />
                </div>
                <p class="text-2xl font-bold text-gray-900">{{ stats.totalTransactions }}</p>
                <p class="text-sm font-medium text-gray-600">Total Transactions</p>
            </div>
            <div class="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
                <div class="mb-2 flex h-10 w-10 items-center justify-center rounded-lg bg-red-100">
                    <RefreshCw class="h-5 w-5 text-red-600" />
                </div>
                <p class="text-2xl font-bold text-gray-900">{{ stats.refundRate }}%</p>
                <p class="text-sm font-medium text-gray-600">Refund Rate</p>
            </div>
            <div class="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
                <div class="mb-2 flex h-10 w-10 items-center justify-center rounded-lg bg-purple-100">
                    <TrendingUp class="h-5 w-5 text-purple-600" />
                </div>
                <p class="text-2xl font-bold text-gray-900">${{ stats.avgOrderValue }}</p>
                <p class="text-sm font-medium text-gray-600">Avg Order Value</p>
            </div>
        </div>

        <div class="mb-6 flex gap-4">
            <select v-model="filterStatus"
                class="rounded-lg border border-gray-300 px-4 py-3 focus:outline-none focus:ring-2 focus:ring-red-500">
                <option value="all">All Status</option>
                <option value="completed">Completed</option>
                <option value="pending">Pending</option>
                <option value="refunded">Refunded</option>
            </select>
        </div>

        <div class="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
            <div class="overflow-x-auto">
                <table class="w-full">
                    <thead class="border-b border-gray-200 bg-gray-50">
                        <tr>
                            <th class="px-6 py-3 text-left text-xs font-bold uppercase text-gray-700">ID</th>
                            <th class="px-6 py-3 text-left text-xs font-bold uppercase text-gray-700">Student</th>
                            <th class="px-6 py-3 text-left text-xs font-bold uppercase text-gray-700">Item</th>
                            <th class="px-6 py-3 text-left text-xs font-bold uppercase text-gray-700">Amount</th>
                            <th class="px-6 py-3 text-left text-xs font-bold uppercase text-gray-700">Method</th>
                            <th class="px-6 py-3 text-left text-xs font-bold uppercase text-gray-700">Date</th>
                            <th class="px-6 py-3 text-left text-xs font-bold uppercase text-gray-700">Status</th>
                        </tr>
                    </thead>
                    <tbody class="divide-y divide-gray-200">
                        <tr v-for="txn in filteredTransactions" :key="txn.id" class="hover:bg-gray-50">
                            <td class="whitespace-nowrap px-6 py-4">
                                <span class="font-mono text-sm text-gray-900">{{ txn.id }}</span>
                            </td>
                            <td class="whitespace-nowrap px-6 py-4">
                                <span class="text-sm text-gray-900">{{ txn.student }}</span>
                            </td>
                            <td class="px-6 py-4">
                                <span class="text-sm text-gray-600">{{ txn.item }}</span>
                            </td>
                            <td class="whitespace-nowrap px-6 py-4">
                                <span class="text-sm font-medium text-gray-900">${{ txn.amount }}</span>
                            </td>
                            <td class="whitespace-nowrap px-6 py-4">
                                <span class="text-sm text-gray-600">{{ txn.method }}</span>
                            </td>
                            <td class="whitespace-nowrap px-6 py-4">
                                <span class="text-sm text-gray-600">{{ txn.date }}</span>
                            </td>
                            <td class="whitespace-nowrap px-6 py-4">
                                <span v-if="txn.status === 'completed'"
                                    class="rounded-full bg-green-100 px-2.5 py-1 text-xs font-bold text-green-700">Completed</span>
                                <span v-else-if="txn.status === 'pending'"
                                    class="rounded-full bg-amber-100 px-2.5 py-1 text-xs font-bold text-amber-700">Pending</span>
                                <span v-else
                                    class="rounded-full bg-red-100 px-2.5 py-1 text-xs font-bold text-red-700">Refunded</span>
                            </td>
                        </tr>
                    </tbody>
                </table>
            </div>
        </div>
    </div>
</template>

<script setup lang="ts">
import { ref } from "vue";
import { Plus, Pencil, Ban } from "lucide-vue-next";

const showModal = ref(false);
const promotions = [
    { code: "WELCOME10", discount: 10, used: 245, maxUses: 1000, expiry: "Mar 31, 2024", status: "active" as const },
    { code: "SUMMER25", discount: 25, used: 89, maxUses: 500, expiry: "Jun 30, 2024", status: "active" as const },
    { code: "EXPIRED50", discount: 50, used: 150, maxUses: 200, expiry: "Dec 31, 2023", status: "expired" as const },
    { code: "DISABLED20", discount: 20, used: 0, maxUses: 100, expiry: "Apr 30, 2024", status: "disabled" as const },
];

const notify = (msg: string) => window.alert(msg);
</script>

<template>
    <div class="mx-auto max-w-7xl">
        <div class="mb-8 flex items-center justify-between">
            <div>
                <h1 class="mb-2 text-2xl font-bold text-gray-900">Promotions</h1>
                <p class="text-gray-600">Manage coupon codes and promotional campaigns</p>
            </div>
            <button type="button"
                class="flex items-center rounded-lg bg-red-600 px-5 py-2.5 font-bold text-white shadow-sm transition-colors hover:bg-red-700"
                @click="showModal = true">
                <Plus class="mr-2 h-5 w-5" />
                Create Promotion
            </button>
        </div>

        <div class="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
            <div class="overflow-x-auto">
                <table class="w-full">
                    <thead class="border-b border-gray-200 bg-gray-50">
                        <tr>
                            <th class="px-6 py-3 text-left text-xs font-bold uppercase text-gray-700">Code</th>
                            <th class="px-6 py-3 text-left text-xs font-bold uppercase text-gray-700">Discount</th>
                            <th class="px-6 py-3 text-left text-xs font-bold uppercase text-gray-700">Usage</th>
                            <th class="px-6 py-3 text-left text-xs font-bold uppercase text-gray-700">Expiry</th>
                            <th class="px-6 py-3 text-left text-xs font-bold uppercase text-gray-700">Status</th>
                            <th class="px-6 py-3 text-left text-xs font-bold uppercase text-gray-700">Actions</th>
                        </tr>
                    </thead>
                    <tbody class="divide-y divide-gray-200">
                        <tr v-for="(promo, idx) in promotions" :key="idx" class="hover:bg-gray-50">
                            <td class="whitespace-nowrap px-6 py-4">
                                <span class="font-mono text-sm font-bold text-gray-900">{{ promo.code }}</span>
                            </td>
                            <td class="whitespace-nowrap px-6 py-4">
                                <span class="text-sm font-medium text-gray-900">{{ promo.discount }}% off</span>
                            </td>
                            <td class="whitespace-nowrap px-6 py-4">
                                <span class="text-sm text-gray-600">{{ promo.used }} / {{ promo.maxUses }}</span>
                            </td>
                            <td class="whitespace-nowrap px-6 py-4">
                                <span class="text-sm text-gray-600">{{ promo.expiry }}</span>
                            </td>
                            <td class="whitespace-nowrap px-6 py-4">
                                <span v-if="promo.status === 'active'"
                                    class="rounded-full bg-green-100 px-2.5 py-1 text-xs font-bold text-green-700">Active</span>
                                <span v-else-if="promo.status === 'expired'"
                                    class="rounded-full bg-gray-100 px-2.5 py-1 text-xs font-bold text-gray-700">Expired</span>
                                <span v-else
                                    class="rounded-full bg-red-100 px-2.5 py-1 text-xs font-bold text-red-700">Disabled</span>
                            </td>
                            <td class="whitespace-nowrap px-6 py-4">
                                <div class="flex gap-2">
                                    <button type="button"
                                        class="rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-xs font-bold text-gray-700 hover:bg-gray-50"
                                        @click="notify(`Editing ${promo.code}...`)">
                                        <Pencil class="h-4 w-4" />
                                    </button>
                                    <button v-if="promo.status === 'active'" type="button"
                                        class="rounded-lg bg-red-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-red-700"
                                        @click="notify(`${promo.code} disabled.`)">
                                        <Ban class="h-4 w-4" />
                                    </button>
                                </div>
                            </td>
                        </tr>
                    </tbody>
                </table>
            </div>
        </div>

        <div v-if="showModal" class="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
            @click.self="showModal = false">
            <div class="w-full max-w-md rounded-2xl bg-white p-8" @click.stop>
                <h2 class="mb-6 text-xl font-bold text-gray-900">Create Promotion</h2>
                <div class="mb-6 space-y-4">
                    <input type="text" placeholder="Coupon Code"
                        class="w-full rounded-lg border border-gray-300 px-4 py-3" />
                    <input type="number" placeholder="Discount %"
                        class="w-full rounded-lg border border-gray-300 px-4 py-3" />
                    <input type="number" placeholder="Max Uses"
                        class="w-full rounded-lg border border-gray-300 px-4 py-3" />
                    <input type="date" class="w-full rounded-lg border border-gray-300 px-4 py-3" />
                </div>
                <div class="flex gap-3">
                    <button type="button"
                        class="flex-1 rounded-lg border border-gray-300 px-4 py-3 font-medium text-gray-700 hover:bg-gray-50"
                        @click="showModal = false">
                        Cancel
                    </button>
                    <button type="button"
                        class="flex-1 rounded-lg bg-red-600 px-4 py-3 font-bold text-white hover:bg-red-700" @click="
                            notify('Promotion created!');
                        showModal = false;
                        ">
                        Create
                    </button>
                </div>
            </div>
        </div>
    </div>
</template>

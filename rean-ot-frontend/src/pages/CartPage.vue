<script setup lang="ts">
import { ref, computed, onMounted, watch } from "vue";
import { useRouter } from "vue-router";
import Header from "../components/Header.vue";
import Footer from "../components/Footer.vue";
import CategoryNav from "../components/CategoryNav.vue";

import {
    Trash2 as Trash2Icon,
    Tag as TagIcon,
    ShoppingBag as ShoppingBagIcon,
    Star as StarIcon,
    PlayCircle as PlayCircleIcon,
    ShieldCheck as ShieldCheckIcon,
    Lock as LockIcon,
    Heart as HeartIcon,
    ArrowRight as ArrowRightIcon,
    Clock as ClockIcon,
    BarChart2 as BarChart2Icon,
} from "lucide-vue-next";
import { apiFetch } from "../composables/api";
import { useAuth } from "../composables/useAuth.ts";

const router = useRouter();
const { isLoggedIn } = useAuth();

type CartLine = {
    courseId: string;
    title: string;
    teacher: string;
    price: number;
    thumbnailGradient: string;
    rating: number;
    duration: string;
    lessons: number;
    level: string;
    bestseller: boolean;
    originalPrice: number;
};

const cartItems = ref<CartLine[]>([]);
const loadError = ref("");
const loading = ref(true);

const recommendedCourses = [
    {
        id: "101",
        title: "Advanced React Patterns",
        teacher: "Sokha M.",
        price: 24.99,
        originalPrice: 79.99,
        rating: 4.9,
        reviews: 890,
        thumbnailGradient: "from-indigo-500 to-purple-600",
    },
    {
        id: "102",
        title: "UI/UX Design Fundamentals",
        teacher: "Kosal T.",
        price: 14.99,
        originalPrice: 59.99,
        rating: 4.7,
        reviews: 2100,
        thumbnailGradient: "from-rose-400 to-orange-500",
    },
];

const couponCode = ref("");
const isCouponApplied = ref(false);

async function refreshCart() {
    if (!isLoggedIn.value) {
        cartItems.value = [];
        loading.value = false;
        return;
    }
    loading.value = true;
    loadError.value = "";
    try {
        const res = await apiFetch("/api/cart");
        if (!res.ok) throw new Error("cart");
        const body = (await res.json()) as {
            items: Array<{
                courseId: string;
                course: {
                    title: string;
                    teacherName: string;
                    price: number;
                    thumbnailGradient: string;
                };
            }>;
        };
        cartItems.value = body.items.map((i) => ({
            courseId: i.courseId,
            title: i.course.title,
            teacher: i.course.teacherName,
            price: i.course.price,
            originalPrice: Math.round(i.course.price * 2.2 * 100) / 100,
            thumbnailGradient: i.course.thumbnailGradient,
            rating: 4.8,
            duration: "—",
            lessons: 0,
            level: "All levels",
            bestseller: false,
        }));
    } catch {
        loadError.value = "Could not load your cart.";
        cartItems.value = [];
    } finally {
        loading.value = false;
    }
}

onMounted(refreshCart);
watch(isLoggedIn, () => refreshCart());

const subtotal = computed(() => cartItems.value.reduce((s, i) => s + i.price, 0));
const originalTotal = computed(() => cartItems.value.reduce((s, i) => s + i.originalPrice, 0));
const discount = computed(() => (isCouponApplied.value ? subtotal.value * 0.1 : 0));
const total = computed(() => subtotal.value - discount.value);
const totalSavings = computed(() => originalTotal.value - total.value);

const removeItem = async (courseId: string) => {
    if (!isLoggedIn.value) return;
    await apiFetch(`/api/cart/items/${courseId}`, { method: "DELETE" });
    await refreshCart();
};

const saveForLater = (courseId: string, title: string) => {
    removeItem(courseId);
    alert(`"${title}" saved for later!`);
};

const applyCoupon = () => {
    if (couponCode.value.trim()) isCouponApplied.value = true;
};

const goCheckout = () => {
    if (!isLoggedIn.value) {
        router.push({ path: "/login", query: { redirect: "/cart" } });
        return;
    }
    router.push("/checkout");
};
</script>

<template>
    <Header />
    <CategoryNav />
    <div class="min-h-screen bg-gray-50 py-10">
        <div class="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <p v-if="!isLoggedIn" class="mb-6 rounded-lg bg-amber-50 px-4 py-3 text-sm text-amber-900">
                <router-link to="/login" class="font-semibold text-blue-600 underline">Sign in</router-link>
                to view your cart from any device.
            </p>
            <p v-else-if="loadError" class="mb-6 text-sm text-red-600">{{ loadError }}</p>
            <p v-else-if="loading" class="mb-6 text-sm text-gray-600">Loading cart…</p>

            <h1 class="mb-8 text-3xl font-bold text-gray-900">Shopping Cart</h1>
            <div class="flex flex-col gap-8 lg:flex-row">
                <div class="flex flex-col gap-6 lg:w-2/3">
                    <p class="font-medium text-gray-600">
                        {{ cartItems.length }} {{ cartItems.length === 1 ? "Course" : "Courses" }} in Cart
                    </p>

                    <div v-if="isLoggedIn && !loading && cartItems.length === 0"
                        class="rounded-2xl border border-gray-200 bg-white p-16 text-center">
                        <div class="mx-auto mb-6 flex h-24 w-24 items-center justify-center rounded-full bg-blue-50">
                            <ShoppingBagIcon class="h-12 w-12 text-blue-300" />
                        </div>
                        <h3 class="mb-3 text-2xl font-bold text-gray-900">Your cart is empty</h3>
                        <p class="mx-auto mb-8 max-w-md text-gray-500">Browse courses and add them here—items are stored
                            in the database for your account.</p>
                        <router-link to="/courses"
                            class="inline-flex items-center rounded-xl bg-blue-600 px-8 py-4 font-bold text-white transition-colors hover:bg-blue-700">
                            Explore Courses
                            <ArrowRightIcon class="ml-2 h-5 w-5" />
                        </router-link>
                    </div>

                    <div v-else class="space-y-4">
                        <div v-for="item in cartItems" :key="item.courseId"
                            class="flex flex-col gap-6 rounded-2xl border border-gray-200 bg-white p-4 transition-shadow hover:shadow-md sm:flex-row sm:p-6">
                            <div
                                :class="`flex h-32 w-full flex-shrink-0 items-center justify-center rounded-xl bg-gradient-to-br sm:w-40 ${item.thumbnailGradient}`">
                                <PlayCircleIcon class="h-10 w-10 text-white/80" />
                            </div>
                            <div class="flex flex-grow flex-col justify-between">
                                <div>
                                    <div class="mb-1 flex items-start justify-between">
                                        <h3 class="pr-4 text-lg font-bold text-gray-900">{{ item.title }}</h3>
                                        <div class="flex-shrink-0 text-right">
                                            <p class="text-xl font-bold text-blue-600">${{ item.price.toFixed(2) }}</p>
                                            <p class="text-sm text-gray-400 line-through">${{
                                                item.originalPrice.toFixed(2) }}</p>
                                        </div>
                                    </div>
                                    <p class="mb-3 text-sm text-gray-500">By {{ item.teacher }}</p>
                                    <div class="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-gray-600">
                                        <span v-if="item.bestseller"
                                            class="rounded-sm bg-amber-100 px-2 py-0.5 text-xs font-bold text-amber-800">Bestseller</span>
                                        <span class="flex items-center font-bold text-amber-500">{{ item.rating }}
                                            <StarIcon class="ml-1 h-3.5 w-3.5 fill-current" />
                                        </span>
                                        <span class="flex items-center">
                                            <ClockIcon class="mr-1 h-3.5 w-3.5 text-gray-400" />{{ item.duration }}
                                        </span>
                                        <span class="flex items-center">
                                            <PlayCircleIcon class="mr-1 h-3.5 w-3.5 text-gray-400" />{{ item.lessons }}
                                            lessons
                                        </span>
                                        <span class="flex items-center">
                                            <BarChart2Icon class="mr-1 h-3.5 w-3.5 text-gray-400" />{{ item.level }}
                                        </span>
                                    </div>
                                </div>
                                <div class="mt-4 flex items-center gap-4 border-t border-gray-100 pt-4">
                                    <button type="button"
                                        class="flex items-center text-sm text-gray-500 hover:text-red-600"
                                        @click="removeItem(item.courseId)">
                                        <Trash2Icon class="mr-1.5 h-4 w-4" /> Remove
                                    </button>
                                    <button type="button"
                                        class="flex items-center text-sm text-gray-500 hover:text-blue-600"
                                        @click="saveForLater(item.courseId, item.title)">
                                        <HeartIcon class="mr-1.5 h-4 w-4" /> Save for later
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>

                    <div v-if="cartItems.length > 0" class="mt-4">
                        <h3 class="mb-6 text-xl font-bold text-gray-900">You might also like</h3>
                        <div class="grid gap-6 sm:grid-cols-2">
                            <div v-for="course in recommendedCourses" :key="course.id"
                                class="flex flex-col overflow-hidden rounded-xl border border-gray-200 bg-white transition-shadow hover:shadow-md">
                                <div :class="`h-24 bg-gradient-to-br ${course.thumbnailGradient}`"></div>
                                <div class="flex flex-grow flex-col p-4">
                                    <h4 class="mb-2 font-bold text-gray-900">{{ course.title }}</h4>
                                    <p class="mb-3 text-sm text-gray-600">By {{ course.teacher }}</p>
                                    <div class="mt-auto flex items-center justify-between">
                                        <span class="font-bold text-blue-600">${{ course.price.toFixed(2) }}</span>
                                        <span class="text-xs text-gray-500">{{ course.rating }} ★ ({{ course.reviews
                                            }})</span>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                <div class="lg:w-1/3">
                    <div class="sticky top-24 rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
                        <h2 class="mb-4 text-lg font-bold text-gray-900">Order Summary</h2>
                        <div class="mb-4 border-b border-gray-200 pb-4">
                            <div class="mb-2 flex items-center rounded-lg border border-gray-200 bg-gray-50 px-3 py-2">
                                <TagIcon class="mr-2 h-4 w-4 text-gray-500" />
                                <input v-model="couponCode" type="text" placeholder="Coupon code"
                                    class="flex-grow bg-transparent text-sm focus:outline-none" />
                                <button type="button" class="text-sm font-semibold text-blue-600 hover:text-blue-700"
                                    @click="applyCoupon">Apply</button>
                            </div>
                        </div>
                        <div class="space-y-2 text-sm text-gray-700">
                            <div class="flex justify-between">
                                <span>Subtotal</span><span class="font-medium">${{ subtotal.toFixed(2) }}</span>
                            </div>
                            <div v-if="isCouponApplied" class="flex justify-between text-green-600">
                                <span>Discount (10%)</span><span>- ${{ discount.toFixed(2) }}</span>
                            </div>
                            <div
                                class="flex justify-between border-t border-gray-200 pt-3 text-base font-bold text-gray-900">
                                <span>Total</span><span>${{ total.toFixed(2) }}</span>
                            </div>
                            <p v-if="totalSavings > 0" class="text-xs text-gray-500">You save ${{
                                totalSavings.toFixed(2) }} vs list price</p>
                        </div>
                        <button type="button"
                            class="mt-6 flex w-full items-center justify-center rounded-xl bg-blue-600 py-4 font-bold text-white transition-colors hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                            :disabled="!isLoggedIn || cartItems.length === 0" @click="goCheckout">
                            <LockIcon class="mr-2 h-4 w-4" /> Proceed to Checkout
                        </button>
                        <div class="mt-4 flex items-center justify-center text-xs text-gray-500">
                            <ShieldCheckIcon class="mr-1 h-4 w-4 text-green-600" /> Secure checkout (demo — no real
                            payment)
                        </div>
                    </div>
                </div>
            </div>
        </div>
    </div>
    <Footer />
</template>

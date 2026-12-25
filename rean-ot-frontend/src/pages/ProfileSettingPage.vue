<script setup lang="ts">
import { ref, reactive, onMounted, computed } from 'vue';
import { 
  User as UserIcon, Mail as MailIcon, Phone as PhoneIcon, 
  MapPin as MapPinIcon, Globe as GlobeIcon, Camera as CameraIcon, 
  Bell as BellIcon, Lock as LockIcon, CreditCard as CreditCardIcon,
  X as XIcon, Plus as PlusIcon,
  Tag as TagIcon
} from 'lucide-vue-next';
import Header from '@/components/Header.vue';
import Footer from '@/components/Footer.vue';
import { useAuth } from '@/composables/useAuth';
import { useTeachers } from '@/composables/teachers';
import { apiFetch } from '@/composables/api';

const { user, updateProfile } = useAuth();
const { teacherProfile, fetchMyTeacherProfile, updateTeacherProfile } = useTeachers();

const activeTab = ref('profile');
const tabs = [
    { id: 'profile', name: 'Profile', icon: UserIcon },
    { id: 'account', name: 'Account', icon: LockIcon },
    { id: 'notifications', name: 'Notifications', icon: BellIcon },
    { id: 'payment', name: 'Payment', icon: CreditCardIcon }
];

const form = reactive({
    name: '',
    email: '',
    phone: '',
    bio: '',
    subjects: [] as string[]
});

const newSubject = ref('');
const uploadingAvatar = ref(false);
const saving = ref(false);
const message = ref({ text: '', type: '' });

onMounted(async () => {
    if (user.value) {
        form.name = user.value.name;
        form.email = user.value.email;
        
        if (user.value.role === 'teacher') {
            await fetchMyTeacherProfile();
            if (teacherProfile.value) {
                form.phone = teacherProfile.value.phone || '';
                form.bio = teacherProfile.value.bio || '';
                form.subjects = [...(teacherProfile.value.subjects || [])];
            }
        }
    }
});

const handleAvatarUpload = async (event: Event) => {
    const target = event.target as HTMLInputElement;
    const file = target.files?.[0];
    if (!file) return;

    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
        alert('Please select a PNG, JPEG or WebP image');
        return;
    }
    if (file.size > 2 * 1024 * 1024) {
        alert('Image must be 2MB or smaller');
        return;
    }

    uploadingAvatar.value = true;
    try {
        // 1. Get a presigned URL (the backend picks the file name; the size is part of the signature)
        const params = new URLSearchParams({ category: 'avatars', contentType: file.type, size: String(file.size) });
        const presignRes = await apiFetch(`/api/storage/presign-upload?${params}`);
        if (!presignRes.ok) {
            const j = await presignRes.json().catch(() => ({}));
            throw new Error(j.message || 'Failed to get upload URL');
        }
        const { uploadUrl, key: secureKey } = await presignRes.json();

        // 2. Upload to MinIO
        const uploadRes = await fetch(uploadUrl, {
            method: 'PUT',
            body: file,
            headers: { 'Content-Type': file.type }
        });
        if (!uploadRes.ok) throw new Error('Failed to upload image');

        // 3. Update profile with key
        await updateProfile({ avatar: secureKey });
        
        message.value = { text: 'Avatar updated successfully', type: 'success' };
    } catch (e: any) {
        console.error(e);
        alert('Failed to upload avatar: ' + e.message);
    } finally {
        uploadingAvatar.value = false;
    }
};

const addSubject = () => {
    const val = newSubject.value.trim();
    if (val && !form.subjects.includes(val)) {
        form.subjects.push(val);
        newSubject.value = '';
    }
};

const removeSubject = (index: number) => {
    form.subjects.splice(index, 1);
};

const submitProfile = async () => {
    saving.value = true;
    message.value = { text: '', type: '' };
    try {
        // Always update basic info
        await updateProfile({ name: form.name });

        // Update teacher info if applicable
        if (user.value?.role === 'teacher') {
            await updateTeacherProfile({
                phone: form.phone,
                bio: form.bio,
                subjects: form.subjects
            });
        }

        message.value = { text: 'Profile updated successfully', type: 'success' };
    } catch (e: any) {
        message.value = { text: e.message || 'Failed to update profile', type: 'error' };
    } finally {
        saving.value = false;
    }
};

const notifPrefs = ref({ courseUpdates: true, messages: true, promotions: false });
</script>

<template>
    <Header />
    <div class="bg-gray-50 min-h-screen py-8">
        <div class="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
            <h1 class="text-3xl font-bold text-gray-900 mb-8">Settings</h1>

            <div class="grid lg:grid-cols-4 gap-8">
                <!-- Tab Sidebar -->
                <div class="lg:col-span-1">
                    <div class="bg-white rounded-xl border border-gray-200 p-2 shadow-sm">
                        <button v-for="tab in tabs" :key="tab.id" @click="activeTab = tab.id"
                            :class="['w-full flex items-center px-4 py-3 rounded-lg text-left transition-all', activeTab === tab.id ? 'bg-blue-600 text-white font-bold shadow-md shadow-blue-100' : 'text-gray-600 hover:bg-gray-50']">
                            <component :is="tab.icon" class="w-5 h-5 mr-3" :class="activeTab === tab.id ? 'text-white' : 'text-gray-400'" />
                            {{ tab.name }}
                        </button>
                    </div>
                </div>

                <!-- Content -->
                <div class="lg:col-span-3">
                    <div v-if="message.text" :class="['mb-6 p-4 rounded-xl border font-medium flex items-center', message.type === 'success' ? 'bg-green-50 border-green-200 text-green-700' : 'bg-red-50 border-red-200 text-red-700']">
                        <span v-if="message.type === 'success'">✅</span>
                        <span v-else>⚠️</span>
                        <span class="ml-2">{{ message.text }}</span>
                    </div>

                    <!-- Profile Tab -->
                    <div v-if="activeTab === 'profile'" class="bg-white rounded-xl border border-gray-200 p-8 shadow-sm">
                        <div class="flex justify-between items-start mb-8">
                            <div>
                                <h2 class="text-2xl font-bold text-gray-900">Profile Information</h2>
                                <p class="text-gray-500 text-sm mt-1">Manage your public identity and contact details.</p>
                            </div>
                            <div v-if="user?.role === 'teacher'" class="px-3 py-1 bg-emerald-100 text-emerald-700 rounded-full text-xs font-black uppercase tracking-widest border border-emerald-200">
                                Verified Teacher
                            </div>
                        </div>

                        <div class="mb-10">
                            <label class="block text-sm font-bold text-gray-700 mb-4 uppercase tracking-wider">Profile Photo</label>
                            <div class="flex items-center gap-8">
                                <div class="relative group">
                                    <div v-if="user?.avatarUrl" class="w-28 h-28 rounded-2xl overflow-hidden border-4 border-white shadow-xl">
                                        <img :src="user.avatarUrl" class="w-full h-full object-cover" />
                                    </div>
                                    <div v-else :class="['w-28 h-28 rounded-2xl flex items-center justify-center text-white font-black text-4xl border-4 border-white shadow-xl transition-transform group-hover:scale-105', user?.avatarColor || 'bg-blue-600']">
                                        {{ user?.avatar }}
                                    </div>
                                    <div v-if="uploadingAvatar" class="absolute inset-0 bg-black/50 rounded-2xl flex items-center justify-center">
                                        <div class="w-6 h-6 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                                    </div>
                                </div>
                                <div>
                                    <div class="flex flex-col gap-2">
                                        <label class="px-5 py-2.5 bg-white border-2 border-gray-200 text-gray-700 text-sm font-bold rounded-xl hover:border-blue-600 hover:text-blue-600 transition-all cursor-pointer flex items-center justify-center shadow-sm">
                                            <CameraIcon class="w-4 h-4 mr-2" />
                                            Update Avatar
                                            <input type="file" class="hidden" accept="image/*" @change="handleAvatarUpload" :disabled="uploadingAvatar" />
                                        </label>
                                        <p class="text-[10px] text-gray-400 font-medium text-center uppercase tracking-widest">JPG, PNG • Max 5MB</p>
                                    </div>
                                </div>
                            </div>
                        </div>

                        <form class="space-y-8" @submit.prevent="submitProfile">
                            <div class="grid md:grid-cols-2 gap-8">
                                <div>
                                    <label class="block text-xs font-black text-gray-500 uppercase tracking-widest mb-2">Username / Public Name</label>
                                    <div class="relative group">
                                        <UserIcon class="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400 transition-colors group-focus-within:text-blue-600" />
                                        <input type="text" v-model="form.name"
                                            class="block w-full pl-12 pr-4 py-3 bg-gray-50 border-2 border-transparent rounded-xl focus:outline-none focus:bg-white focus:border-blue-600 transition-all text-sm font-medium" />
                                    </div>
                                </div>
                                <div>
                                    <label class="block text-xs font-black text-gray-500 uppercase tracking-widest mb-2">Email Address (Primary)</label>
                                    <div class="relative">
                                        <MailIcon class="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400" />
                                        <input type="email" v-model="form.email" readonly
                                            class="block w-full pl-12 pr-4 py-3 bg-gray-100 border-2 border-transparent rounded-xl text-gray-500 cursor-not-allowed text-sm font-medium" />
                                    </div>
                                </div>
                            </div>

                            <!-- Teacher Specific Fields -->
                            <template v-if="user?.role === 'teacher'">
                                <div class="pt-8 border-t border-gray-100">
                                    <h3 class="text-lg font-bold text-gray-900 mb-6">Professional Workspace</h3>
                                    <div class="grid md:grid-cols-2 gap-8">
                                        <div>
                                            <label class="block text-xs font-black text-gray-500 uppercase tracking-widest mb-2">Contact Phone</label>
                                            <div class="relative group">
                                                <PhoneIcon class="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400 group-focus-within:text-blue-600" />
                                                <input type="tel" v-model="form.phone"
                                                    class="block w-full pl-12 pr-4 py-3 bg-gray-50 border-2 border-transparent rounded-xl focus:outline-none focus:bg-white focus:border-blue-600 transition-all text-sm font-medium" />
                                            </div>
                                        </div>
                                    </div>
                                    <div class="mt-8">
                                        <label class="block text-xs font-black text-gray-500 uppercase tracking-widest mb-2">Professional Bio</label>
                                        <textarea v-model="form.bio" rows="5"
                                            class="block w-full px-4 py-3 bg-gray-50 border-2 border-transparent rounded-xl focus:outline-none focus:bg-white focus:border-blue-600 transition-all text-sm font-medium"
                                            placeholder="Tell potential students about your pedagogical approach..."></textarea>
                                    </div>
                                    <div class="mt-8">
                                        <label class="block text-xs font-black text-gray-500 uppercase tracking-widest mb-2">Teaching Subjects & Expertise</label>
                                        <div class="mt-3 p-4 bg-gray-50 rounded-2xl border-2 border-transparent group focus-within:bg-white focus-within:border-blue-600 transition-all">
                                            <div class="flex flex-wrap gap-2 mb-3">
                                                <span v-for="(subject, idx) in form.subjects" :key="idx" 
                                                    class="inline-flex items-center gap-1.5 px-3 py-1.5 bg-blue-600 text-white text-xs font-bold rounded-lg shadow-sm">
                                                    {{ subject }}
                                                    <button type="button" @click="removeSubject(idx)" class="hover:text-blue-200 transition-colors">
                                                        <XIcon class="w-3.5 h-3.5" />
                                                    </button>
                                                </span>
                                                <span v-if="form.subjects.length === 0" class="text-xs text-gray-400 italic">No subjects added yet...</span>
                                            </div>
                                            <div class="flex gap-2">
                                                <div class="relative flex-1">
                                                    <TagIcon class="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                                                    <input type="text" v-model="newSubject" @keydown.enter.prevent="addSubject"
                                                        placeholder="Add an expertise (e.g. Mathematics, Piano, Node.js)"
                                                        class="w-full pl-10 pr-4 py-2 bg-white border border-gray-200 rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-blue-600 shadow-sm" />
                                                </div>
                                                <button type="button" @click="addSubject"
                                                    class="p-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors shadow-sm shadow-blue-100">
                                                    <PlusIcon class="w-5 h-5" />
                                                </button>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </template>

                            <div class="flex justify-end gap-4 pt-8 border-t border-gray-100">
                                <button type="button"
                                    class="px-8 py-3.5 text-gray-500 text-sm font-bold rounded-xl hover:bg-gray-100 transition-all">Cancel</button>
                                <button type="submit" :disabled="saving"
                                    class="px-10 py-3.5 bg-blue-600 text-white text-sm font-black rounded-xl hover:bg-blue-700 transition-all shadow-lg shadow-blue-100 disabled:opacity-50 disabled:cursor-not-allowed">
                                    {{ saving ? 'Syncing Profile...' : 'Save Configuration' }}
                                </button>
                            </div>
                        </form>
                    </div>

                    <!-- Account Tab (Rest unchanged but styled better) -->
                    <div v-else-if="activeTab === 'account'" class="bg-white rounded-xl border border-gray-200 p-8 shadow-sm">
                        <h2 class="text-2xl font-bold text-gray-900 mb-8">Security & Access</h2>
                        <div class="space-y-10">
                            <div>
                                <h3 class="text-sm font-black text-gray-400 uppercase tracking-widest mb-6 flex items-center">
                                    <LockIcon class="w-4 h-4 mr-2" />
                                    Credential Rotation
                                </h3>
                                <form class="space-y-5" @submit.prevent>
                                    <div class="grid md:grid-cols-2 gap-5">
                                        <div class="md:col-span-2">
                                            <label class="block text-xs font-bold text-gray-700 mb-2">Current Password</label>
                                            <input type="password"
                                                class="block w-full px-4 py-3 bg-gray-50 border-2 border-transparent rounded-xl focus:outline-none focus:bg-white focus:border-blue-600 transition-all" />
                                        </div>
                                        <div>
                                            <label class="block text-xs font-bold text-gray-700 mb-2">New Password</label>
                                            <input type="password"
                                                class="block w-full px-4 py-3 bg-gray-50 border-2 border-transparent rounded-xl focus:outline-none focus:bg-white focus:border-blue-600 transition-all" />
                                        </div>
                                        <div>
                                            <label class="block text-xs font-bold text-gray-700 mb-2">Confirm New Password</label>
                                            <input type="password"
                                                class="block w-full px-4 py-3 bg-gray-50 border-2 border-transparent rounded-xl focus:outline-none focus:bg-white focus:border-blue-600 transition-all" />
                                        </div>
                                    </div>
                                    <button type="submit"
                                        class="px-8 py-3 bg-gray-900 text-white text-xs font-black uppercase tracking-widest rounded-xl hover:bg-black transition-all shadow-xl shadow-gray-200">
                                        Update Security Keys
                                    </button>
                                </form>
                            </div>
                            <div class="pt-10 border-t border-red-100">
                                <h3 class="text-lg font-bold text-red-600 mb-2">Deactivate Account</h3>
                                <p class="text-gray-500 text-sm mb-6 leading-relaxed">Closing your account is permanent. All course progress, certificates, and teacher credentials will be purged from our cluster nodes.</p>
                                <button
                                    class="px-8 py-3 bg-white border-2 border-red-200 text-red-600 text-xs font-black uppercase tracking-widest rounded-xl hover:bg-red-50 transition-all">
                                    Purge My Account
                                </button>
                            </div>
                        </div>
                    </div>

                    <!-- Placeholder for other tabs -->
                    <div v-else class="bg-white rounded-xl border border-gray-200 p-12 text-center shadow-sm">
                        <div class="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                            <BellIcon class="w-8 h-8 text-gray-400" />
                        </div>
                        <h3 class="text-lg font-bold text-gray-900">Module Optimization Active</h3>
                        <p class="text-gray-500 mt-2">The {{ activeTab }} management board is being migrated to the new infrastructure. Stand by for updates.</p>
                    </div>
                </div>
            </div>
        </div>
    </div>
    <Footer />
</template>

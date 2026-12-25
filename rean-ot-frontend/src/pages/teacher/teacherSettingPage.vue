<script setup lang="ts">
import { ref } from 'vue';
import { User as UserIcon, Mail as MailIcon, Phone as PhoneIcon, MapPin as MapPinIcon, Globe as GlobeIcon, Camera as CameraIcon, Bell as BellIcon, Lock as LockIcon, CreditCard as CreditCardIcon } from 'lucide-vue-next';

const activeTab = ref('profile');
const tabs = [
  { id: 'profile', name: 'Profile', icon: UserIcon },
  { id: 'account', name: 'Account', icon: LockIcon },
  { id: 'notifications', name: 'Notifications', icon: BellIcon },
  { id: 'payment', name: 'Payment', icon: CreditCardIcon }
];

const notifPrefs = ref({ courseUpdates: true, messages: true, promotions: false });
</script>

<template>
  <div class="bg-gray-50 min-h-screen py-8">
    <div class="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
      <h1 class="text-3xl font-bold text-gray-900 mb-8">Settings</h1>

      <div class="grid lg:grid-cols-4 gap-8">
        <!-- Tab Sidebar -->
        <div class="lg:col-span-1">
          <div class="bg-white rounded-xl border border-gray-200 p-2">
            <button v-for="tab in tabs" :key="tab.id" @click="activeTab = tab.id"
              :class="['w-full flex items-center px-4 py-3 rounded-lg text-left transition-colors', activeTab === tab.id ? 'bg-blue-50 text-blue-600 font-medium' : 'text-gray-700 hover:bg-gray-50']">
              <component :is="tab.icon" class="w-5 h-5 mr-3" />
              {{ tab.name }}
            </button>
          </div>
        </div>

        <!-- Content -->
        <div class="lg:col-span-3">
          <!-- Profile Tab -->
          <div v-if="activeTab === 'profile'" class="bg-white rounded-xl border border-gray-200 p-8">
            <h2 class="text-2xl font-bold text-gray-900 mb-6">Profile Information</h2>
            <div class="mb-8">
              <label class="block text-sm font-medium text-gray-700 mb-3">Profile Photo</label>
              <div class="flex items-center gap-6">
                <div class="w-24 h-24 rounded-full bg-blue-600 flex items-center justify-center text-white font-bold text-3xl">CD</div>
                <div>
                  <button class="px-4 py-2 bg-blue-600 text-white text-sm font-medium rounded-lg hover:bg-blue-700 transition-colors mb-2 flex items-center">
                    <CameraIcon class="w-4 h-4 mr-2" /> Upload Photo
                  </button>
                  <p class="text-xs text-gray-500">JPG, PNG or GIF. Max size 2MB.</p>
                </div>
              </div>
            </div>
            <form class="space-y-6" @submit.prevent>
              <div class="grid md:grid-cols-2 gap-6">
                <div>
                  <label class="block text-sm font-medium text-gray-700 mb-2">Full Name</label>
                  <div class="relative">
                    <UserIcon class="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400" />
                    <input type="text" value="Chan Dara" class="block w-full pl-10 pr-3 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500" />
                  </div>
                </div>
                <div>
                  <label class="block text-sm font-medium text-gray-700 mb-2">Email</label>
                  <div class="relative">
                    <MailIcon class="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400" />
                    <input type="email" value="chandara@example.com" class="block w-full pl-10 pr-3 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500" />
                  </div>
                </div>
              </div>
              <div class="grid md:grid-cols-2 gap-6">
                <div>
                  <label class="block text-sm font-medium text-gray-700 mb-2">Phone</label>
                  <div class="relative">
                    <PhoneIcon class="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400" />
                    <input type="tel" value="+855 12 345 678" class="block w-full pl-10 pr-3 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500" />
                  </div>
                </div>
                <div>
                  <label class="block text-sm font-medium text-gray-700 mb-2">Location</label>
                  <div class="relative">
                    <MapPinIcon class="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400" />
                    <input type="text" value="Phnom Penh, Cambodia" class="block w-full pl-10 pr-3 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500" />
                  </div>
                </div>
              </div>
              <div>
                <label class="block text-sm font-medium text-gray-700 mb-2">Bio</label>
                <textarea rows="4" class="block w-full px-3 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500">Passionate educator and software developer with 8+ years of experience.</textarea>
              </div>
              <div>
                <label class="block text-sm font-medium text-gray-700 mb-2">Website</label>
                <div class="relative">
                  <GlobeIcon class="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400" />
                  <input type="url" placeholder="https://yourwebsite.com" class="block w-full pl-10 pr-3 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500" />
                </div>
              </div>
              <div class="flex justify-end gap-3 pt-4">
                <button type="button" class="px-6 py-3 border border-gray-300 text-gray-700 font-medium rounded-lg hover:bg-gray-50">Cancel</button>
                <button type="submit" class="px-6 py-3 bg-blue-600 text-white font-bold rounded-lg hover:bg-blue-700">Save Changes</button>
              </div>
            </form>
          </div>

          <!-- Account Tab -->
          <div v-else-if="activeTab === 'account'" class="bg-white rounded-xl border border-gray-200 p-8">
            <h2 class="text-2xl font-bold text-gray-900 mb-6">Account Settings</h2>
            <div class="space-y-8">
              <div>
                <h3 class="text-lg font-bold text-gray-900 mb-4">Change Password</h3>
                <form class="space-y-4" @submit.prevent>
                  <div>
                    <label class="block text-sm font-medium text-gray-700 mb-2">Current Password</label>
                    <input type="password" class="block w-full px-3 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500" />
                  </div>
                  <div>
                    <label class="block text-sm font-medium text-gray-700 mb-2">New Password</label>
                    <input type="password" class="block w-full px-3 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500" />
                  </div>
                  <div>
                    <label class="block text-sm font-medium text-gray-700 mb-2">Confirm New Password</label>
                    <input type="password" class="block w-full px-3 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500" />
                  </div>
                  <button type="submit" class="px-6 py-3 bg-blue-600 text-white font-bold rounded-lg hover:bg-blue-700">Update Password</button>
                </form>
              </div>
              <div class="pt-8 border-t border-gray-200">
                <h3 class="text-lg font-bold text-gray-900 mb-2">Delete Account</h3>
                <p class="text-gray-600 mb-4">Once you delete your account, there is no going back. Please be certain.</p>
                <button class="px-6 py-3 bg-red-600 text-white font-bold rounded-lg hover:bg-red-700">Delete Account</button>
              </div>
            </div>
          </div>

          <!-- Notifications Tab -->
          <div v-else-if="activeTab === 'notifications'" class="bg-white rounded-xl border border-gray-200 p-8">
            <h2 class="text-2xl font-bold text-gray-900 mb-6">Notification Preferences</h2>
            <div class="space-y-6">
              <div v-for="item in [{ key: 'courseUpdates', label: 'Course Updates', desc: 'Get notified when instructors add new lessons' }, { key: 'messages', label: 'Messages', desc: 'Get notified when you receive new messages' }, { key: 'promotions', label: 'Promotions', desc: 'Receive special offers and discounts' }]"
                :key="item.key"
                class="flex items-center justify-between py-4 border-b border-gray-200">
                <div>
                  <h3 class="font-medium text-gray-900">{{ item.label }}</h3>
                  <p class="text-sm text-gray-600">{{ item.desc }}</p>
                </div>
                <label class="relative inline-flex items-center cursor-pointer">
                  <input type="checkbox" class="sr-only peer" v-model="(notifPrefs as any)[item.key]" />
                  <div class="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
                </label>
              </div>
            </div>
          </div>

          <!-- Payment Tab -->
          <div v-else-if="activeTab === 'payment'" class="bg-white rounded-xl border border-gray-200 p-8">
            <h2 class="text-2xl font-bold text-gray-900 mb-6">Payment Methods</h2>
            <div class="space-y-4 mb-6">
              <div class="border-2 border-blue-600 rounded-xl p-4 bg-blue-50">
                <div class="flex items-center justify-between">
                  <div class="flex items-center">
                    <div class="w-12 h-8 bg-gradient-to-r from-blue-600 to-blue-800 rounded flex items-center justify-center text-white text-xs font-bold mr-4">VISA</div>
                    <div>
                      <p class="font-medium text-gray-900">•••• •••• •••• 4242</p>
                      <p class="text-sm text-gray-600">Expires 12/25</p>
                    </div>
                  </div>
                  <span class="text-xs font-medium text-blue-600 bg-blue-100 px-2 py-1 rounded">Default</span>
                </div>
              </div>
            </div>
            <button class="w-full py-3 border-2 border-dashed border-gray-300 text-gray-600 font-medium rounded-lg hover:border-blue-600 hover:text-blue-600 transition-colors">
              + Add Payment Method
            </button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

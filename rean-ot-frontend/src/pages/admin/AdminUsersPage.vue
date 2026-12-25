<script setup lang="ts">
import { onMounted, ref, computed } from 'vue';
import { useUserManagement, type UserRole, type ManagedUser } from '../../composables/userManagement';
import { 
  Users as UsersIcon, 
  GraduationCap as GraduationCapIcon, 
  ShieldCheck as ShieldIcon, 
  Search as SearchIcon,
  RefreshCw as RefreshIcon,
  UserX as UserXIcon,
  UserCheck as UserCheckIcon,
  AlertOctagon as AlertIcon
} from 'lucide-vue-next';

const { 
  users, 
  loading, 
  error,
  totalCount, 
  studentCount, 
  teacherCount, 
  adminCount, 
  suspendedCount,
  fetchAdminUsers, 
  suspendUser,
  unsuspendUser
} = useUserManagement();

const searchQuery = ref('');
const selectedRoleFilter = ref<string>('all');
const mutatingId = ref<string | null>(null);

// Pull the user database profiles immediately on initialization lifecycle mount
onMounted(async () => {
  try {
    await fetchAdminUsers();
  } catch {
    // Handled natively by error template block below
  }
});

// Dynamic Client Side Search and Filter Pipeline
const filteredUsers = computed(() => {
  return users.value.filter((u: ManagedUser) => {
    const matchesSearch = u.name.toLowerCase().includes(searchQuery.value.toLowerCase()) ||
                          u.email.toLowerCase().includes(searchQuery.value.toLowerCase());
    const matchesFilter = selectedRoleFilter.value === 'all' || u.role === selectedRoleFilter.value;
    return matchesSearch && matchesFilter;
  });
});

async function toggleSuspension(user: ManagedUser) {
  mutatingId.value = user.id;
  try {
    if (user.isSuspended) {
      await unsuspendUser(user.id);
    } else {
      if (confirm(`Are you sure you want to suspend account for ${user.name}? They will lose all access immediately.`)) {
        await suspendUser(user.id);
      }
    }
  } catch (err: any) {
    alert(`Could not update account status: ${err.message}`);
  } finally {
    mutatingId.value = null;
  }
}

function getRoleBadgeClass(role: UserRole): string {
  switch (role) {
    case 'admin': return 'bg-red-50 text-red-700 border border-red-200';
    case 'teacher': return 'bg-emerald-50 text-emerald-700 border border-emerald-200';
    case 'student': return 'bg-blue-50 text-blue-700 border border-blue-200';
  }
}
</script>

<template>
  <div class="space-y-6">
    <div class="grid grid-cols-1 md:grid-cols-5 gap-4">
      <div class="bg-white p-6 rounded-xl border border-gray-200 shadow-sm flex items-center">
        <div class="p-3 bg-gray-100 text-gray-700 rounded-lg mr-4">
          <UsersIcon class="w-6 h-6" />
        </div>
        <div>
          <p class="text-sm text-gray-500 font-medium">Total Users</p>
          <p class="text-2xl font-bold text-gray-900">{{ totalCount }}</p>
        </div>
      </div>

      <div class="bg-white p-6 rounded-xl border border-gray-200 shadow-sm flex items-center">
        <div class="p-3 bg-blue-50 text-blue-700 rounded-lg mr-4">
          <UsersIcon class="w-6 h-6" />
        </div>
        <div>
          <p class="text-sm text-gray-500 font-medium">Students</p>
          <p class="text-2xl font-bold text-gray-900">{{ studentCount }}</p>
        </div>
      </div>

      <div class="bg-white p-6 rounded-xl border border-gray-200 shadow-sm flex items-center">
        <div class="p-3 bg-emerald-50 text-emerald-700 rounded-lg mr-4">
          <GraduationCapIcon class="w-6 h-6" />
        </div>
        <div>
          <p class="text-sm text-gray-500 font-medium">Teachers</p>
          <p class="text-2xl font-bold text-gray-900">{{ teacherCount }}</p>
        </div>
      </div>

      <div class="bg-white p-6 rounded-xl border border-gray-200 shadow-sm flex items-center">
        <div class="p-3 bg-red-50 text-red-700 rounded-lg mr-4">
          <ShieldIcon class="w-6 h-6" />
        </div>
        <div>
          <p class="text-sm text-gray-500 font-medium">Admins</p>
          <p class="text-2xl font-bold text-gray-900">{{ adminCount }}</p>
        </div>
      </div>

      <div class="bg-white p-6 rounded-xl border border-gray-200 shadow-sm flex items-center">
        <div class="p-3 bg-amber-50 text-amber-700 rounded-lg mr-4">
          <AlertIcon class="w-6 h-6" />
        </div>
        <div>
          <p class="text-sm text-gray-500 font-medium">Suspended</p>
          <p class="text-2xl font-bold text-gray-900">{{ suspendedCount }}</p>
        </div>
      </div>
    </div>

    <div v-if="error" class="p-4 bg-red-50 border border-red-200 text-red-700 rounded-xl text-sm font-medium">
      ⚠️ Error: {{ error }}
    </div>

    <div class="bg-white p-4 rounded-xl border border-gray-200 shadow-sm flex flex-col sm:flex-row justify-between gap-4">
      <div class="relative flex-1">
        <SearchIcon class="w-5 h-5 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
        <input
          v-model="searchQuery"
          type="text"
          placeholder="Search by name or email account..."
          class="w-full pl-10 pr-4 py-2 bg-gray-50 border border-gray-200 rounded-lg text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white transition-all"
        />
      </div>

      <div class="flex items-center space-x-3">
        <select
          v-model="selectedRoleFilter"
          class="bg-gray-50 border border-gray-200 rounded-lg px-3 py-2 text-sm text-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          <option value="all">All Roles</option>
          <option value="student">Students</option>
          <option value="teacher">Teachers</option>
          <option value="admin">Administrators</option>
        </select>

        <button 
          @click="fetchAdminUsers" 
          :disabled="loading"
          class="p-2 text-gray-500 hover:text-gray-700 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors disabled:opacity-50"
        >
          <RefreshIcon class="w-4 h-4" :class="{ 'animate-spin': loading }" />
        </button>
      </div>
    </div>

    <div class="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
      <div class="overflow-x-auto">
        <table class="w-full text-left border-collapse">
          <thead>
            <tr class="bg-gray-50 border-b border-gray-200 text-xs font-semibold text-gray-500 tracking-wider">
              <th class="px-6 py-4">Account Profile</th>
              <th class="px-6 py-4">Email Coordinates</th>
              <th class="px-6 py-4">System Role</th>
              <th class="px-6 py-4">Account Status</th>
              <th class="px-6 py-4 text-right">Access Controls</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-gray-200 text-sm text-gray-700">
            <tr v-if="loading && filteredUsers.length === 0">
              <td colspan="5" class="px-6 py-10 text-center text-gray-400 font-medium">
                Syncing database directory...
              </td>
            </tr>
            <tr v-else-if="filteredUsers.length === 0">
              <td colspan="5" class="px-6 py-10 text-center text-gray-400">
                No system accounts matched your active criteria filtering fields.
              </td>
            </tr>
            <tr v-for="u in filteredUsers" :key="u.id" class="hover:bg-gray-50/70 transition-colors" :class="{ 'opacity-60 grayscale-[0.5]': u.isSuspended }">
              <td class="px-6 py-4 font-medium text-gray-900">
                <div class="flex items-center">
                  <div :class="['w-8 h-8 rounded-full flex items-center justify-center text-white text-xs font-bold mr-3 shadow-sm overflow-hidden', !u.avatarUrl ? (u.avatarColor || 'bg-blue-600') : '']">
                    <img v-if="u.avatarUrl" :src="u.avatarUrl" class="w-full h-full object-cover" />
                    
                    <span v-else>
                      {{ u.name.slice(0, 2).toUpperCase() }}
                    </span>
                  </div>
                  <span>{{ u.name }}</span>
                </div>
              </td>
              <td class="px-6 py-4 font-mono text-xs text-gray-600">{{ u.email }}</td>
              <td class="px-6 py-4">
                <span :class="['px-2.5 py-1 rounded-full text-xs font-bold capitalize shadow-2xs', getRoleBadgeClass(u.role)]">
                  {{ u.role }}
                </span>
              </td>
              <td class="px-6 py-4">
                <span v-if="u.isSuspended" class="inline-flex items-center gap-1.5 px-2 py-1 rounded-lg bg-amber-50 text-amber-700 border border-amber-100 text-[10px] font-black uppercase tracking-wider">
                  <AlertIcon class="w-3 h-3" />
                  Suspended
                </span>
                <span v-else class="inline-flex items-center gap-1.5 px-2 py-1 rounded-lg bg-green-50 text-green-700 border border-green-100 text-[10px] font-black uppercase tracking-wider">
                  <UserCheckIcon class="w-3 h-3" />
                  Active
                </span>
              </td>
              <td class="px-6 py-4 text-right">
                <div class="inline-flex items-center">
                  <span v-if="mutatingId === u.id" class="text-xs text-blue-600 font-medium mr-3 animate-pulse">
                    Piping...
                  </span>
                  
                  <button
                    v-if="u.role !== 'admin'"
                    @click="toggleSuspension(u)"
                    :disabled="mutatingId !== null"
                    :class="[
                      'flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-bold transition-all shadow-2xs border disabled:opacity-50',
                      u.isSuspended 
                        ? 'bg-white border-green-200 text-green-700 hover:bg-green-50' 
                        : 'bg-white border-red-200 text-red-700 hover:bg-red-50'
                    ]"
                  >
                    <component :is="u.isSuspended ? UserCheckIcon : UserXIcon" class="w-3.5 h-3.5" />
                    {{ u.isSuspended ? 'Unsuspend' : 'Suspend Account' }}
                  </button>
                  <span v-else class="text-[10px] font-black text-gray-400 uppercase italic tracking-widest">System Protected</span>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  </div>
</template>
<template>
                    <template v-if="!guest">
                        <router-link 
                            class="profile" 
                            :to="profileLink"
                            :style="{ '--sb-i': 12 }"
                            v-tooltip.right="collapsed ? 'Профиль' : ''"
                        >
                            <div class="profile-content">
                                <div class="avatar-wrapper">
                                    <Avatar 
                                        :label="initials" 
                                        size="xlarge" 
                                        shape="circle" 
                                        class="initials-circle"
                                    />
                                </div>
                                <div class="profile-info">
                                    <div class="middle">
                                        <div class="name">{{ fullName }}</div>
                                        <div class="email">
                                            {{ email }}
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </router-link>

                        <div class="row">
                            <div class="col">
                                <button @click="confirmLogout()" class="logout-button" :style="{ '--sb-i': 13 }" v-tooltip.right="collapsed ? 'Выйти' : ''">
                                    <div class="logout-content" :class="{ 'collapsed': collapsed }">
                                        <i class="pi pi-sign-out"></i>
                                        <p class="logout-text">Выйти из аккаунта</p>
                                    </div>
                                </button>
                            </div>
                        </div>
                    </template>

                    <button
                        v-else
                        type="button"
                        class="logout-button guest-login-button"
                        :style="{ '--sb-i': 13 }"
                        v-tooltip.right="collapsed ? 'Войти в ЛКС' : ''"
                        @click="goToLogin"
                    >
                        <div class="logout-content" :class="{ 'collapsed': collapsed }">
                            <i class="pi pi-sign-in"></i>
                            <p class="logout-text">Войти в ЛКС</p>
                        </div>
                    </button>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue';
import { useConfirm } from 'primevue/useconfirm';
import { useToast } from 'primevue/usetoast';
import { useRouter } from 'vue-router';

import { useNotificationStore } from '@/stores/notifications.js';
import { usePermissionStore } from '@/stores/permissions.js';
import { disconnectNotificationsHub } from '@/utils/notificationHub.js';
import { clearAuthData } from '@/utils/TokenService.js';
import { resetRequestAccessCache } from '@/utils/requestAccess.js';
import { getCurrentUser, resetCurrentUserCache } from '@/utils/currentUser.js';
import { runLogoutClipTransition } from '@/composables/logoutTransition';
import { disableGuestMode } from '@/utils/auth.js';
import axiosInstance from '@/utils/axios.js';

const props = defineProps({
    collapsed: { type: Boolean, default: false },
    guest: { type: Boolean, default: false },
});

const confirm = useConfirm();
const toast = useToast();
const router = useRouter();
const notificationStore = useNotificationStore();
const permissionStore = usePermissionStore();

const userId = ref(null);
const firstName = ref('');
const lastName = ref('');
const email = ref('');
const initials = ref('');
const fullName = ref('');

const profileLink = computed(() => {
    if (!userId.value) return '/profile';

    const params = new URLSearchParams({ id: String(userId.value) });
    return `/profile?${params.toString()}`;
});

const goToLogin = () => {
    disableGuestMode();
    router.push('/auth');
};

const getInitials = (first, last) => `${first[0] || ''}${last[0] || ''}`.toUpperCase();

const confirmLogout = () => {
    confirm.require({
        message: 'Вы действительно хотите выйти?',
        header: 'Выход из аккаунта',
        icon: 'pi pi-info-circle',
        rejectLabel: 'Отмена',
        rejectProps: {
            label: 'Cancel',
            severity: 'secondary',
            outlined: true,
        },
        acceptProps: {
            label: 'Выйти',
            severity: 'danger',
        },
        accept: () => {
            logout();
        },
        reject: () => {
            toast.add({ severity: 'info', summary: 'Отклонено', detail: 'Вы отклонили выход', life: 3000 });
        },
    });
};

const logout = async () => {
    let ssoLogoutUrl = null;

    try {
        const response = await axiosInstance.post('/api/auth/sso/logout/redirection');
        ssoLogoutUrl = response.data || null;
    } catch (error) {
        console.error('Не удалось получить URL для выхода из SSO:', error);
    }

    await disconnectNotificationsHub();
    notificationStore.reset();
    disableGuestMode();
    clearAuthData();
    await permissionStore.clearPermissions();
    await permissionStore.$reset();
    resetRequestAccessCache();
    resetCurrentUserCache();

    sessionStorage.setItem('loggedOut', '1');

    if (ssoLogoutUrl) {
        await runLogoutClipTransition(() => {
            window.location.href = ssoLogoutUrl;
            return new Promise(() => {});
        });
    } else {
        await runLogoutClipTransition(() => router.push('/auth'));
    }
};

onMounted(async () => {
    if (props.guest) {
        return;
    }

    try {
        const response = await getCurrentUser();

        firstName.value = response.firstName;
        lastName.value = response.lastName;
        email.value = response.email;

        fullName.value = `${firstName.value} ${lastName.value}`.trim();
        initials.value = getInitials(firstName.value, lastName.value);

        userId.value = response.id;
        localStorage.setItem('firstName', response.firstName);
    } catch (error) {
        console.debug('Ошибка при получении информации о пользователе: ', error);
    }
});
</script>

<style scoped>
.rectangle.collapsed .profile {
    padding: 0.5rem;
    justify-content: center;
}

.rectangle.collapsed .initials-circle {
    width: 44px !important;
    height: 44px !important;
    font-size: 16px;
}

.rectangle.collapsed .logout-button {
    padding: 0.5rem;
    justify-content: center;
}

/* ============ ПРОФИЛЬ ============ */
.profile {
    display: flex;
    align-items: center;
    padding: 0.75rem;
    border-radius: 12px;
    transition: all var(--sb-close-duration, 300ms) var(--sb-ease, cubic-bezier(0.32, 0.72, 0, 1));
    text-decoration: none;
    color: var(--p-text-color);
    background: rgba(255, 255, 255, 0.15);
    border: 2px solid transparent;
    contain: layout;
    width: 100%;
}

.rectangle:not(.collapsed) .profile {
    transition-duration: var(--sb-open-duration, 460ms);
}

.profile:hover {
    background: var(--p-blue-500-low-op);
    border-color: var(--p-blue-500-low-op);
}

.profile-content {
    display: flex;
    align-items: center;
    width: 100%;
    transition: gap var(--sb-close-duration, 300ms) var(--sb-ease, cubic-bezier(0.32, 0.72, 0, 1));
    gap: 1rem;
}

.rectangle:not(.collapsed) .profile-content {
    transition-duration: var(--sb-open-duration, 460ms);
}

.rectangle.collapsed .profile-content {
    justify-content: center;
    gap: 0;
}

.rectangle.collapsed .profile {
    padding: 0.25rem 0.5rem;
}

.avatar-wrapper {
    flex-shrink: 0;
    transition: transform 0.3s cubic-bezier(0.34, 1.56, 0.64, 1);
}

.initials-circle {
    background: linear-gradient(135deg, var(--p-blue-500), var(--p-blue-700));
    color: white;
    font-weight: 700;
    font-family: 'SF Pro Rounded', -apple-system, BlinkMacSystemFont, sans-serif;
    transition: all var(--sb-close-duration, 300ms) var(--sb-ease, cubic-bezier(0.32, 0.72, 0, 1));
    will-change: transform;
    box-shadow: 0 4px 12px rgba(var(--p-blue-500-rgb), 0.3);
}

.rectangle:not(.collapsed) .initials-circle {
    transition-duration: var(--sb-open-duration, 460ms);
}

.rectangle.collapsed .initials-circle {
    transform: scale(0.9);
}

.profile-info {
    flex: 1;
    min-width: 0;
    overflow: hidden;
    filter: blur(0);
    transition:
        opacity 140ms ease,
        filter 140ms ease,
        max-width var(--sb-close-duration, 300ms) var(--sb-ease, cubic-bezier(0.32, 0.72, 0, 1)),
        transform var(--sb-close-duration, 300ms) var(--sb-ease, cubic-bezier(0.32, 0.72, 0, 1));
}

.rectangle.collapsed .profile-info {
    opacity: 0;
    max-width: 0;
    transform: translateX(-8px);
    filter: blur(2px);
}

.rectangle:not(.collapsed) .profile-info {
    opacity: 1;
    max-width: 200px;
    transform: translateX(0);
    filter: blur(0);
    transition:
        opacity 240ms var(--sb-ease, cubic-bezier(0.32, 0.72, 0, 1)),
        max-width 380ms var(--sb-ease, cubic-bezier(0.32, 0.72, 0, 1)),
        transform 380ms var(--sb-ease, cubic-bezier(0.32, 0.72, 0, 1)),
        filter 240ms ease;
}

.middle {
    display: flex;
    flex-direction: column;
    gap: 0.25rem;
}

.name {
    font-family: 'SF Pro Rounded', -apple-system, BlinkMacSystemFont, sans-serif;
    font-weight: 600;
    font-size: 1rem;
    line-height: 1.2;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
}

.email {
    font-family: 'SF Pro Rounded', -apple-system, BlinkMacSystemFont, sans-serif;
    font-size: 0.875rem;
    color: var(--p-text-color-secondary);
    line-height: 1.2;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
}

/* ============ КНОПКА ВЫХОДА ============ */
.logout-button {
    width: 100%;
    border: 2px solid transparent;
    background: transparent;
    padding: 0.75rem 1rem;
    border-radius: 12px;
    transition: all var(--sb-close-duration, 300ms) var(--sb-ease, cubic-bezier(0.32, 0.72, 0, 1));
    color: var(--p-text-color);
    cursor: pointer;
    contain: layout;
}

.rectangle:not(.collapsed) .logout-button {
    transition-duration: var(--sb-open-duration, 460ms);
}

.logout-button:hover {
    border-color: var(--p-red-500);
    color: var(--p-red-500);
}

.guest-login-button:hover {
    border-color: var(--p-primary-color);
    color: var(--p-primary-color);
}

.logout-content {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 0.75rem;
    transition: gap var(--sb-close-duration, 300ms) var(--sb-ease, cubic-bezier(0.32, 0.72, 0, 1));
}

.rectangle:not(.collapsed) .logout-content {
    transition-duration: var(--sb-open-duration, 460ms);
}

.logout-content.collapsed {
    gap: 0;
}

.logout-icon {
    transition: all 0.3s cubic-bezier(0.34, 1.56, 0.64, 1);
    flex-shrink: 0;
}

.logout-text {
    font-family: 'SF Pro Rounded';
    font-weight: 500;
    font-size: 0.9375rem;
    margin: 0;
    filter: blur(0);
    transition:
        opacity 140ms ease,
        filter 140ms ease,
        max-width var(--sb-close-duration, 300ms) var(--sb-ease, cubic-bezier(0.32, 0.72, 0, 1)),
        transform var(--sb-close-duration, 300ms) var(--sb-ease, cubic-bezier(0.32, 0.72, 0, 1));
    will-change: opacity, transform, filter;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
}

.rectangle.collapsed .logout-text {
    opacity: 0;
    max-width: 0;
    transform: translateX(-8px);
    filter: blur(2px);
}

.rectangle:not(.collapsed) .logout-text {
    opacity: 1;
    max-width: 200px;
    transform: translateX(0);
    filter: blur(0);
    transition:
        opacity 240ms var(--sb-ease, cubic-bezier(0.32, 0.72, 0, 1)),
        max-width 380ms var(--sb-ease, cubic-bezier(0.32, 0.72, 0, 1)),
        transform 380ms var(--sb-ease, cubic-bezier(0.32, 0.72, 0, 1)),
        filter 240ms ease;
}


.profile,
.logout-button {
    transform: translateZ(0);
    backface-visibility: hidden;
    -webkit-font-smoothing: antialiased;
    -moz-osx-font-smoothing: grayscale;
}

[dir="rtl"] .logout-button:hover {
    transform: translateX(-4px);
}
</style>

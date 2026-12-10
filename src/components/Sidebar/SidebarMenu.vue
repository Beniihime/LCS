<template>
                    <div class="menu menu-primary">
                        <template v-for="(item, index) in primaryItems" :key="item.id">
                            <button
                                v-if="item.id === 'notifications'"
                                ref="notificationsButtonRef"
                                type="button"
                                class="menu-item menu-item-button notification-menu-item"
                                :class="{ 'active-link': isNotificationsItemActive }"
                                :style="{ '--sb-i': index }"
                                aria-haspopup="dialog"
                                :aria-expanded="notificationsPopoverVisible"
                                @click="toggleNotificationsPopover"
                                v-tooltip.right="collapsed ? item.name : ''"
                            >
                                <div class="menu-item-content">
                                    <Badge
                                        v-if="collapsed && notificationStore.unreadCount > 0"
                                        :value="notificationStore.unreadCount"
                                        severity="danger"
                                        class="notification-badge-collapsed"
                                    />
                                    <i :class="item.icon"></i>
                                    <div class="menucrumb">
                                        <span>{{ item.name }}</span>
                                    </div>
                                    <Badge
                                        v-if="!collapsed && notificationStore.unreadCount > 0"
                                        :value="notificationStore.unreadCount"
                                        class="p-badge ms-3"
                                    />
                                </div>
                            </button>

                            <router-link
                                v-else
                                :to="item.path"
                                class="menu-item"
                                :style="{ '--sb-i': index }"
                                active-class="active-link"
                                v-tooltip.right="collapsed ? item.name : ''"
                            >
                                <div class="menu-item-content">
                                    <i :class="item.icon"></i>
                                    <div class="menucrumb">
                                        <span>{{ item.name }}</span>
                                    </div>
                                </div>
                            </router-link>
                        </template>

                    </div>

                    <Teleport to="body">
                        <div
                            v-if="notificationsPopoverVisible"
                            ref="notificationsPanelRef"
                            class="notifications-popover-custom"
                            :style="notificationsPanelStyle"
                            role="dialog"
                            aria-label="Уведомления"
                        >
                            <NotificationStack @navigate="handleNotificationNavigate" />
                        </div>
                    </Teleport>

                    <div v-if="!guest" class="sidebar-nav-divider" aria-hidden="true"></div>
    
                    <div v-if="!guest" class="menu" :class="{ 'mb-4': collapsed }">
                        <button
                            v-if="showServicesMenu"
                            type="button"
                            class="menu-item menu-item-button"
                            :class="{ 'active-link': servicesModalVisible }"
                            @click="toggleServicesPopover"
                            v-tooltip.right="collapsed ? 'Сервисы' : ''"
                        >
                            <div class="menu-item-content">
                                <i class="pi pi-th-large"></i>
                                <div class="menucrumb menucrumb-with-arrow">
                                    <span>Сервисы</span>
                                    <i class="pi pi-angle-right service-arrow"></i>
                                </div>
                            </div>
                        </button>
                        <button
                            v-for="(item, index) in directItems"
                            :key="item.path"
                            type="button"
                            class="menu-item menu-item-button"
                            :class="{ 'menu-item-health': item.id === 'health-checks', 'active-link': route.path === item.path }"
                            :style="{ '--sb-i': index }"
                            @click="router.push(item.path)"
                            v-tooltip.right="collapsed ? item.name : ''"
                        >
                            <div class="menu-item-content">
                                <i :class="item.icon"></i>
                                <div class="menucrumb">
                                    <span>{{ item.name }}</span>
                                </div>
                            </div>
                        </button>
                    </div>
    <ServicesCatalogModal
        :visible="servicesModalVisible"
        :items="servicesCatalogItems"
        :platform-items="platformsCatalogItems"
        :admin-items="adminCatalogItems"
        @update:visible="onServicesModalVisibilityChange"
    />
</template>

<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';

import { createGenie } from 'genie-web';
import NotificationStack from '@/components/Notifications/NotificationStack.vue';
import { useNotificationStore } from '@/stores/notifications.js';
import ServicesCatalogModal from '@/components/ServicesCatalogModal.vue';
import { capturePanelSnapshot, getPanelShadowState, preloadPanelSnapshot } from '@/utils/panelSnapshot';

const props = defineProps({
    collapsed: { type: Boolean, default: false },
    guest: { type: Boolean, default: false },
    primaryItems: { type: Array, default: () => [] },
    directItems: { type: Array, default: () => [] },
    servicesCatalogItems: { type: Array, default: () => [] },
    platformsCatalogItems: { type: Array, default: () => [] },
    adminCatalogItems: { type: Array, default: () => [] },
    showServicesMenu: { type: Boolean, default: false },
});

const emit = defineEmits(['overlay-open', 'overlay-close', 'notifications-panel-open', 'notifications-panel-close']);

const route = useRoute();
const router = useRouter();
const notificationStore = useNotificationStore();

const servicesModalVisible = ref(false);
const notificationsButtonRef = ref(null);
const notificationsPanelRef = ref(null);
const notificationsPanelStyle = ref({ top: '0px', left: '0px' });
const notificationsPopoverVisible = ref(false);
let notificationsAnimation = null;
let notificationsGenie = null;
let notificationsGenieReady = false;
let notificationsShadowTimer = null;
let notificationsChildShadowAnimations = [];
let notificationsOpened = false;
let notificationsClosing = false;
let notificationsCloseToken = 0;
let notificationsResizeObserver = null;
let notificationsSnapshotCache = null;
let cancelNotificationsSnapshotWarmup = null;

const clearNotificationsShadowTimer = () => {
    if (notificationsShadowTimer === null) return;

    window.clearTimeout(notificationsShadowTimer);
    notificationsShadowTimer = null;
};

const clearNotificationsChildShadowAnimations = () => {
    notificationsChildShadowAnimations.forEach((animation) => animation.cancel());
    notificationsChildShadowAnimations = [];
};

const revealNotificationsChildShadows = (panel) => {
    clearNotificationsChildShadowAnimations();

    panel.querySelectorAll('*').forEach((element) => {
        const shadow = window.getComputedStyle(element).boxShadow;

        if (!shadow || shadow === 'none') return;

        const animation = element.animate(
            [{ boxShadow: 'none' }, { boxShadow: shadow }],
            { duration: 240, easing: 'ease' }
        );

        notificationsChildShadowAnimations.push(animation);
        animation.addEventListener('finish', () => {
            const index = notificationsChildShadowAnimations.indexOf(animation);

            if (index !== -1) {
                notificationsChildShadowAnimations.splice(index, 1);
            }
        }, { once: true });
    });
};

const destroyNotificationsGenie = () => {
    clearNotificationsShadowTimer();
    clearNotificationsChildShadowAnimations();

    if (!notificationsGenie) return;

    notificationsGenie.destroy();
    notificationsGenie = null;
    notificationsGenieReady = false;
};

const isNotificationsItemActive = computed(() => (
    notificationsPopoverVisible.value || route.path === '/notif'
));

const getNotificationsButton = () => {
    const value = notificationsButtonRef.value;

    return Array.isArray(value) ? value[0] : value;
};

const toggleServicesPopover = () => {
    servicesModalVisible.value = true;
    emit('overlay-open');
};

const onServicesModalVisibilityChange = (visible) => {
    servicesModalVisible.value = visible;

    if (!visible) {
        emit('overlay-close');
    }
};

const getNotificationsPanel = () => notificationsPanelRef.value;

const getNotificationsSnapshotBackground = () => (
    document.documentElement.classList.contains('p-dark') ? '#1c212c' : '#f6f9ff'
);

// Панель уведомлений меняется только при новых или прочитанных уведомлениях.
// Кэшируем снимок по этому состоянию, чтобы повторное открытие не ждало html2canvas.
const getNotificationsSnapshotSignature = (panel) => {
    const { width, height } = panel.getBoundingClientRect();
    const rootStyle = window.getComputedStyle(document.documentElement);
    const readVar = (name) => rootStyle.getPropertyValue(name).trim();
    const items = JSON.stringify(
        notificationStore.notifications.map((notification) => [
            notification.id,
            notification.isRead,
            notification.message,
            notification.link,
            notification.createdAt,
        ])
    );

    return [
        document.documentElement.classList.contains('p-dark') ? 'dark' : 'light',
        `${Math.round(width)}x${Math.round(height)}@${window.devicePixelRatio || 1}`,
        readVar('--p-primary-color'),
        items,
    ].join('|');
};

const getNotificationsPanelSnapshot = async (panel) => {
    const signature = getNotificationsSnapshotSignature(panel);

    if (notificationsSnapshotCache?.signature === signature) {
        return notificationsSnapshotCache.canvas;
    }

    const canvas = await capturePanelSnapshot(panel, {
        backgroundColor: getNotificationsSnapshotBackground(),
    });

    notificationsSnapshotCache = { signature, canvas };
    return canvas;
};

const warmNotificationsSnapshot = () => {
    const warm = () => {
        cancelNotificationsSnapshotWarmup = null;
        preloadPanelSnapshot();
    };

    if (typeof window.requestIdleCallback === 'function') {
        const handle = window.requestIdleCallback(warm, { timeout: 1500 });
        cancelNotificationsSnapshotWarmup = () => window.cancelIdleCallback(handle);
        return;
    }

    const timer = window.setTimeout(warm, 800);
    cancelNotificationsSnapshotWarmup = () => window.clearTimeout(timer);
};

const positionNotificationsPanel = () => {
    const target = getNotificationsButton();
    const panel = notificationsPanelRef.value;

    if (!target || !panel) {
        return;
    }

    const targetRect = target.getBoundingClientRect();
    const panelRect = panel.getBoundingClientRect();
    const gap = 14;
    const margin = 12;

    let left = targetRect.right + gap;
    let top = targetRect.top - 6;

    if (left + panelRect.width > window.innerWidth - margin) {
        left = targetRect.left - panelRect.width - gap;
    }

    if (top + panelRect.height > window.innerHeight - margin) {
        top = window.innerHeight - panelRect.height - margin;
    }

    notificationsPanelStyle.value = {
        top: `${Math.max(margin, top)}px`,
        left: `${Math.max(margin, left)}px`,
    };
};

const handleNotificationsOutsideClick = (event) => {
    if (!notificationsPopoverVisible.value || notificationsClosing) return;

    const panel = notificationsPanelRef.value;
    const target = getNotificationsButton();

    if (panel?.contains(event.target) || target?.contains(event.target)) return;

    closeNotificationsPopover();
};

const handleNotificationsEscape = (event) => {
    if (event.key !== 'Escape' || !notificationsPopoverVisible.value || notificationsClosing) return;

    event.preventDefault();
    closeNotificationsPopover();
};

const handleNotificationsViewportChange = () => {
    if (!notificationsPopoverVisible.value || notificationsClosing) return;

    positionNotificationsPanel();
};

const observeNotificationsAnchor = () => {
    if (typeof ResizeObserver === 'undefined') return;

    notificationsResizeObserver?.disconnect();

    const target = getNotificationsButton();
    const panel = notificationsPanelRef.value;

    notificationsResizeObserver = new ResizeObserver(() => {
        positionNotificationsPanel();
    });

    if (target) notificationsResizeObserver.observe(target);
    if (panel) notificationsResizeObserver.observe(panel);
};

const bindNotificationsDismissHandlers = () => {
    document.addEventListener('click', handleNotificationsOutsideClick, true);
    window.addEventListener('keydown', handleNotificationsEscape);
    window.addEventListener('resize', handleNotificationsViewportChange);
    window.addEventListener('scroll', handleNotificationsViewportChange, true);
    observeNotificationsAnchor();
};

const unbindNotificationsDismissHandlers = () => {
    document.removeEventListener('click', handleNotificationsOutsideClick, true);
    window.removeEventListener('keydown', handleNotificationsEscape);
    window.removeEventListener('resize', handleNotificationsViewportChange);
    window.removeEventListener('scroll', handleNotificationsViewportChange, true);
    notificationsResizeObserver?.disconnect();
    notificationsResizeObserver = null;
};

const openNotificationsPopover = async () => {
    notificationsPopoverVisible.value = true;
    notificationsClosing = false;
    notificationsOpened = false;
    notificationsCloseToken += 1;
    emit('notifications-panel-open');

    await nextTick();
    positionNotificationsPanel();
    bindNotificationsDismissHandlers();

    const panel = getNotificationsPanel();
    const target = getNotificationsButton();

    if (!panel || !target) return;

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduceMotion) {
        notificationsOpened = true;
        return;
    }

    destroyNotificationsGenie();
    panel.getAnimations().forEach((animation) => animation.cancel());
    panel.style.opacity = '0';

    try {
        const genie = createGenie({
            target: panel,
            origin: target,
            open: false,
            direction: 'left',
            duration: 520,
            easing: 'easeInOut',
            curve: 'inOut',
            zIndex: 1300,
            snapshot: 'fresh',
            capture: (element) => getNotificationsPanelSnapshot(element),
            fadeStart: 0.72,
        });

        notificationsGenie = genie;
        panel.style.transition = 'none';
        panel.style.setProperty('visibility', 'visible', 'important');
        panel.style.opacity = '0';

        const { shadow, transparent } = getPanelShadowState(panel);
        panel.style.boxShadow = transparent;

        await genie.show();

        if (!notificationsPopoverVisible.value || notificationsClosing) {
            destroyNotificationsGenie();
            return;
        }

        // Genie уже показал снимок панели. Живой контент включаем сразу,
        // а внешнюю тень вводим отдельно, чтобы она не появлялась рывком.
        panel.style.transition = 'none';
        panel.style.opacity = '1';
        panel.style.boxShadow = transparent;
        void panel.offsetWidth;
        panel.style.transition = 'box-shadow 240ms ease';
        panel.style.boxShadow = shadow;
        revealNotificationsChildShadows(panel);

        clearNotificationsShadowTimer();
        notificationsShadowTimer = window.setTimeout(() => {
            notificationsShadowTimer = null;

            if (!notificationsPopoverVisible.value || notificationsClosing) return;

            panel.style.transition = '';
            panel.style.opacity = '';
            panel.style.boxShadow = '';
        }, 260);

        notificationsGenieReady = true;
        notificationsOpened = true;
    } catch (error) {
        console.warn('notifications genie failed', error);
        panel.style.opacity = '';
        destroyNotificationsGenie();
        notificationsOpened = true;
    }
};

const closeNotificationsPopover = async (immediate = false) => {
    if (!notificationsPopoverVisible.value || notificationsClosing) return;

    notificationsClosing = true;
    const token = ++notificationsCloseToken;
    clearNotificationsShadowTimer();
    const finish = () => {
        if (token !== notificationsCloseToken) return;

        notificationsClosing = false;
        notificationsPopoverVisible.value = false;
        unbindNotificationsDismissHandlers();
        emit('notifications-panel-close');
    };

    const panel = getNotificationsPanel();
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (immediate || !panel || reduceMotion || !notificationsGenie || !notificationsGenieReady) {
        destroyNotificationsGenie();
        finish();
        return;
    }

    const { transparent } = getPanelShadowState(panel);
    panel.style.transition = 'box-shadow 100ms ease';
    panel.style.boxShadow = transparent;

    try {
        notificationsGenie.set({ fadeStart: 0.72 });
        await notificationsGenie.hide({ snapshot: 'fresh' });
    } catch {
        // fall through and close immediately
    }

    if (token !== notificationsCloseToken) return;
    destroyNotificationsGenie();
    finish();
};

const toggleNotificationsPopover = () => {
    if (notificationsPopoverVisible.value) {
        closeNotificationsPopover();
        return;
    }

    openNotificationsPopover();
};

const handleNotificationNavigate = () => {
    closeNotificationsPopover();
};

watch(
    () => route.path,
    () => {
        closeNotificationsPopover(true);
        servicesModalVisible.value = false;
    },
    { immediate: true }
);

watch(
    () => props.collapsed,
    (collapsed) => {
        if (collapsed) {
            closeNotificationsPopover(true);
        }
    }
);

onMounted(warmNotificationsSnapshot);

onBeforeUnmount(() => {
    notificationsCloseToken += 1;
    cancelNotificationsSnapshotWarmup?.();
    cancelNotificationsSnapshotWarmup = null;
    unbindNotificationsDismissHandlers();
    notificationsAnimation?.cancel();
    notificationsAnimation = null;
    destroyNotificationsGenie();
});
</script>

<style scoped>
/* ============ МЕНЮ ============ */
.menu {
    display: flex;
    flex-direction: column;
    gap: 4px;
    margin-bottom: .125rem;
    transition: gap var(--sb-close-duration, 300ms) var(--sb-ease, cubic-bezier(0.32, 0.72, 0, 1));
    contain: layout style;
}

.sidebar-nav-divider {
    height: 1px;
    margin: 0.7rem 1rem 0.85rem;
    background: linear-gradient(
        90deg,
        transparent,
        color-mix(in srgb, var(--p-text-color) 20%, transparent),
        transparent
    );
    opacity: 0.8;
    transition: margin var(--sb-close-duration, 300ms) var(--sb-ease, cubic-bezier(0.32, 0.72, 0, 1)), opacity 0.25s ease;
}

.rectangle.collapsed .sidebar-nav-divider {
    margin: 0.4rem 0.65rem;
    opacity: 0.5;
}

.menu-primary {
    margin-top: 1rem;
}

.menu-item {
    position: relative;
    display: flex;
    align-items: center;
    width: 100%;
    height: 48px;
    border-radius: 12px;
    transition:
        background-color 0.3s cubic-bezier(0.16, 1, 0.3, 1),
        border-color 0.3s cubic-bezier(0.16, 1, 0.3, 1),
        box-shadow 0.3s cubic-bezier(0.16, 1, 0.3, 1),
        transform 0.3s cubic-bezier(0.16, 1, 0.3, 1),
        color 0s linear;
    text-decoration: none;
    color: var(--p-text-color);
    border: 2px solid transparent;
    contain: layout;
    background: transparent;
    overflow: hidden;
}

.menu-item-button {
    padding: 0;
    appearance: none;
    cursor: pointer;
}

.menu-item-health {
    margin-top: 0.25rem;
    border: 1px solid rgba(34, 197, 94, 0.2);
    background: linear-gradient(90deg, rgba(34, 197, 94, 0.1), transparent);
}

.menu-item-health .menu-item-content > .pi {
    color: #16a34a;
}

.menu-item-health:not(.active-link)::before {
    content: '';
    width: 0.42rem;
    height: 0.42rem;
    margin-left: 0.65rem;
    border-radius: 50%;
    background: #22c55e;
    box-shadow: 0 0 0 4px rgba(34, 197, 94, 0.12);
}

.rectangle.collapsed .menu-item-health:not(.active-link)::before {
    display: none;
}

.menu-item-content {
    display: flex;
    align-items: center;
    width: 100%;
    height: 100%;
    position: relative;
    padding: 0 1rem 0 0.3125rem;
    transition:
        padding-left var(--sb-close-duration, 300ms) var(--sb-ease, cubic-bezier(0.32, 0.72, 0, 1)),
        padding-right var(--sb-close-duration, 300ms) var(--sb-ease, cubic-bezier(0.32, 0.72, 0, 1));
}

.rectangle:not(.collapsed) .menu-item-content {
    transition-duration: var(--sb-open-duration, 460ms), var(--sb-open-duration, 460ms);
}

.rectangle.collapsed .menu-item-content {
    /* Сумма этого отступа и padding .rectangle (0.5rem) равна
       0.3125rem + 1rem — иконка не сдвигается при сворачивании. */
    padding: 0 0 0 0.7125rem;
}

.menu-item:hover {
    background: var(--p-blue-500-low-op) !important;
    color: rgb(var(--p-color-icon-menu));
}

.menu-item.active-link {
    background: var(--p-blue-500-low-op);
    color: var(--p-primary-500);
    box-shadow: 
        0 4px 12px rgba(var(--p-blue-500-rgb), 0.1),
        inset 0 1px 0 rgba(255, 255, 255, 0.1);
    animation: menu-active-switch 0.42s cubic-bezier(0.22, 1, 0.36, 1);
}

.menu-item-open {
    border-color: rgba(var(--p-blue-500-rgb), 0.18);
}

.p-dark .menu-item.active-link {
    color: var(--p-primary-300);
}

/* ============ ИКОНКИ МЕНЮ ============ */
.menu-item .pi {
    font-size: 1.25rem;
    position: relative;
    transition:
        transform var(--sb-close-duration, 300ms) var(--sb-ease, cubic-bezier(0.32, 0.72, 0, 1)),
        margin var(--sb-close-duration, 300ms) var(--sb-ease, cubic-bezier(0.32, 0.72, 0, 1)),
        font-size var(--sb-close-duration, 300ms) var(--sb-ease, cubic-bezier(0.32, 0.72, 0, 1)),
        color 0s linear;
    will-change: transform;
    min-width: 24px;
    text-align: center;
}

.rectangle:not(.collapsed) .menu-item .pi {
    transition-duration:
        var(--sb-open-duration, 460ms),
        var(--sb-open-duration, 460ms),
        var(--sb-open-duration, 460ms),
        0s;
}

.menu-item.active-link .pi {
    animation: menu-icon-pop 0.42s cubic-bezier(0.22, 1, 0.36, 1);
}

.rectangle:not(.collapsed) .menu-item .pi {
    margin-right: 1rem;
}

/* Иконки остаются на одной оси во время раскрытия сайдбара:
   отступ .menu-item-content компенсирует padding .rectangle. */

.rectangle.collapsed .menu-item .pi {
    margin: 0;
    font-size: 1.25rem;
}

/* ============ ТЕКСТ МЕНЮ ============ */
.menucrumb {
    font-family: 'SF Pro Rounded';
    font-weight: 500;
    font-size: 0.9375rem;
    opacity: 1;
    max-width: 200px;
    white-space: nowrap;
    overflow: hidden;
    filter: blur(0);
    transition:
        opacity 140ms ease,
        filter 140ms ease,
        max-width var(--sb-close-duration, 300ms) var(--sb-ease, cubic-bezier(0.32, 0.72, 0, 1)),
        transform var(--sb-close-duration, 300ms) var(--sb-ease, cubic-bezier(0.32, 0.72, 0, 1));
    will-change: opacity, transform, filter;
    transform: translateX(0);
    text-overflow: ellipsis;
}

.menu-item.active-link .menucrumb {
    animation: menu-label-glide 0.42s cubic-bezier(0.22, 1, 0.36, 1);
}

.rectangle.collapsed .menucrumb {
    opacity: 0;
    max-width: 0;
    transform: translateX(-8px);
    filter: blur(2px);
}

.rectangle:not(.collapsed) .menucrumb {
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

.menucrumb-with-arrow {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 0.75rem;
    width: 100%;
}

.ido-arrow {
    margin-left: auto;
    margin-right: 0 !important;
    font-size: 0.95rem !important;
    transition: transform 0.25s ease;
}

.ido-arrow-open {
    transform: rotate(180deg);
}

.service-arrow {
    margin-left: auto;
    margin-right: 0 !important;
    font-size: 0.95rem !important;
    transition: transform 0.25s cubic-bezier(0.22, 1, 0.36, 1);
}

.menu-item:hover .service-arrow,
.menu-item.active-link .service-arrow {
    transform: translateX(3px);
}

.ido-menu-group {
    display: flex;
    flex-direction: column;
    gap: 0.35rem;
}

.ido-submenu {
    position: relative;
    display: flex;
    flex-direction: column;
    gap: 0.35rem;
    margin-left: 1.1rem;
    padding: 0.35rem 0 0.35rem 1rem;
    border-left: 1px solid rgba(var(--p-blue-500-rgb), 0.18);
}

.ido-submenu-item {
    display: flex;
    align-items: center;
    gap: 0.75rem;
    min-height: 40px;
    padding: 0.65rem 0.85rem;
    border-radius: 12px;
    color: var(--p-text-color);
    text-decoration: none;
    transition: all 0.25s ease;
}

.ido-submenu-item:hover,
.ido-submenu-item-active {
    background: rgba(var(--p-blue-500-rgb), 0.12);
    color: rgb(var(--p-color-icon-menu));
}

.ido-submenu-item .pi {
    font-size: 0.95rem;
}

.ido-submenu-enter-active,
.ido-submenu-leave-active {
    transition: all 0.25s ease;
    overflow: hidden;
}

.ido-submenu-enter-from,
.ido-submenu-leave-to {
    opacity: 0;
    transform: translateY(-6px);
    max-height: 0;
}

.ido-submenu-enter-to,
.ido-submenu-leave-from {
    opacity: 1;
    transform: translateY(0);
    max-height: 240px;
}

/* ============ ЗАГОЛОВКИ РАЗДЕЛОВ ============ */
.general {
    font-family: 'SF Pro Rounded';
    font-weight: 700;
    font-size: 0.875rem;
    color: var(--p-text-color);
    opacity: 1;
    max-height: 40px;
    overflow: hidden;
    padding: 0.5rem 1rem 0.5rem;
    text-transform: uppercase;
    letter-spacing: 0.5px;
    transition: 
        opacity 0.3s cubic-bezier(0.16, 1, 0.3, 1),
        max-height 0.4s cubic-bezier(0.16, 1, 0.3, 1),
        padding 0.4s cubic-bezier(0.16, 1, 0.3, 1),
        margin 0.4s cubic-bezier(0.16, 1, 0.3, 1);
    will-change: opacity, max-height, padding, margin;
}

.rectangle.collapsed .general {
    opacity: 0;
    max-height: 0;
    padding: 0;
    margin: 0;
}

.rectangle:not(.collapsed) .general {
    opacity: 1;
    max-height: 40px;
}

/* ============ БЕЙДЖИ ============ */
.p-badge {
    background: linear-gradient(135deg, var(--p-red-500), var(--p-red-700));
    font-size: 0.75rem;
    padding: 0.25rem 0.5rem;
    border-radius: 10px;
    transition: all 0.3s cubic-bezier(0.16, 1, 0.3, 1);
    box-shadow: 0 2px 8px rgba(var(--p-red-500-rgb), 0.3);
    margin-left: auto;
}

.notification-badge-collapsed {
    position: absolute;
    top: 4px;
    right: 7px;
    z-index: 12;
    min-width: 1.1rem;
    height: 1.1rem;
    margin: 0;
    padding: 0 0.25rem;
    line-height: 1.1rem;
    transition: all 0.3s cubic-bezier(0.34, 1.56, 0.64, 1);
    transform-origin: center;
}

.notification-menu-item {
    overflow: visible;
}

.notifications-popover-custom {
    position: fixed;
    z-index: 1200;
    box-sizing: border-box;
    width: min(26rem, calc(100vw - 1.5rem));
    max-height: calc(100vh - 24px);
    padding: 12px;
    overflow-y: auto;
    overscroll-behavior: contain;
    border-radius: 24px;
    border: 1px solid rgba(255, 255, 255, 0.72);
    background: linear-gradient(180deg, rgba(255, 255, 255, 0.92), rgba(246, 249, 255, 0.84));
    box-shadow:
        0 26px 70px rgba(15, 23, 42, 0.18),
        0 2px 8px rgba(15, 23, 42, 0.06);
    backdrop-filter: blur(26px) saturate(150%);
    -webkit-backdrop-filter: blur(26px) saturate(150%);
    transform-origin: center center;
    will-change: transform, opacity, filter;
}

.p-dark .notifications-popover-custom {
    border-color: rgba(255, 255, 255, 0.1);
    background: linear-gradient(180deg, rgba(38, 44, 58, 0.96), rgba(28, 33, 44, 0.92));
    box-shadow:
        0 28px 80px rgba(0, 0, 0, 0.46),
        0 2px 8px rgba(0, 0, 0, 0.22);
}

:deep(.notifications-panel) {
    width: 100%;
}


.p-dark .menu-item.active-link {
    background: var(--p-blue-500-low-op) !important;
}

.menu-item {
    transform: translateZ(0);
    backface-visibility: hidden;
    -webkit-font-smoothing: antialiased;
    -moz-osx-font-smoothing: grayscale;
}

[dir="rtl"] .menu-item:hover {
    transform: translateX(-4px);
}

@keyframes menu-active-switch {
    0% {
        transform: translateX(6px) scale(0.985);
        filter: saturate(0.9);
    }
    60% {
        transform: translateX(-1px) scale(1.008);
        filter: saturate(1.06);
    }
    100% {
        transform: translateX(0) scale(1);
        filter: saturate(1);
    }
}

@keyframes menu-active-bar {
    0% {
        opacity: 0;
        transform: translateY(-50%) scaleY(0.3);
    }
    100% {
        opacity: 1;
        transform: translateY(-50%) scaleY(1);
    }
}

@keyframes menu-icon-pop {
    0% {
        transform: scale(0.85) translateX(-3px);
    }
    55% {
        transform: scale(1.12) translateX(1px);
    }
    100% {
        transform: scale(1) translateX(0);
    }
}

@keyframes menu-label-glide {
    0% {
        opacity: 0.45;
        transform: translateX(8px);
    }
    100% {
        opacity: 1;
        transform: translateX(0);
    }
}

[dir="rtl"] .rectangle.collapsed .menucrumb {
    transform: translateX(10px);
}

@media (max-height: 700px) {
    .menu {
        margin-bottom: 0.75rem;
    }

    .menu-item {
        height: 42px;
    }
}
</style>

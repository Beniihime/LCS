<template>
    <div
        class="sidebar-container"
        :class="[
            ['season-' + currentSeason, 'bg-image-' + currentSeason],
            { 'sidebar-mobile': isMobileMode },
            { 'sidebar-collapsed': collapsed, 'sidebar-expanded': !collapsed }
        ]"
    >
        <div class="rectangle" :class="{ 'season-overlay': !collapsed, 'collapsed': collapsed }">
            <div class="sidebar-top">
                <div v-if="debugMode && !collapsed" class="season-debug">
                    <Button
                        icon="pi pi-refresh"
                        @click="cycleSeason"
                        text
                        size="small"
                        v-tooltip="'Сменить сезон'"
                    />
                    <Tag :value="seasonName" :severity="getSeasonSeverity(currentSeason)"/>
                </div>

                <div class="d-flex align-items-center justify-content-center logo-wrapper">
                    <router-link :to="homeLink" class="logoLCS">
                        <Lcs />
                    </router-link>
                </div>

                <div class="sidebar-search">
                    <button
                        type="button"
                        class="collapsed-search-trigger"
                        aria-label="Поиск"
                        :tabindex="collapsed ? 0 : -1"
                        @click="openSearch('morph', $event.currentTarget.closest('.sidebar-search'))"
                    >
                        <i class="pi pi-search"></i>
                    </button>

                    <IconField class="searchBar">
                        <InputText
                            id="searchQuery"
                            name="searchQuery"
                            class="search"
                            readonly
                            :tabindex="collapsed ? -1 : 0"
                            placeholder="Поиск..."
                            @click="openSearch('morph', $event.currentTarget.closest('.sidebar-search'))"
                            @focus="openSearch('morph', $event.currentTarget.closest('.sidebar-search'))"
                        />
                    </IconField>
                </div>
            </div>

            <div class="sidebar-middle">
                <SidebarMenu
                    :collapsed="collapsed"
                    :guest="guest"
                    :primary-items="primaryMenuItems"
                    :direct-items="directMenuItems"
                    :services-catalog-items="servicesCatalogItems"
                    :platforms-catalog-items="platformsCatalogItems"
                    :admin-catalog-items="adminCatalogItems"
                    :show-services-menu="showServicesMenu"
                    @overlay-open="emit('overlay-open')"
                    @overlay-close="emit('overlay-close')"
                    @notifications-panel-open="emit('notifications-panel-open')"
                    @notifications-panel-close="emit('notifications-panel-close')"
                />
            </div>

            <div class="sidebar-bottom">
                <div v-if="!collapsed && allowSeasonSelection" class="season-selector">
                    <div class="season-label">
                        <i :class="seasonIcon" class="me-2"></i>
                        <span>Сезон: {{ seasonName }}</span>
                    </div>
                    <Select
                        v-model="selectedSeason"
                        :options="seasonOptions"
                        optionLabel="name"
                        optionValue="value"
                        @change="onSeasonChange"
                        class="season-select"
                        :placeholder="'Авто (' + seasonName + ')'"
                    />
                </div>

                <AccentColorEditor :isSideBarCollapse="collapsed" />

                <ThemeSwitcher :isSideBarCollapse="collapsed" hidden />

                <SidebarProfile :collapsed="collapsed" :guest="guest" />
            </div>
        </div>
    </div>

    <SidebarSearchOverlay ref="searchOverlayRef" :items="navigationSearchItems" />
</template>

<script setup>
import { computed, ref } from 'vue';

import Lcs from '@/assets/logo/lcs.svg';
import AccentColorEditor from '@/components/Utils/AccentColorEditor.vue';
import ThemeSwitcher from '@/components/Utils/ThemeSwitcher.vue';
import SidebarMenu from '@/components/Sidebar/SidebarMenu.vue';
import SidebarProfile from '@/components/Sidebar/SidebarProfile.vue';
import SidebarSearchOverlay from '@/components/Sidebar/SidebarSearchOverlay.vue';
import { useResponsiveLayout } from '@/composables/useResponsiveLayout.js';
import { useSidebarNavigation } from '@/composables/useSidebarNavigation.js';
import { useSidebarSeason } from '@/composables/useSidebarSeason.js';

const props = defineProps({
    collapsed: {
        type: Boolean,
        default: false
    },
    mobile: {
        type: Boolean,
        default: false
    },
    guest: {
        type: Boolean,
        default: false
    }
});

const emit = defineEmits(['overlay-open', 'overlay-close', 'notifications-panel-open', 'notifications-panel-close']);

const { isPhone } = useResponsiveLayout();
const isMobileMode = computed(() => props.mobile || isPhone.value);
const homeLink = computed(() => (props.guest ? '/schedule' : '/overview'));

const {
    debugMode,
    allowSeasonSelection,
    currentSeason,
    selectedSeason,
    seasonOptions,
    seasonName,
    seasonIcon,
    getSeasonSeverity,
    cycleSeason,
    onSeasonChange,
} = useSidebarSeason();

const {
    primaryMenuItems,
    directMenuItems,
    servicesCatalogItems,
    platformsCatalogItems,
    adminCatalogItems,
    showServicesMenu,
    navigationSearchItems,
} = useSidebarNavigation(() => props.guest);

const searchOverlayRef = ref(null);

const openSearch = (mode = 'morph', originElement = null) => {
    searchOverlayRef.value?.open(mode, originElement);
};
</script>

<style scoped>
/* ============ ОСНОВНЫЕ СТИЛИ САЙДБАРА ============ */
.sidebar-container {
    --sidebar-tint: rgba(var(--p-blue-500-rgb), 0.22);
    height: 100vh;
    display: flex;
    box-sizing: border-box;
    position: relative;
    overflow: hidden;
    will-change: transform;
    contain: strict;
    isolation: isolate;
    width: 100%;
    min-width: 0;
    max-width: 100%;
    background: rgba(var(--p-bg-color-rgb), 0.16);
}

.sidebar-container.sidebar-collapsed {
    width: 100% !important;
}

.sidebar-container.sidebar-expanded {
    width: 100% !important;
}

.sidebar-container.sidebar-mobile {
    min-height: 100%;
    height: 100%;
}

/* ============ МАТОВОЕ СТЕКЛО И МИКРОЗЕРНО ============ */
.sidebar-container::before {
    content: "";
    position: absolute;
    top: 0;
    left: 0;
    width: 100%;
    height: 100%;
    opacity: 1;
    z-index: 0;
    background:
        radial-gradient(circle at 12% 8%, var(--sidebar-tint), transparent 42%),
        radial-gradient(circle at 92% 78%, rgba(255, 255, 255, 0.13), transparent 38%),
        linear-gradient(160deg, rgba(255, 255, 255, 0.14), transparent 55%);
    transition: background 0.7s ease;
}

.sidebar-container::after {
    content: "";
    position: absolute;
    inset: 0;
    z-index: 0;
    pointer-events: none;
    opacity: 0.075;
    background-image: url("data:image/svg+xml,%3Csvg viewBox='0 0 180 180' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='.9'/%3E%3C/svg%3E");
    background-size: 170px 170px;
    mix-blend-mode: soft-light;
}

/* ============ ОСНОВНОЙ КОНТЕЙНЕР ============ */
.rectangle {
    display: flex;
    flex-direction: column;
    width: 100%;
    height: 100%;
    padding: 1.5rem 1rem;
    /* Горизонтальный padding анимируется вместе с компенсирующим
       отступом .menu-item-content — так ось иконок остаётся неподвижной. */
    transition:
        background 280ms ease,
        padding var(--sb-close-duration, 300ms) var(--sb-ease, cubic-bezier(0.32, 0.72, 0, 1));
    border-right: 1px solid rgba(255, 255, 255, 0.1);
    overflow: hidden;
    will-change: transform, padding;
    background: linear-gradient(
        160deg,
        rgba(var(--p-bg-color-rgb), 0.66) 0%,
        rgba(var(--p-bg-color-2-rgb), 0.44) 100%
    );
    backdrop-filter: blur(24px) saturate(135%);
    -webkit-backdrop-filter: blur(24px) saturate(135%);
    position: relative;
    z-index: 1;
}

.rectangle.season-overlay {
    background: linear-gradient(
        145deg,
        color-mix(in srgb, var(--sidebar-tint) 52%, rgba(var(--p-bg-color-rgb), 0.66)) 0%,
        rgba(var(--p-bg-color-2-rgb), 0.44) 64%
    );
}

.rectangle.collapsed {
    padding: 1.5rem 0.5rem;
}

.rectangle:not(.collapsed) {
    transition:
        background 280ms ease,
        padding var(--sb-open-duration, 460ms) var(--sb-ease, cubic-bezier(0.32, 0.72, 0, 1));
}

/* ============ СТРУКТУРНЫЕ БЛОКИ ============ */
.sidebar-top {
    flex-shrink: 0;
    z-index: 2;
}

.sidebar-middle {
    position: relative;
    flex: 1;
    overflow-y: auto;
    overflow-x: hidden;
    margin: .5rem 0;
    scrollbar-width: none;

    mask-image: linear-gradient(
        to bottom,
        rgba(0, 0, 0, 0.35) 0%,
        black 12%,
        black 88%,
        rgba(0, 0, 0, 0.35) 100%
    );
    -webkit-mask-image: linear-gradient(
        to bottom,
        rgba(0, 0, 0, 0.35) 0%,
        black 12%,
        black 88%,
        rgba(0, 0, 0, 0.35) 100%
    );
}

.sidebar-middle::-webkit-scrollbar {
    display: none;
}

/* Фоновый градиент */
.sidebar-middle::before {
    content: "";
    position: absolute;
    top: 0;
    left: 0;
    right: 0;
    bottom: 0;
    z-index: -1;
    opacity: 0.3;
    
    background: linear-gradient(
        180deg,
        rgba(255, 255, 255, 0) 0%,
        rgba(255, 255, 255, 0.8) 100%
    );
    
    .p-dark & {
        background: linear-gradient(
            180deg,
            rgba(0, 0, 0, 0) 0%,
            rgba(0, 0, 0, 0.6) 100%
        );
    }
}

.sidebar-bottom {
    display: flex;
    flex-direction: column;
    gap: .5rem;
    position: relative;
    padding-top: 1rem;
    z-index: 2;
    width: 100%;
    box-sizing: border-box;
    transition: padding var(--sb-close-duration, 300ms) var(--sb-ease, cubic-bezier(0.32, 0.72, 0, 1));
}

.rectangle:not(.collapsed) .sidebar-bottom {
    transition-duration: var(--sb-open-duration, 460ms);
}

.sidebar-bottom::before {
    position: absolute;
    top: 0;
    right: 1rem;
    left: 1rem;
    height: 1px;
    content: '';
    background: linear-gradient(
        90deg,
        transparent,
        color-mix(in srgb, var(--p-text-color) 20%, transparent),
        transparent
    );
}
.rectangle.collapsed .sidebar-bottom {
    padding: 0.5rem 0 0.125rem;
}

.rectangle.collapsed .sidebar-bottom::before {
    right: 0.65rem;
    left: 0.65rem;
}
.rectangle:not(.collapsed) .sidebar-bottom {
    align-items: stretch;
}
.rectangle.collapsed .sidebar-bottom {
    align-items: center;
}

/* ============ ЛОГОТИП ============ */
.logo-wrapper {
    margin-bottom: 2rem;
}

.logoLCS {
    display: block;
    transform: scale(1);
    transition:
        transform var(--sb-close-duration, 300ms) var(--sb-ease, cubic-bezier(0.32, 0.72, 0, 1)),
        filter 300ms ease;
    will-change: transform;
    filter: drop-shadow(0 2px 8px rgba(0, 0, 0, 0.15));
}

.rectangle:not(.collapsed) .logoLCS {
    transform: scale(0.85);
    transition-duration: var(--sb-open-duration, 460ms), 300ms;
}

.rectangle.collapsed .logoLCS {
    transform: scale(0.5);
}

.logoLCS:hover {
    transform: scale(0.95);
    filter: drop-shadow(0 4px 16px rgba(0, 0, 0, 0.25));
    transition-duration: 260ms, 260ms;
}

/* ============ ПОИСК ============ */
/* Одна и та же плашка морфится из квадратной кнопки в строку поиска:
   иконка остаётся слева, поле проявляется внутри неё. */
.sidebar-search {
    position: relative;
    display: flex;
    align-items: center;
    width: 48px;
    height: 48px;
    margin: 0 auto 0.75rem;
    border: 1px solid transparent;
    border-radius: 12px;
    background: transparent;
    overflow: hidden;
    transition:
        width var(--sb-open-duration, 460ms) var(--sb-ease, cubic-bezier(0.32, 0.72, 0, 1)),
        background-color 260ms ease,
        border-color 260ms ease,
        box-shadow 260ms ease;
}

.rectangle:not(.collapsed) .sidebar-search {
    width: 100%;
    margin-right: 0;
    margin-left: 0;
    background: rgba(255, 255, 255, 0.1);
    border-color: rgba(255, 255, 255, 0.2);
}

.sidebar-search:focus-within {
    background: rgba(255, 255, 255, 0.15);
    border-color: rgba(var(--p-blue-500-rgb), 0.5);
    box-shadow: 0 0 0 3px rgba(var(--p-blue-500-rgb), 0.1);
}

.sidebar-search .searchBar {
    width: 100%;
}

.searchBar {
    opacity: 0;
    transform: translateX(-6px);
    visibility: hidden;
    pointer-events: none;
    transition:
        opacity 140ms ease,
        transform var(--sb-close-duration, 300ms) var(--sb-ease, cubic-bezier(0.32, 0.72, 0, 1)),
        visibility 0s linear var(--sb-close-duration, 300ms);
    will-change: opacity, transform;
}

.rectangle:not(.collapsed) .searchBar {
    opacity: 1;
    transform: translateX(0);
    visibility: visible;
    pointer-events: auto;
    transition:
        opacity 240ms var(--sb-ease, cubic-bezier(0.32, 0.72, 0, 1)),
        transform var(--sb-open-duration, 460ms) var(--sb-ease, cubic-bezier(0.32, 0.72, 0, 1)),
        visibility 0s linear;
}

.collapsed-search-trigger {
    position: absolute;
    inset: 0 auto 0 0;
    z-index: 1;
    display: grid;
    width: 48px;
    height: 48px;
    place-items: center;
    border: 0;
    border-radius: 12px;
    background: transparent;
    color: var(--p-text-color);
    cursor: pointer;
    opacity: 1;
    visibility: visible;
    pointer-events: auto;
    transition:
        background 220ms ease,
        color 220ms ease,
        opacity 180ms ease;
}

.rectangle:not(.collapsed) .collapsed-search-trigger {
    opacity: 1;
    visibility: visible;
    pointer-events: auto;
    cursor: pointer;
}

.collapsed-search-trigger:hover {
    background: var(--p-blue-500-low-op);
    color: var(--p-primary-color);
}

.rectangle:not(.collapsed) .collapsed-search-trigger:hover {
    background: transparent;
    color: var(--p-text-color);
}

.collapsed-search-trigger .pi {
    font-size: 1.25rem;
}

.search {
    width: 100%;
    height: 48px;
    padding: 0 1rem 0 3rem;
    border: 0;
    border-radius: 12px;
    background: transparent;
    box-shadow: none;
    font-size: 14px;
    transition: background-color 220ms ease, color 220ms ease;
}

.search:focus {
    background: transparent;
    border-color: transparent;
    box-shadow: none;
}


/* ============ SEASON SELECTOR ============ */
.season-selector {
    margin: 1rem 0;
    padding: 1rem;
    background: rgba(255, 255, 255, 0.05);
    border-radius: 12px;
    transition: all 0.4s cubic-bezier(0.16, 1, 0.3, 1);
}

.season-label {
    display: flex;
    align-items: center;
    margin-bottom: 0.5rem;
    font-family: 'SF Pro Rounded', -apple-system, BlinkMacSystemFont, sans-serif;
    font-weight: 500;
    color: var(--p-text-color);
}

.season-select {
    width: 100%;
    transition: all 0.3s cubic-bezier(0.16, 1, 0.3, 1);
}

/* ============ АНИМАЦИЯ ПРИ ПЕРЕКЛЮЧЕНИИ ============ */
.sidebar-container {
    animation: sidebarEntrance 0.6s cubic-bezier(0.16, 1, 0.3, 1) forwards;
}

@keyframes sidebarEntrance {
    0% {
        opacity: 0;
        transform: translateX(-20px);
    }
    100% {
        opacity: 1;
        transform: translateX(0);
    }
}

/* ============ ОПТИМИЗАЦИЯ ДЛЯ MOBILE ============ */
@media (prefers-reduced-motion: reduce) {
    :deep(*),
    :deep(*::before),
    :deep(*::after) {
        animation-duration: 0.01ms !important;
        animation-iteration-count: 1 !important;
        transition-duration: 0.01ms !important;
        transition-delay: 0s !important;
    }
}

/* ============ TOOLTIP ADJUSTMENTS ============ */
[v-tooltip] {
    position: relative;
}

/* ============ DARK THEME ADJUSTMENTS ============ */
.p-dark .rectangle {
    background: linear-gradient(
        180deg,
        rgba(30, 30, 40, 0.15) 0%,
        rgba(20, 20, 30, 0.65) 100%
    );
    border-right: 1px solid rgba(255, 255, 255, 0.05);
}

.p-dark .sidebar-search {
    background: rgba(255, 255, 255, 0.05);
    border-color: rgba(255, 255, 255, 0.1);
}

.p-dark .sidebar-search:focus-within {
    background: rgba(255, 255, 255, 0.09);
    border-color: rgba(var(--p-blue-500-rgb), 0.5);
}

.p-dark .search {
    background: transparent;
    border-color: transparent;
    color: var(--p-text-color);
}


.sidebar-container,
.rectangle {
    transform: translateZ(0);
    backface-visibility: hidden;
    -webkit-font-smoothing: antialiased;
    -moz-osx-font-smoothing: grayscale;
}

[dir="rtl"] .sidebar-container {
    border-left: 1px solid rgba(255, 255, 255, 0.1);
    border-right: none;
}

/* ============ DEBUG MODE ============ */
.season-debug {
    position: absolute;
    top: 1rem;
    right: 1rem;
    z-index: 1000;
    display: flex;
    gap: 0.5rem;
    align-items: center;
}

/* ============ RESPONSIVE ADJUSTMENTS ============ */
@media (max-width: 767px) {
    .sidebar-container:not(.sidebar-mobile) {
        width: 90px !important;
        max-width: 90px;
        border-radius: 0;
    }
    
    .sidebar-container.sidebar-expanded:not(.sidebar-mobile) {
        width: 280px !important;
        max-width: 280px;
    }

    .sidebar-container.sidebar-mobile {
        width: 100% !important;
        max-width: none;
        border-radius: 0;
    }
    
    .rectangle {
        padding: 1rem 0.5rem;
    }
    
    .rectangle:not(.collapsed) {
        padding: 1.5rem 1rem;
    }
}

@media (max-height: 700px) {
    .sidebar-middle {
        margin: 0.5rem 0;
    }
}

/* ============ ЭФФЕКТ ПРИ СКРОЛЛЕ ============ */
.sidebar-middle.scrolling::after {
    opacity: 1;
}

/* ============ PRINT STYLES ============ */
@media print {
    .sidebar-container {
        display: none;
    }
}

/* ============ ОПТИМИЗАЦИЯ ДЛЯ IOS ============ */
@supports (-webkit-touch-callout: none) {
    .sidebar-middle {
        -webkit-overflow-scrolling: touch;
    }
}

</style>

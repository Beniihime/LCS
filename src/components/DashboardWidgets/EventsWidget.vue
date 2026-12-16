<template>
    <div class="panel-card events-widget">
        <div class="panel-header">
            <h3>Мероприятия</h3>
            <router-link
                class="panel-header-action"
                to="/services/events"
                aria-label="Открыть мероприятия"
                v-tooltip.top="'Открыть мероприятия'"
            >
                <i class="pi pi-arrow-up-right"></i>
            </router-link>
        </div>

        <div class="events-widget-tabs" role="tablist" aria-label="Список мероприятий">
            <button
                v-for="tab in TABS"
                :key="tab.id"
                type="button"
                role="tab"
                class="events-widget-tab"
                :class="{ 'is-active': activeTab === tab.id }"
                :aria-selected="activeTab === tab.id"
                @click="selectTab(tab.id)"
            >
                {{ tab.label }}
                <span v-if="tabCount(tab.id) !== null" class="events-widget-tab-count">
                    {{ tabCount(tab.id) }}
                </span>
            </button>
        </div>

        <div class="panel-content">
            <div v-if="activeSlot.loading" class="schedule-skeleton">
                <Skeleton v-for="item in 3" :key="`events-skeleton-${item}`" width="100%" height="3rem" borderRadius="12px" />
            </div>

            <AsyncState
                v-else-if="activeSlot.error"
                tone="error"
                icon="pi pi-exclamation-triangle"
                title="Не удалось загрузить мероприятия"
                description="Проверьте соединение и попробуйте ещё раз."
                retry
                @retry="loadTab(activeTab, { force: true })"
            />

            <div v-else-if="activeItems.length" class="events-widget-list">
                <button
                    v-for="event in activeItems"
                    :key="event.id"
                    type="button"
                    class="events-widget-item"
                    :class="{ 'is-visited': isVisited(event) }"
                    @click="openEvent(event)"
                >
                    <span class="events-widget-date" :title="dateBadge(event).title" aria-hidden="true">
                        <strong>{{ dateBadge(event).day }}</strong>
                        <span>{{ dateBadge(event).month }}</span>
                    </span>
                    <span class="events-widget-body">
                        <strong>{{ event.title || 'Мероприятие' }}</strong>
                        <span v-if="rowMeta(event)">{{ rowMeta(event) }}</span>
                    </span>
                    <i class="pi pi-arrow-right events-widget-arrow" aria-hidden="true"></i>
                </button>
            </div>

            <div v-else class="events-widget-empty">
                <span>{{ emptyLabel }}</span>
                <router-link to="/services/events">Все мероприятия</router-link>
            </div>
        </div>

        <EventDetailDialog
            v-model:visible="isDetailVisible"
            :event="selectedEvent"
            @registered="onParticipationChanged"
            @unregistered="onParticipationChanged"
        />
    </div>
</template>

<script setup>
import { computed, onMounted, reactive, ref } from 'vue';

import AsyncState from '@/components/Utils/AsyncState.vue';
import EventDetailDialog from '@/components/Events/EventDetailDialog.vue';
import { getEventPublic, getRecommendedEvents, getRegisteredEvents } from '@/api/events.js';
import { isActiveParticipation, normalizeEvent, normalizeEvents } from '@/utils/eventModel.js';
import { getEventDateBadge, getTodayKey } from '@/utils/events.js';

const TABS = [
    { id: 'registered', label: 'Мои' },
    { id: 'recommended', label: 'Интересное' },
];

const LOADERS = {
    registered: getRegisteredEvents,
    recommended: getRecommendedEvents,
};

const PREVIEW_SIZE = 3;

const activeTab = ref('registered');
const isDetailVisible = ref(false);
const selectedEvent = ref(null);

const state = reactive({
    registered: { items: [], loading: false, error: false, loaded: false },
    recommended: { items: [], loading: false, error: false, loaded: false },
});

const activeSlot = computed(() => state[activeTab.value]);

const activeItems = computed(() => activeSlot.value.items.slice(0, PREVIEW_SIZE));

const emptyLabel = computed(() => (
    activeTab.value === 'registered'
        ? 'Вы пока никуда не записаны'
        : 'Пока нечего рекомендовать'
));

const isUpcoming = (event) => {
    const key = event.endDate || event.date;
    return Boolean(key) && key >= getTodayKey();
};

const sortByDate = (left, right) => String(left.date).localeCompare(String(right.date));

const loadTab = async (tab, { force = false } = {}) => {
    const slot = state[tab];
    if (!slot || slot.loading || (slot.loaded && !force)) return;

    slot.loading = true;
    slot.error = false;

    try {
        const response = await LOADERS[tab]({}, 1);
        const items = normalizeEvents(response?.entities ?? [])
            .filter((event) => isUpcoming(event))
            .filter((event) => (
                tab === 'registered'
                    ? isActiveParticipation(event.participationState)
                    : !isActiveParticipation(event.participationState)
            ))
            .sort(sortByDate);

        slot.items = items;
        slot.loaded = true;
    } catch (error) {
        console.debug('Не удалось загрузить мероприятия для виджета:', error);
        slot.items = [];
        slot.loaded = false;
        slot.error = true;
    } finally {
        slot.loading = false;
    }
};

const selectTab = (tab) => {
    if (activeTab.value === tab) return;

    activeTab.value = tab;
    loadTab(tab);
};

const tabCount = (tab) => (state[tab].loaded ? state[tab].items.length : null);

const dateBadge = (event) => getEventDateBadge(event.date, event.endDate);

const metaLabel = (event) => [dateBadge(event).rangeEnd, event.time, event.location]
    .filter(Boolean)
    .join(' · ');

const isVisited = (event) => event.participationState === 'Visited';

const rowMeta = (event) => [metaLabel(event), isVisited(event) ? 'Посещено' : '']
    .filter(Boolean)
    .join(' · ');

const openEvent = async (event) => {
    if (!event) return;

    selectedEvent.value = event;
    isDetailVisible.value = true;

    try {
        const response = await getEventPublic(event.id);
        if (response?.data) selectedEvent.value = normalizeEvent(response.data);
    } catch {
        // Данные из списка уже позволяют показать карточку.
    }
};

const onParticipationChanged = () => {
    loadTab('registered', { force: true });
    if (state.recommended.loaded) {
        loadTab('recommended', { force: true });
    }
};

onMounted(() => loadTab('registered'));
</script>

<style scoped src="./dashboardWidget.css"></style>

<style scoped>
.events-widget-tabs {
    display: flex;
    gap: 4px;
    margin-bottom: 10px;
    padding: 3px;
    border-radius: 0.72rem;
    background: color-mix(in srgb, var(--p-primary-color) 6%, transparent);
}

.events-widget-tab {
    display: inline-flex;
    align-items: center;
    gap: 0.35rem;
    flex: 1 1 0;
    justify-content: center;
    padding: 0.35rem 0.6rem;
    border: 0;
    border-radius: 0.6rem;
    background: transparent;
    color: var(--p-grey-2);
    font: inherit;
    font-size: 0.8rem;
    font-weight: 600;
    cursor: pointer;
    transition: background-color 0.2s ease, color 0.2s ease;
}

.events-widget-tab:hover {
    color: var(--p-text-color);
}

.events-widget-tab.is-active {
    background: var(--p-primary-color);
    color: var(--p-primary-contrast-color, #fff);
}

.events-widget-tab-count {
    font-size: 0.72rem;
    opacity: 0.8;
}

.events-widget-list {
    display: flex;
    flex-direction: column;
    gap: 8px;
}

.events-widget-item {
    display: flex;
    align-items: center;
    gap: 10px;
    width: 100%;
    padding: 8px 10px;
    border: 1px solid rgba(var(--p-primary-500-rgb), 0.14);
    border-radius: 12px;
    background: transparent;
    color: inherit;
    font: inherit;
    text-align: left;
    cursor: pointer;
    transition: background-color 0.2s ease, border-color 0.2s ease, transform 0.2s ease;
}

.events-widget-item:hover {
    background: rgba(var(--p-primary-500-rgb), 0.06);
    border-color: rgba(var(--p-primary-500-rgb), 0.28);
    transform: translateX(2px);
}

.events-widget-item.is-visited {
    opacity: 0.78;
}

.events-widget-item.is-visited:hover {
    opacity: 1;
}

.events-widget-date {
    display: flex;
    flex: 0 0 auto;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    min-width: 2.6rem;
    padding: 0.25rem 0.25rem;
    border-radius: 0.6rem;
    background: color-mix(in srgb, var(--p-primary-color) 10%, transparent);
    color: var(--p-primary-color);
    line-height: 1.1;
}

.events-widget-date strong {
    font-size: 0.88rem;
    font-weight: 700;
    white-space: nowrap;
}

.events-widget-date span {
    font-size: 0.66rem;
    text-transform: lowercase;
    opacity: 0.85;
}

.events-widget-body {
    display: flex;
    flex: 1;
    min-width: 0;
    flex-direction: column;
    gap: 2px;
}

.events-widget-body strong {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    color: var(--p-text-color);
    font-size: 0.88rem;
}

.events-widget-body span {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    color: var(--p-grey-2);
    font-size: 0.74rem;
}

.events-widget-arrow {
    flex: 0 0 auto;
    color: var(--p-primary-color);
    font-size: 0.75rem;
    opacity: 0.7;
}

.events-widget-empty {
    display: flex;
    flex-direction: column;
    gap: 8px;
    padding: 4px 0;
    color: var(--p-grey-2);
    font-size: 0.82rem;
}

.events-widget-empty a {
    align-self: flex-start;
    color: var(--p-primary-color);
    font-weight: 700;
    font-size: 0.8rem;
    text-decoration: none;
}

.events-widget-empty a:hover {
    text-decoration: underline;
}
</style>

<template>
    <main>
        <div class="content-wrapper">
            <header class="events-hero">
                <div class="events-hero-copy">
                    <h3 class="m-0">Мероприятия</h3>
                    <p class="events-subtitle">
                        События, встречи и активности университета. Выбирайте интересное и следите за расписанием.
                    </p>
                </div>

                <div class="events-hero-actions">
                    <button
                        type="button"
                        class="events-hero-toggle"
                        aria-label="Мои теги"
                        v-tooltip="'Мои теги'"
                        @click="isUserTagsVisible = true"
                    >
                        <i class="pi pi-user-edit" aria-hidden="true"></i>
                    </button>

                    <button
                        v-if="canCreate && viewMode === 'management'"
                        type="button"
                        class="events-hero-toggle"
                        aria-label="Создать мероприятие"
                        v-tooltip="'Создать мероприятие'"
                        @click="openCreate"
                    >
                        <i class="pi pi-plus" aria-hidden="true"></i>
                    </button>

                    <button
                        v-if="canManageTags && viewMode === 'management'"
                        type="button"
                        class="events-hero-toggle"
                        aria-label="Управление тегами"
                        v-tooltip="'Управление тегами'"
                        @click="isTagsVisible = true"
                    >
                        <i class="pi pi-tags" aria-hidden="true"></i>
                    </button>

                    <button
                        v-if="canOpenManagement"
                        type="button"
                        class="events-hero-toggle"
                        :class="{ 'events-hero-manage--active': viewMode === 'management' }"
                        :aria-label="viewMode === 'management' ? 'Вернуться к афише' : 'Управление мероприятиями'"
                        :aria-pressed="viewMode === 'management'"
                        v-tooltip="viewMode === 'management' ? 'Вернуться к афише' : 'Управление мероприятиями'"
                        @click="toggleManagement"
                    >
                        <i :class="viewMode === 'management' ? 'pi pi-check' : 'pi pi-cog'" aria-hidden="true"></i>
                    </button>
                </div>
            </header>

            <template v-if="fullList">
                <section class="events-section events-registered-list">
                    <div class="events-registered-bar">
                        <Button
                            label="Ко всем мероприятиям"
                            icon="pi pi-arrow-left"
                            severity="secondary"
                            outlined
                            size="small"
                            @click="fullList = null"
                        />

                        <div class="events-registered-heading">
                            <h2 class="events-registered-title">{{ fullListTitle }}</h2>
                            <span class="events-registered-count">{{ fullListCountLabel }}</span>
                        </div>
                    </div>

                    <EventGridSection
                        :show-header="false"
                        :events="fullListEvents"
                        :editable="viewMode === 'management'"
                        empty-text="Список пуст."
                        @open="openEvent"
                        @preview="openEvent"
                        @edit="openEdit"
                    />
                </section>
            </template>

            <template v-else-if="viewMode === 'management'">
                <section v-if="canAdmin" class="events-section">
                    <EventFeedRow
                        title="Все мероприятия"
                        subtitle="Включая мероприятия, созданные другими"
                        :events="allFeedEvents"
                        :show-all-label="hasMoreAllEvents ? 'Все мероприятия' : ''"
                        :editable="true"
                        @open="openEvent"
                        @preview="openEvent"
                        @edit="openEdit"
                        @show-all="openManageList('all')"
                    />
                </section>

                <section v-if="canManage || canAdmin" class="events-section">
                    <EventFeedRow
                        title="Мои мероприятия"
                        :events="myFeedEvents"
                        :show-all-label="hasMoreMy ? 'Все мои мероприятия' : ''"
                        :editable="viewMode === 'management'"
                        @open="openEvent"
                        @preview="openEvent"
                        @edit="openEdit"
                        @show-all="fullList = 'my'"
                    />
                </section>

                <section v-if="canAdmin" class="events-section">
                    <EventFeedRow
                        title="Предложенные мероприятия"
                        :events="suggestedFeedEvents"
                        :show-all-label="hasMoreSuggested ? 'Все предложенные' : ''"
                        :editable="true"
                        @open="openEvent"
                        @preview="openEvent"
                        @edit="openEdit"
                        @show-all="openManageList('suggested')"
                    />
                </section>

                <section v-if="canAdmin" class="events-section">
                    <EventFeedRow
                        title="Принятые мероприятия"
                        :events="acceptedFeedEvents"
                        :show-all-label="hasMoreAccepted ? 'Все принятые' : ''"
                        :editable="true"
                        @open="openEvent"
                        @preview="openEvent"
                        @edit="openEdit"
                        @show-all="openManageList('accepted')"
                    />
                </section>

                <section v-if="canAdmin" class="events-section">
                    <EventFeedRow
                        title="Отклонённые мероприятия"
                        :events="rejectedFeedEvents"
                        :show-all-label="hasMoreRejected ? 'Все отклонённые' : ''"
                        :editable="true"
                        @open="openEvent"
                        @preview="openEvent"
                        @edit="openEdit"
                        @show-all="openManageList('rejected')"
                    />
                </section>

                <section v-if="canCheckIn" class="events-section">
                    <EventFeedRow
                        title="Управление посещением"
                        subtitle="Мероприятия, где вы отвечаете за ручную отметку"
                        :events="manualCheckInFeedEvents"
                        :show-all-label="hasMoreManualCheckIn ? 'Все мероприятия' : ''"
                        @open="openCheckIn"
                        @show-all="openManageList('manual-checkin')"
                    />
                </section>
            </template>

            <template v-else>
                <section class="events-section">
                    <IconField class="events-search">
                        <InputIcon class="pi pi-search" />
                        <InputText
                            v-model="query"
                            placeholder="Название"
                            aria-label="Поиск мероприятий"
                        />
                    </IconField>

                    <div class="events-tags-shell">
                        <Button
                            icon="pi pi-angle-left"
                            text
                            rounded
                            severity="secondary"
                            class="events-scroll-button"
                            aria-label="Прокрутить теги назад"
                            @click="scrollTags(-1)"
                        />

                        <div ref="tagsTrackRef" class="events-tags">
                            <button
                                type="button"
                                class="events-tag"
                                :class="{ 'events-tag--active': selectedTags.length === 0 }"
                                @click="resetTags"
                            >
                                Все
                            </button>
                            <button
                                v-for="tag in visibleTags"
                                :key="tag.id"
                                type="button"
                                class="events-tag"
                                :class="{ 'events-tag--active': selectedTags.includes(tag.id) }"
                                @click="toggleTag(tag.id)"
                            >
                                {{ tag.title }}
                            </button>
                        </div>

                        <Button
                            icon="pi pi-angle-right"
                            text
                            rounded
                            severity="secondary"
                            class="events-scroll-button"
                            aria-label="Прокрутить теги вперёд"
                            @click="scrollTags(1)"
                        />

                        <IconField class="events-tag-search">
                            <InputIcon class="pi pi-search" />
                            <InputText v-model="tagQuery" placeholder="Поиск тега" aria-label="Поиск тега" />
                        </IconField>
                    </div>
                </section>

                <section class="events-section">
                    <div class="events-strip-shell">
                        <Button
                            icon="pi pi-angle-left"
                            text
                            rounded
                            severity="secondary"
                            class="events-scroll-button"
                            aria-label="Прокрутить дни назад"
                            @click="scrollDays(-1)"
                        />

                        <div ref="daysTrackRef" class="events-days">
                            <div v-for="group in daysByMonth" :key="group.key" class="events-month">
                                <span class="events-month-name">{{ group.label }}</span>
                                <div class="events-month-days">
                                    <button
                                        v-for="day in group.days"
                                        :key="day.key"
                                        type="button"
                                        class="events-day"
                                        :class="{
                                            'events-day--selected': day.key === selectedDateKey,
                                            'events-day--today': day.isToday,
                                            'events-day--weekend': day.isWeekend,
                                        }"
                                        :aria-label="`${day.number} ${group.label}`"
                                        :data-day-key="day.key"
                                        @click="selectDay(day.key)"
                                    >
                                        <span class="events-day-number">{{ day.number }}</span>
                                        <span class="events-day-weekday">{{ day.weekday }}</span>
                                        <span v-if="day.hasEvents" class="events-day-dot"></span>
                                    </button>
                                </div>
                            </div>

                            <div class="events-month">
                                <span class="events-month-name">&nbsp;</span>
                                <div class="events-month-days">
                                    <button
                                        type="button"
                                        class="events-day events-day--tail"
                                        :class="{ 'events-day--selected': isPickerOpen }"
                                        aria-label="Выбрать дату"
                                        @click="togglePicker"
                                    >
                                        <i class="pi pi-calendar-plus" aria-hidden="true"></i>
                                        <span class="events-day-weekday">Дата</span>
                                    </button>
                                </div>
                            </div>
                        </div>

                        <Button
                            icon="pi pi-angle-right"
                            text
                            rounded
                            severity="secondary"
                            class="events-scroll-button"
                            aria-label="Прокрутить дни вперёд"
                            @click="scrollDays(1)"
                        />
                    </div>

                    <OverlayPanel ref="calendarPanelRef" @show="isPickerOpen = true" @hide="isPickerOpen = false">
                        <DatePicker
                            v-model="pickerValue"
                            inline
                            :showButtonBar="true"
                            :responsiveOptions="pickerResponsiveOptions"
                            @date-select="onCalendarDateSelect"
                        >
                            <template #date="{ date }">
                                <span class="events-calendar-cell">
                                    <span class="events-calendar-number">{{ date.day }}</span>
                                    <span
                                        class="events-calendar-dot"
                                        :class="{ 'events-calendar-dot--empty': !hasEvent(date) }"
                                    ></span>
                                </span>
                            </template>
                        </DatePicker>
                    </OverlayPanel>
                </section>

                <div v-if="loading && !events.length" class="events-loading">
                    <Skeleton v-for="index in 4" :key="index" height="220px" borderRadius="16px" />
                </div>

                <div v-else-if="error && !events.length" class="events-error">
                    <i class="pi pi-exclamation-circle" aria-hidden="true"></i>
                    <span>{{ error }}</span>
                    <Button label="Повторить" icon="pi pi-refresh" outlined size="small" @click="loadAll" />
                </div>

                <template v-else>
                    <section v-if="!hasActiveFilters" class="events-section">
                        <EventFeedRow
                            title="Вы записаны"
                            :events="registeredFeedEvents"
                            :show-all-label="hasMoreRegistered ? 'Все мои записи' : ''"
                            @open="openEvent"
                            @show-all="fullList = 'registered'"
                        />
                    </section>

                    <section v-if="!hasActiveFilters" class="events-section">
                        <EventFeedRow
                            title="Вам может быть интересно"
                            :events="recommendedEvents"
                            @open="openEvent"
                        />
                    </section>

                    <section v-if="!hasActiveFilters" class="events-section">
                        <EventFeedRow title="Популярное" :events="popularEvents" @open="openEvent" />
                    </section>

                    <section v-if="!hasActiveFilters" class="events-section">
                        <EventFeedRow title="Скоро" :events="soonEvents" @open="openEvent" />
                    </section>

                    <section class="events-section">
                        <div v-if="hasActiveFilters" class="events-results-bar">
                            <span class="events-results-count">{{ resultsLabel }}</span>
                            <Button
                                label="Сбросить фильтры"
                                icon="pi pi-filter-slash"
                                severity="secondary"
                                outlined
                                size="small"
                                @click="resetFilters"
                            />
                        </div>

                        <div v-if="searchLoading" class="events-loading">
                            <Skeleton v-for="index in 4" :key="index" height="220px" borderRadius="16px" />
                        </div>

                        <EventGridSection
                            v-else
                            :title="hasActiveFilters ? 'Результаты' : 'Все мероприятия'"
                            :events="gridEvents"
                            :show-header="true"
                            @reset="resetFilters"
                            @open="openEvent"
                        />
                    </section>
                </template>
            </template>
        </div>

        <EventCreateDialog
            v-model:visible="isCreateVisible"
            @created="onEventCreated"
        />

        <EventDetailDialog
            v-model:visible="isDetailVisible"
            :event="selectedEvent"
            @open-similar="openEvent"
            @registered="onEventRegistrationChanged"
            @unregistered="onEventRegistrationChanged"
        />

        <EventCheckInParticipantsDialog
            v-model:visible="isCheckInVisible"
            :event="selectedCheckInEvent"
            @changed="onCheckInChanged"
        />

        <EventUserTagsDialog
            v-model:visible="isUserTagsVisible"
            @changed="onUserTagsChanged"
        />

        <EventTagsDialog
            v-if="canManageTags"
            v-model:visible="isTagsVisible"
            @changed="onTagsChanged"
        />
    </main>
</template>

<script setup>
import { computed, nextTick, onMounted, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import Button from 'primevue/button';
import DatePicker from 'primevue/datepicker';
import IconField from 'primevue/iconfield';
import InputIcon from 'primevue/inputicon';
import InputText from 'primevue/inputtext';
import OverlayPanel from 'primevue/overlaypanel';
import Skeleton from 'primevue/skeleton';

import { getEventPublic } from '@/api/events.js';
import EventCheckInParticipantsDialog from '@/components/Events/EventCheckInParticipantsDialog.vue';
import EventCreateDialog from '@/components/Events/EventCreateDialog.vue';
import EventDetailDialog from '@/components/Events/EventDetailDialog.vue';
import EventFeedRow from '@/components/Events/EventFeedRow.vue';
import EventGridSection from '@/components/Events/EventGridSection.vue';
import EventTagsDialog from '@/components/Events/EventTagsDialog.vue';
import EventUserTagsDialog from '@/components/Events/EventUserTagsDialog.vue';
import { useEventsPage } from '@/composables/useEventsPage.js';
import { usePermissionStore } from '@/stores/permissions.js';
import { normalizeEvent } from '@/utils/eventModel.js';
import {
    canChangeEventStatus,
    canCreateEvent,
    canCreateEventAdmin,
    canUpdateEvent,
} from '@/utils/eventPermissions.js';
import { countLabel, toDateKey } from '@/utils/events.js';

const {
    events,
    visibleTags,
    query,
    tagQuery,
    selectedTags,
    selectedDateKey,
    daysByMonth,
    hasActiveFilters,
    registeredEvents,
    registeredFeedEvents,
    hasMoreRegistered,
    recommendedEvents,
    popularEvents,
    soonEvents,
    gridEvents,
    myEvents,
    myFeedEvents,
    hasMoreMy,
    suggestedFeedEvents,
    acceptedFeedEvents,
    rejectedFeedEvents,
    allFeedEvents,
    hasMoreSuggested,
    hasMoreAccepted,
    hasMoreRejected,
    hasMoreAllEvents,
    manualCheckInFeedEvents,
    hasMoreManualCheckIn,
    canManage,
    canAdmin,
    canCheckIn,
    canOpenManagement,
    canManageTags,
    loading,
    error,
    searchLoading,
    toggleTag,
    resetTags,
    resetFilters,
    selectDate,
    hasEvent,
    loadAll,
    loadManagementLists,
} = useEventsPage();

const route = useRoute();
const router = useRouter();
const permissionStore = usePermissionStore();
const canCreate = computed(() => (
    canCreateEvent(permissionStore) || canCreateEventAdmin(permissionStore)
));

const viewMode = ref('board');
const fullList = ref(null);
const selectedEvent = ref(null);
const isCreateVisible = ref(false);
const isDetailVisible = ref(false);
const isTagsVisible = ref(false);
const isUserTagsVisible = ref(false);
const selectedCheckInEvent = ref(null);
const isCheckInVisible = ref(false);

const tagsTrackRef = ref(null);
const daysTrackRef = ref(null);
const calendarPanelRef = ref(null);
const pickerValue = ref(null);
const isPickerOpen = ref(false);

const pickerResponsiveOptions = [
    { breakpoint: '1200px', value: 2 },
    { breakpoint: '760px', value: 1 },
];

const fullListSources = {
    registered: {
        events: registeredEvents,
        title: 'Мои записи',
    },
    my: {
        events: myEvents,
        title: 'Мои мероприятия',
    },
};

const fullListEvents = computed(() => (fullList.value ? fullListSources[fullList.value].events.value : []));
const fullListTitle = computed(() => (fullList.value ? fullListSources[fullList.value].title : ''));
const fullListCountLabel = computed(() => countLabel(fullListEvents.value.length, ['мероприятие', 'мероприятия', 'мероприятий']));
const resultsLabel = computed(() => (
    searchLoading.value
        ? 'Поиск…'
        : countLabel(gridEvents.value.length, ['мероприятие', 'мероприятия', 'мероприятий'])
));

const scrollBy = (element, direction) => {
    element?.scrollBy({
        left: direction * Math.max(240, element.clientWidth * 0.7),
        behavior: 'smooth',
    });
};

const scrollTags = (direction) => scrollBy(tagsTrackRef.value, direction);
const scrollDays = (direction) => scrollBy(daysTrackRef.value, direction);

const revealDay = (key) => {
    const track = daysTrackRef.value;
    const target = track?.querySelector(`[data-day-key="${key}"]`);
    if (!track || !target) return;

    track.scrollTo({
        left: target.offsetLeft - track.clientWidth / 2 + target.clientWidth / 2,
        behavior: 'smooth',
    });
};

const selectDay = (key) => {
    selectDate(key);
    revealDay(key);
    isPickerOpen.value = false;
};

const togglePicker = (event) => {
    calendarPanelRef.value?.toggle(event);
};

const onCalendarDateSelect = () => {
    const key = selectedDateKey.value;
    if (key) revealDay(key);
    calendarPanelRef.value?.hide();
};

const openManageList = (scope) => {
    router.push({ name: 'EventList', params: { scope } });
};

const toggleManagement = () => {
    if (viewMode.value === 'management') {
        viewMode.value = 'board';
    } else {
        resetFilters();
        fullList.value = null;
        viewMode.value = 'management';
        loadManagementLists();
    }
};

const openEvent = async (event) => {
    if (!event) return;

    selectedEvent.value = event;
    isDetailVisible.value = true;

    try {
        const response = await getEventPublic(event.id);
        if (response?.data) selectedEvent.value = normalizeEvent(response.data);
    } catch {
        // Карточка из списка уже содержит основные данные.
    }
};

const openCheckIn = (event) => {
    if (!event) return;

    selectedCheckInEvent.value = event;
    isCheckInVisible.value = true;
};

const onCheckInChanged = () => {
    loadManagementLists();
};

const openCreate = () => {
    isCreateVisible.value = true;
};

const onEventCreated = async (eventId) => {
    isCreateVisible.value = false;
    if (!eventId) return;

    if (!canUpdateEvent(permissionStore) && !canChangeEventStatus(permissionStore)) {
        await loadAll();
        await router.push({ name: 'Events' });
        return;
    }

    await router.push({
        name: 'EventEdit',
        params: { eventId },
        query: {
            returnTo: route.fullPath,
            mode: 'management',
        },
    });
};

const openEdit = (event) => {
    if (!event?.id) return;

    router.push({
        name: 'EventEdit',
        params: { eventId: event.id },
        query: {
            returnTo: route.fullPath,
            mode: 'management',
        },
    });
};

const onTagsChanged = async () => {
    await loadAll();
};

const onEventRegistrationChanged = async (eventId) => {
    await loadAll();

    if (!eventId) return;

    try {
        const response = await getEventPublic(eventId);
        if (response?.data) selectedEvent.value = normalizeEvent(response.data);
    } catch {
        // Оставляем уже открытое мероприятие.
    }
};

const onUserTagsChanged = async () => {
    await loadAll();
};

watch(selectedDateKey, (key) => {
    pickerValue.value = key ? new Date(`${key}T00:00:00`) : null;
});

watch(pickerValue, (value) => {
    if (!(value instanceof Date)) return;
    selectDate(toDateKey(value));
});

onMounted(async () => {
    if (route.query.mode === 'management') viewMode.value = 'management';
    await loadAll();
    if (viewMode.value === 'management') await loadManagementLists();
    await nextTick();
    if (selectedDateKey.value) revealDay(selectedDateKey.value);
});
</script>

<style scoped>
main {
    display: flex;
    flex-direction: column;
    min-height: 100dvh;
}

.content-wrapper {
    display: flex;
    flex: 1 0 auto;
    flex-direction: column;
    gap: 1.25rem;
    padding: var(--app-page-padding-y) var(--app-page-padding-x) 1.5rem;
    color: var(--p-text-color);
}

.events-hero {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 1.25rem;
    flex-wrap: wrap;
    padding: 1.5rem;
    border: 1px solid color-mix(in srgb, var(--p-primary-color) 15%, var(--p-grey-4));
    border-radius: 24px;
    background:
        radial-gradient(circle at top right, rgba(var(--p-primary-500-rgb), 0.18), transparent 34%),
        linear-gradient(135deg, var(--p-bg-color-1), var(--p-grey-7));
    box-shadow: 0 18px 40px rgba(15, 23, 42, 0.08);
}

.events-hero h3 {
    font-size: clamp(1.8rem, 1.4rem + 1.5vw, 2.5rem);
    font-weight: 850;
    letter-spacing: -0.035em;
}

.events-subtitle {
    max-width: 46rem;
    margin: 0.55rem 0 0;
    color: var(--p-text-muted-color, var(--p-grey-1));
}

.events-hero-actions {
    display: flex;
    align-items: center;
    gap: 0.6rem;
}

.events-hero-toggle {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 2.3rem;
    height: 2.3rem;
    padding: 0;
    border: 1px solid color-mix(in srgb, var(--p-primary-color) 24%, transparent);
    border-radius: 0.85rem;
    background: color-mix(in srgb, var(--p-primary-color) 10%, transparent);
    color: var(--p-primary-color);
    cursor: pointer;
    transition: transform 0.2s ease, background 0.2s ease;
}

.events-hero-toggle:hover {
    transform: translateY(-1px);
    background: color-mix(in srgb, var(--p-primary-color) 18%, transparent);
}

.events-hero-manage--active {
    border-color: var(--p-primary-color);
    background: var(--p-primary-color);
    color: var(--p-primary-contrast-color, #fff);
}

.events-section {
    display: flex;
    flex-direction: column;
}

.events-search {
    align-self: center;
    width: 22rem;
    max-width: 100%;
    margin-bottom: 0.9rem;
}

.events-search :deep(.p-inputtext) {
    width: 100%;
    border-radius: 999px;
    padding-left: 2.5rem;
}

.events-tags-shell,
.events-strip-shell {
    display: flex;
    align-items: center;
    gap: 0.25rem;
}

.events-tags,
.events-days {
    display: flex;
    flex: 1 1 auto;
    gap: 0.35rem;
    min-width: 0;
    overflow-x: auto;
    scrollbar-width: none;
}

.events-tags::-webkit-scrollbar,
.events-days::-webkit-scrollbar {
    display: none;
}

.events-tag-search {
    flex: 0 0 14rem;
}

.events-tag-search :deep(.p-inputtext) {
    width: 100%;
    border-radius: 999px;
    padding-left: 2.4rem;
}

.events-tag {
    flex: 0 0 auto;
    height: 2.65rem;
    padding: 0 1.15rem;
    border: 1px solid var(--p-grey-4);
    border-radius: 999px;
    background: var(--p-bg-color-1);
    color: var(--p-text-color);
    font-size: var(--app-font-control);
    font-weight: 600;
    white-space: nowrap;
    cursor: pointer;
}

.events-tag--active {
    border-color: var(--p-primary-color);
    background: var(--p-primary-color);
    color: var(--p-primary-contrast-color, #fff);
}

.events-month {
    display: flex;
    flex: 0 0 auto;
    flex-direction: column;
    gap: 0.5rem;
}

.events-month-name {
    padding-left: 0.35rem;
    color: var(--p-text-muted-color, var(--p-grey-1));
    font-size: var(--app-font-sm);
    font-weight: 700;
    text-transform: capitalize;
}

.events-month-days {
    display: flex;
    gap: 0.35rem;
}

.events-day {
    position: relative;
    display: flex;
    width: 3rem;
    height: 3.5rem;
    flex: 0 0 auto;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 0.1rem;
    border: 1px solid var(--p-grey-4);
    border-radius: 14px;
    background: var(--p-bg-color-1);
    color: var(--p-text-color);
    cursor: pointer;
}

.events-day--selected {
    border-color: var(--p-primary-color);
    background: var(--p-primary-color);
    color: var(--p-primary-contrast-color, #fff);
}

.events-day--selected .events-day-weekday {
    color: color-mix(in srgb, var(--p-primary-contrast-color, #fff) 78%, transparent);
}

.events-day--today .events-day-number {
    color: var(--p-primary-color);
    font-weight: 800;
}

.events-day--selected .events-day-number {
    color: inherit;
}

.events-day--weekend .events-day-weekday {
    color: var(--p-red-500);
}

.events-day--tail {
    width: 4.25rem;
}

.events-day-number {
    font-size: 1rem;
    font-weight: 700;
}

.events-day-weekday {
    color: var(--p-text-muted-color, var(--p-grey-1));
    font-size: 0.74rem;
}

.events-day-dot,
.events-calendar-dot {
    display: block;
    width: 0.28rem;
    height: 0.28rem;
    border-radius: 999px;
    background: var(--p-primary-color);
}

.events-day-dot {
    position: absolute;
    bottom: 0.2rem;
}

.events-calendar-cell {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 0.15rem;
}

.events-calendar-number {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 1.85rem;
    height: 1.85rem;
    border-radius: 999px;
}

.events-calendar-dot--empty {
    background: transparent;
}

.events-loading {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
    gap: 1rem;
}

.events-error {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 0.75rem;
    padding: 2rem;
    border-radius: 16px;
    background: var(--p-grey-7);
    color: var(--p-text-muted-color, var(--p-grey-1));
}

.events-error .pi {
    color: var(--p-red-500);
}

.events-results-bar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 1rem;
    flex-wrap: wrap;
    margin-bottom: 1rem;
}

.events-results-count {
    font-size: 1.05rem;
    font-weight: 750;
}

.events-registered-list {
    gap: 1.1rem;
}

.events-registered-bar {
    display: flex;
    align-items: center;
    gap: 1rem;
    flex-wrap: wrap;
}

.events-registered-heading {
    display: flex;
    align-items: baseline;
    gap: 0.6rem;
}

.events-registered-title {
    margin: 0;
    font-size: 1.2rem;
    font-weight: 750;
}

.events-registered-count {
    color: var(--p-text-muted-color, var(--p-grey-1));
    font-size: var(--app-font-sm);
}

@media (max-width: 900px) {
    .events-scroll-button {
        display: none;
    }

    .events-tag-search {
        flex: 0 1 9rem;
        min-width: 7.5rem;
    }
}

@media (max-width: 768px) {
    .content-wrapper {
        padding-bottom: var(--app-mobile-bottom-offset);
    }

    .events-hero {
        flex-direction: column;
        padding: 1.2rem;
        border-radius: 20px;
    }

    .events-search {
        width: 100%;
    }
}
</style>

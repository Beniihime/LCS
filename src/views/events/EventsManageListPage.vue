<template>
    <main>
        <div class="content-wrapper manage-list-page">
            <header class="manage-list-header">
                <Button
                    label="Назад"
                    icon="pi pi-arrow-left"
                    severity="secondary"
                    text
                    @click="goBack"
                />

                <div class="manage-list-heading">
                    <h3 class="m-0">{{ title }}</h3>
                    <span v-if="events.length" class="manage-list-count">{{ countLabelText }}</span>
                </div>
            </header>

            <IconField class="manage-list-search">
                <InputIcon class="pi pi-search" />
                <InputText v-model="query" placeholder="Поиск по названию" aria-label="Поиск по названию" />
            </IconField>

            <div v-if="loading" class="manage-list-loading">
                <ProgressSpinner style="width: 42px; height: 42px" strokeWidth="4" />
            </div>

            <div v-else-if="error" class="manage-list-empty">
                <i class="pi pi-exclamation-circle" aria-hidden="true"></i>
                <span>{{ error }}</span>
                <Button
                    label="Повторить"
                    icon="pi pi-refresh"
                    outlined
                    size="small"
                    @click="load({ reset: true })"
                />
            </div>

            <div v-else-if="!events.length" class="manage-list-empty">
                <i class="pi pi-search" aria-hidden="true"></i>
                <span>{{ emptyText }}</span>
            </div>

            <template v-else>
                <div class="manage-list-grid">
                    <EventCard
                        v-for="event in events"
                        :key="event.id"
                        :event="event"
                        :editable="config.editable"
                        @open="openEvent"
                        @preview="openEvent"
                        @edit="openEditor"
                    />
                </div>

                <div class="manage-list-footer">
                    <Button
                        v-if="hasMore"
                        label="Показать ещё"
                        icon="pi pi-plus"
                        severity="secondary"
                        outlined
                        :loading="loadingMore"
                        @click="load()"
                    />
                    <p v-else class="manage-list-end">
                        <i class="pi pi-check-circle" aria-hidden="true"></i>
                        Больше мероприятий нет
                    </p>
                </div>
            </template>
        </div>

        <EventDetailDialog
            v-model:visible="isDetailVisible"
            :event="selectedEvent"
        />

        <EventCheckInParticipantsDialog
            v-model:visible="isCheckInVisible"
            :event="selectedCheckInEvent"
        />
    </main>
</template>

<script setup>
import { computed, onMounted, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';

import Button from 'primevue/button';
import IconField from 'primevue/iconfield';
import InputIcon from 'primevue/inputicon';
import InputText from 'primevue/inputtext';
import ProgressSpinner from 'primevue/progressspinner';

import { getAdminEvents, getEventPublic, getManualCheckInEvents } from '@/api/events.js';
import EventCard from '@/components/Events/EventCard.vue';
import EventCheckInParticipantsDialog from '@/components/Events/EventCheckInParticipantsDialog.vue';
import EventDetailDialog from '@/components/Events/EventDetailDialog.vue';
import { normalizeEvent, normalizeEvents } from '@/utils/eventModel.js';
import { countLabel } from '@/utils/events.js';

const PAGE_SIZE = 10;

const SCOPES = {
    all: {
        title: 'Все мероприятия',
        emptyText: 'Мероприятий пока нет.',
        editable: true,
        statement: null,
        loader: getAdminEvents,
    },
    'manual-checkin': {
        title: 'Управление посещением',
        emptyText: 'Мероприятий для ручной отметки посещения пока нет.',
        editable: false,
        statement: null,
        loader: getManualCheckInEvents,
    },
    suggested: {
        title: 'Предложенные мероприятия',
        emptyText: 'Предложенных мероприятий нет.',
        editable: true,
        statement: 'Suggested',
        loader: getAdminEvents,
    },
    accepted: {
        title: 'Принятые мероприятия',
        emptyText: 'Принятых мероприятий нет.',
        editable: true,
        statement: 'Accepted',
        loader: getAdminEvents,
    },
    rejected: {
        title: 'Отклонённые мероприятия',
        emptyText: 'Отклонённых мероприятий нет.',
        editable: true,
        statement: 'Rejected',
        loader: getAdminEvents,
    },
};

const route = useRoute();
const router = useRouter();

const events = ref([]);
const total = ref(0);
const page = ref(1);
const query = ref('');
const loading = ref(false);
const loadingMore = ref(false);
const error = ref('');
const selectedEvent = ref(null);
const isDetailVisible = ref(false);
const selectedCheckInEvent = ref(null);
const isCheckInVisible = ref(false);

const config = computed(() => SCOPES[route.params.scope] ?? SCOPES['manual-checkin']);
const title = computed(() => config.value.title);
const emptyText = computed(() => config.value.emptyText);
const countLabelText = computed(() => countLabel(total.value, ['мероприятие', 'мероприятия', 'мероприятий']));
const hasMore = computed(() => events.value.length < total.value);

const goBack = () => router.push('/services/events?mode=management');

const openEditor = (event) => {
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

const openEvent = async (event) => {
    if (!event) return;

    if (route.params.scope === 'manual-checkin') {
        selectedCheckInEvent.value = event;
        isCheckInVisible.value = true;
        return;
    }

    selectedEvent.value = event;
    isDetailVisible.value = true;

    try {
        const response = await getEventPublic(event.id);
        if (response?.data) selectedEvent.value = normalizeEvent(response.data);
    } catch {
        // Оставляем данные из списка.
    }
};

const buildFilters = () => {
    const filters = {};
    const title = query.value.trim();

    if (title) filters.Title = title;
    if (config.value.statement) filters.Statement = [config.value.statement];

    return filters;
};

let requestId = 0;

const load = async ({ reset = false } = {}) => {
    const currentRequestId = ++requestId;

    if (reset) {
        page.value = 1;
        events.value = [];
        total.value = 0;
        error.value = '';
        loading.value = true;
    } else {
        loadingMore.value = true;
    }

    try {
        const response = await config.value.loader(buildFilters(), page.value, PAGE_SIZE);
        if (currentRequestId !== requestId) return;

        const normalized = normalizeEvents(response.entities ?? []);
        events.value = reset ? normalized : [...events.value, ...normalized];
        total.value = response.countEntities ?? events.value.length;
        page.value += 1;
    } catch (requestError) {
        if (currentRequestId !== requestId) return;

        if (reset) events.value = [];
        error.value = requestError?.response?.data?.detail
            || requestError?.response?.data?.title
            || 'Не удалось загрузить мероприятия';
    } finally {
        if (currentRequestId === requestId) {
            loading.value = false;
            loadingMore.value = false;
        }
    }
};

let searchTimer = null;

watch(query, () => {
    window.clearTimeout(searchTimer);
    searchTimer = window.setTimeout(() => load({ reset: true }), 300);
});

watch(
    () => route.params.scope,
    () => {
        window.clearTimeout(searchTimer);
        query.value = '';
        load({ reset: true });
    },
);

onMounted(() => load({ reset: true }));
</script>

<style scoped>
.manage-list-page {
    display: flex;
    flex-direction: column;
    gap: 1.1rem;
    padding: 10px 0 2.5rem;
}

.manage-list-header {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 0.9rem;
}

.manage-list-heading {
    display: flex;
    align-items: baseline;
    flex-wrap: wrap;
    gap: 0.6rem;
    min-width: 0;
}

.manage-list-heading h3 {
    font-size: clamp(1.2rem, 1rem + 0.8vw, 1.6rem);
    font-weight: 750;
    letter-spacing: -0.02em;
}

.manage-list-count {
    color: var(--p-text-muted-color, var(--p-grey-1));
    font-size: var(--app-font-sm);
    font-weight: 600;
}

.manage-list-search {
    width: min(100%, 420px);
}

.manage-list-grid {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: 1.25rem;
}

@media (min-width: 560px) {
    .manage-list-grid {
        grid-template-columns: repeat(2, minmax(0, 1fr));
    }
}

@media (min-width: 900px) {
    .manage-list-grid {
        grid-template-columns: repeat(3, minmax(0, 1fr));
    }
}

@media (min-width: 1200px) {
    .manage-list-grid {
        grid-template-columns: repeat(4, minmax(0, 1fr));
    }
}

.manage-list-loading {
    display: flex;
    justify-content: center;
    padding: 2rem 0;
}

.manage-list-empty {
    display: flex;
    align-items: center;
    justify-content: center;
    flex-wrap: wrap;
    gap: 0.75rem;
    padding: 2.5rem 1rem;
    border-radius: 18px;
    border: 1px dashed color-mix(in srgb, var(--p-primary-color) 22%, var(--p-grey-4));
    background: var(--p-grey-7);
    color: var(--p-text-muted-color, var(--p-grey-1));
    text-align: center;
}

.manage-list-footer {
    display: flex;
    justify-content: center;
    padding-top: 0.5rem;
}

.manage-list-end {
    display: inline-flex;
    align-items: center;
    gap: 0.45rem;
    margin: 0;
    color: var(--p-text-muted-color, var(--p-grey-1));
    font-size: var(--app-font-sm);
}
</style>

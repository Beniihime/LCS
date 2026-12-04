<template>
    <Dialog
        :visible="visible"
        modal
        :draggable="false"
        :header="dialogHeader"
        :style="{ width: 'min(94vw, 620px)' }"
        class="event-checkin-dialog"
        @update:visible="emit('update:visible', $event)"
    >
        <div class="event-checkin">
            <IconField class="event-checkin-search">
                <InputIcon class="pi pi-search" />
                <InputText
                    v-model.trim="query"
                    placeholder="Поиск участника по ФИО"
                    aria-label="Поиск участника по ФИО"
                    class="w-100"
                />
            </IconField>

            <p v-if="query.length < MIN_QUERY_LENGTH" class="event-checkin-hint">
                Введите минимум {{ MIN_QUERY_LENGTH }} символа ФИО.
            </p>

            <div v-else-if="loading" class="event-checkin-status">
                <ProgressSpinner style="width: 34px; height: 34px" strokeWidth="4" />
                <span>Поиск участников…</span>
            </div>

            <div v-else-if="error" class="event-checkin-status event-checkin-status--error">
                <i class="pi pi-exclamation-circle" aria-hidden="true"></i>
                <span>{{ error }}</span>
                <Button label="Повторить" icon="pi pi-refresh" outlined size="small" @click="load({ reset: true })" />
            </div>

            <div v-else-if="!items.length" class="event-checkin-status">
                <i class="pi pi-user" aria-hidden="true"></i>
                <span>Участники не найдены.</span>
            </div>

            <div v-else class="event-checkin-list">
                <div v-for="item in items" :key="item.userId" class="event-checkin-row">
                    <span
                        class="event-checkin-avatar"
                        :style="{ background: personAvatarColor(item.fullName) }"
                    >
                        {{ getInitials(item.fullName) }}
                    </span>

                    <div class="event-checkin-person">
                        <span class="event-checkin-name">{{ item.fullName || 'Без имени' }}</span>
                        <Tag
                            v-if="item.status"
                            :value="item.status.label"
                            :severity="item.status.severity"
                        />
                    </div>

                    <Button
                        v-if="item.visitedAt"
                        icon="pi pi-times"
                        severity="danger"
                        rounded
                        text
                        aria-label="Снять отметку посещения"
                        :loading="savingIds.includes(item.userId)"
                        @click="toggle(item)"
                    />
                    <Button
                        v-else
                        icon="pi pi-check"
                        severity="success"
                        rounded
                        text
                        aria-label="Отметить посещение"
                        :loading="savingIds.includes(item.userId)"
                        @click="toggle(item)"
                    />
                </div>
            </div>
        </div>

        <template #footer>
            <Button
                v-if="hasMore"
                label="Показать ещё"
                icon="pi pi-plus"
                severity="secondary"
                outlined
                :loading="loadingMore"
                @click="load()"
            />
            <Button label="Закрыть" severity="secondary" @click="close" />
        </template>
    </Dialog>
</template>

<script setup>
import { computed, onBeforeUnmount, ref, watch } from 'vue';

import Button from 'primevue/button';
import Dialog from 'primevue/dialog';
import IconField from 'primevue/iconfield';
import InputIcon from 'primevue/inputicon';
import InputText from 'primevue/inputtext';
import ProgressSpinner from 'primevue/progressspinner';
import Tag from 'primevue/tag';
import { useToast } from 'primevue/usetoast';

import {
    manualCheckIn,
    manualUncheckIn,
    searchEventCheckInParticipants,
} from '@/api/events.js';
import { getInitials, personAvatarColor } from '@/utils/events.js';

const MIN_QUERY_LENGTH = 3;
const PAGE_SIZE = 20;

const props = defineProps({
    visible: {
        type: Boolean,
        default: false,
    },
    event: {
        type: Object,
        default: null,
    },
});

const emit = defineEmits(['update:visible', 'changed']);

const toast = useToast();

const query = ref('');
const items = ref([]);
const page = ref(1);
const total = ref(0);
const loading = ref(false);
const loadingMore = ref(false);
const error = ref('');
const savingIds = ref([]);

const dialogHeader = computed(() => (
    props.event?.title
        ? `Отметка посещения — ${props.event.title}`
        : 'Отметка посещения'
));

const hasMore = computed(() => items.value.length < total.value);

const getStatus = (item) => {
    if (item.canceledAt) return { label: 'Отменено', severity: 'secondary' };
    if (item.visitedAt) return { label: 'Посещено', severity: 'success' };
    if (item.missedAt) return { label: 'Пропущено', severity: 'danger' };
    if (item.registeredAt) return { label: 'Зарегистрирован', severity: 'info' };

    return null;
};

const normalize = (participant = {}) => {
    const user = participant.user ?? {};
    const fullName = [user.lastName, user.firstName, user.middleName]
        .filter(Boolean)
        .join(' ')
        .trim();

    const item = {
        userId: user.id,
        fullName,
        registeredAt: participant.registeredAt ?? null,
        visitedAt: participant.visitedAt ?? null,
        missedAt: participant.missedAt ?? null,
        canceledAt: participant.canceledAt ?? null,
    };

    item.status = getStatus(item);

    return item;
};

const getErrorMessage = (requestError) => (
    requestError?.response?.data?.detail
    || requestError?.response?.data?.title
    || 'Не удалось получить список участников'
);

const load = async ({ reset = false } = {}) => {
    const partOfName = query.value.trim();

    if (!props.event?.id || partOfName.length < MIN_QUERY_LENGTH) {
        items.value = [];
        total.value = 0;
        error.value = '';
        return;
    }

    if (reset) {
        page.value = 1;
        items.value = [];
        total.value = 0;
        error.value = '';
        loading.value = true;
    } else {
        loadingMore.value = true;
    }

    try {
        const response = await searchEventCheckInParticipants(
            props.event.id,
            partOfName,
            page.value,
            PAGE_SIZE,
        );

        const data = response?.data ?? {};
        const normalized = (data.entities ?? []).map(normalize);

        items.value = reset ? normalized : [...items.value, ...normalized];
        total.value = data.countEntities ?? items.value.length;
        page.value += 1;
    } catch (requestError) {
        if (reset) items.value = [];
        error.value = getErrorMessage(requestError);
    } finally {
        loading.value = false;
        loadingMore.value = false;
    }
};

const toggle = async (item) => {
    if (!props.event?.id || !item.userId || savingIds.value.includes(item.userId)) return;

    const wasVisited = Boolean(item.visitedAt);
    savingIds.value = [...savingIds.value, item.userId];

    try {
        if (wasVisited) {
            await manualUncheckIn(props.event.id, item.userId);
        } else {
            await manualCheckIn(props.event.id, item.userId);
        }

        item.visitedAt = wasVisited ? null : new Date().toISOString();
        item.status = getStatus(item);
        emit('changed', { eventId: props.event.id, userId: item.userId, visited: !wasVisited });

        toast.add({
            severity: 'success',
            summary: wasVisited ? 'Отметка снята' : 'Посещение отмечено',
            life: 2000,
        });
    } catch (requestError) {
        toast.add({
            severity: 'error',
            summary: 'Ошибка',
            detail: getErrorMessage(requestError),
            life: 3500,
        });
    } finally {
        savingIds.value = savingIds.value.filter((id) => id !== item.userId);
    }
};

const close = () => emit('update:visible', false);

let searchTimer = null;

watch(query, () => {
    window.clearTimeout(searchTimer);
    searchTimer = window.setTimeout(() => load({ reset: true }), 300);
});

watch(
    () => props.visible,
    (visible) => {
        if (!visible) return;

        query.value = '';
        items.value = [];
        total.value = 0;
        error.value = '';
        page.value = 1;
    },
);

onBeforeUnmount(() => window.clearTimeout(searchTimer));
</script>

<style scoped>
.event-checkin {
    display: flex;
    flex-direction: column;
    gap: 0.85rem;
}

.event-checkin-search {
    width: 100%;
}

.event-checkin-hint {
    margin: 0;
    color: var(--p-text-muted-color, var(--p-grey-1));
    font-size: var(--app-font-sm);
}

.event-checkin-status {
    display: flex;
    align-items: center;
    justify-content: center;
    flex-wrap: wrap;
    gap: 0.65rem;
    padding: 1.5rem 1rem;
    border-radius: 12px;
    background: var(--p-grey-7);
    color: var(--p-text-muted-color, var(--p-grey-1));
    text-align: center;
}

.event-checkin-status--error {
    color: var(--p-red-500, #ef4444);
}

.event-checkin-list {
    display: flex;
    flex-direction: column;
    gap: 0.4rem;
    max-height: min(55vh, 480px);
    overflow-y: auto;
}

.event-checkin-row {
    display: flex;
    align-items: center;
    gap: 0.75rem;
    padding: 0.5rem 0.6rem;
    border: 1px solid var(--p-grey-4);
    border-radius: 12px;
    background: var(--p-bg-color-1);
}

.event-checkin-avatar {
    display: grid;
    flex: 0 0 auto;
    width: 2.4rem;
    height: 2.4rem;
    place-items: center;
    border-radius: 999px;
    color: #fff;
    font-size: 0.85rem;
    font-weight: 700;
}

.event-checkin-person {
    display: flex;
    flex: 1 1 auto;
    flex-direction: column;
    gap: 0.2rem;
    min-width: 0;
}

.event-checkin-name {
    overflow: hidden;
    color: var(--p-text-color);
    font-weight: 600;
    text-overflow: ellipsis;
    white-space: nowrap;
}
</style>

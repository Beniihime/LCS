<template>
    <section class="event-grid-section">
        <header v-if="showHeader" class="event-grid-header">
            <div class="event-grid-heading">
                <h2 class="event-grid-title">{{ title }}</h2>
                <span v-if="events.length" class="event-grid-count">{{ eventsCountLabel }}</span>
            </div>

            <slot name="actions" />
        </header>

        <div v-if="!events.length" class="event-grid-empty">
            <i class="pi pi-search" aria-hidden="true"></i>
            <span>{{ emptyText }}</span>
            <Button
                label="Сбросить фильтры"
                icon="pi pi-filter-slash"
                severity="secondary"
                outlined
                size="small"
                @click="$emit('reset')"
            />
        </div>

        <template v-else>
            <div class="event-grid">
                <EventCard
                    v-for="event in visibleEvents"
                    :key="event.id"
                    :event="event"
                    :editable="editable"
                    @open="emit('open', $event)"
                    @preview="emit('preview', $event)"
                    @edit="emit('edit', $event)"
                />
            </div>

            <div v-if="isLoading" class="event-grid-skeletons" aria-hidden="true">
                <Skeleton v-for="index in 4" :key="index" height="320px" borderRadius="16px" />
            </div>

            <div ref="sentinelRef" class="event-grid-sentinel"></div>

            <div class="event-grid-footer">
                <Button
                    v-if="hasMore"
                    label="Показать ещё"
                    icon="pi pi-plus"
                    severity="secondary"
                    outlined
                    :loading="isLoading"
                    @click="loadMore"
                />

                <p v-else class="event-grid-end">
                    <i class="pi pi-check-circle" aria-hidden="true"></i>
                    Это все мероприятия
                </p>
            </div>
        </template>
    </section>
</template>

<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue';

import Button from 'primevue/button';
import Skeleton from 'primevue/skeleton';

import EventCard from '@/components/Events/EventCard.vue';
import { countLabel } from '@/utils/events.js';

const PAGE_SIZE = 8;
const LOAD_DELAY = 320;

const props = defineProps({
    title: {
        type: String,
        default: 'Все мероприятия',
    },
    events: {
        type: Array,
        default: () => [],
    },
    showHeader: {
        type: Boolean,
        default: true,
    },
    emptyText: {
        type: String,
        default: 'Мероприятия не найдены. Попробуйте изменить фильтры.',
    },
    editable: {
        type: Boolean,
        default: false,
    },
});

const emit = defineEmits(['reset', 'open', 'preview', 'edit']);

const page = ref(1);
const isLoading = ref(false);
const sentinelRef = ref(null);

let observer = null;
let loadTimer = null;

const visibleEvents = computed(() => props.events.slice(0, page.value * PAGE_SIZE));
const hasMore = computed(() => visibleEvents.value.length < props.events.length);
const eventsCountLabel = computed(() => countLabel(props.events.length, ['мероприятие', 'мероприятия', 'мероприятий']));

const loadMore = () => {
    if (isLoading.value || !hasMore.value) return;

    isLoading.value = true;
    loadTimer = window.setTimeout(() => {
        page.value += 1;
        isLoading.value = false;
    }, LOAD_DELAY);
};

const setupObserver = () => {
    if (!sentinelRef.value || typeof IntersectionObserver === 'undefined') return;

    observer?.disconnect();
    observer = new IntersectionObserver(
        (entries) => {
            if (entries.some((entry) => entry.isIntersecting)) loadMore();
        },
        { rootMargin: '320px 0px' },
    );

    observer.observe(sentinelRef.value);
};

watch(
    () => props.events,
    () => {
        window.clearTimeout(loadTimer);
        isLoading.value = false;
        page.value = 1;

        nextTick(setupObserver);
    },
);

onMounted(setupObserver);

onBeforeUnmount(() => {
    window.clearTimeout(loadTimer);
    observer?.disconnect();
});
</script>

<style scoped>
.event-grid-section {
    display: flex;
    flex-direction: column;
    gap: 1.1rem;
}

.event-grid-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 1rem;
    flex-wrap: wrap;
}

.event-grid-heading {
    display: flex;
    align-items: baseline;
    gap: 0.6rem;
    min-width: 0;
}

.event-grid-title {
    margin: 0;
    color: var(--p-text-color);
    font-size: clamp(1.05rem, 0.95rem + 0.5vw, 1.35rem);
    font-weight: 750;
    letter-spacing: -0.02em;
}

.event-grid-count {
    color: var(--p-text-muted-color, var(--p-grey-1));
    font-size: var(--app-font-sm);
    font-weight: 600;
    white-space: nowrap;
}

.event-grid {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: 1.25rem;
}

@media (min-width: 560px) {
    .event-grid {
        grid-template-columns: repeat(2, minmax(0, 1fr));
    }
}

@media (min-width: 900px) {
    .event-grid {
        grid-template-columns: repeat(3, minmax(0, 1fr));
    }
}

@media (min-width: 1200px) {
    .event-grid {
        grid-template-columns: repeat(4, minmax(0, 1fr));
    }
}

.event-grid-skeletons {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: 1.25rem;
    margin-top: 1.25rem;
}

@media (min-width: 560px) {
    .event-grid-skeletons {
        grid-template-columns: repeat(2, minmax(0, 1fr));
    }
}

@media (min-width: 900px) {
    .event-grid-skeletons {
        grid-template-columns: repeat(3, minmax(0, 1fr));
    }
}

@media (min-width: 1200px) {
    .event-grid-skeletons {
        grid-template-columns: repeat(4, minmax(0, 1fr));
    }
}

.event-grid-sentinel {
    height: 1px;
}

.event-grid-footer {
    display: flex;
    justify-content: center;
    padding-top: 0.35rem;
}

.event-grid-end {
    display: inline-flex;
    align-items: center;
    gap: 0.45rem;
    margin: 0;
    color: var(--p-text-muted-color, var(--p-grey-1));
    font-size: var(--app-font-sm);
}

.event-grid-empty {
    display: flex;
    align-items: center;
    justify-content: center;
    flex-wrap: wrap;
    gap: 0.75rem;
    margin: 0;
    padding: 2.5rem 1rem;
    border-radius: 18px;
    border: 1px dashed color-mix(in srgb, var(--p-primary-color) 22%, var(--p-grey-4));
    background: var(--p-grey-7);
    color: var(--p-text-muted-color, var(--p-grey-1));
    text-align: center;
}
</style>

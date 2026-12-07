<template>
    <section v-if="events.length" class="event-feed">
        <header class="event-feed-header">
            <div class="event-feed-heading">
                <h2 class="event-feed-title">{{ title }}</h2>
                <span v-if="subtitle" class="event-feed-subtitle">{{ subtitle }}</span>
            </div>

            <div class="event-feed-actions">
                <span v-if="showCount" class="event-feed-count">{{ eventsCountLabel }}</span>

                <Button
                    icon="pi pi-angle-left"
                    text
                    rounded
                    severity="secondary"
                    class="event-feed-button"
                    aria-label="Прокрутить ленту назад"
                    @click="scroll(-1)"
                />
                <Button
                    icon="pi pi-angle-right"
                    text
                    rounded
                    severity="secondary"
                    class="event-feed-button"
                    aria-label="Прокрутить ленту вперёд"
                    @click="scroll(1)"
                />
            </div>
        </header>

        <div ref="trackRef" class="event-feed-track">
            <EventCard
                v-for="event in events"
                :key="event.id"
                :event="event"
                :editable="editable"
                class="event-feed-item"
                @open="emit('open', $event)"
                @preview="emit('preview', $event)"
                @edit="emit('edit', $event)"
            />

            <button
                v-if="showAllLabel"
                type="button"
                class="event-feed-more"
                @click="emit('show-all')"
            >
                <i class="pi pi-arrow-right" aria-hidden="true"></i>
                <span class="event-feed-more-label">{{ showAllLabel }}</span>
            </button>
        </div>
    </section>
</template>

<script setup>
import { computed, ref } from 'vue';

import Button from 'primevue/button';

import EventCard from '@/components/Events/EventCard.vue';
import { countLabel } from '@/utils/events.js';

const emit = defineEmits(['open', 'preview', 'edit', 'show-all']);

const props = defineProps({
    title: {
        type: String,
        required: true,
    },
    events: {
        type: Array,
        default: () => [],
    },
    subtitle: {
        type: String,
        default: '',
    },
    showCount: {
        type: Boolean,
        default: true,
    },
    showAllLabel: {
        type: String,
        default: '',
    },
    editable: {
        type: Boolean,
        default: false,
    },
});

const trackRef = ref(null);

const eventsCountLabel = computed(() => countLabel(props.events.length, ['мероприятие', 'мероприятия', 'мероприятий']));

const scroll = (direction) => {
    const track = trackRef.value;
    if (!track) return;

    track.scrollBy({
        left: direction * Math.max(280, track.clientWidth * 0.8),
        behavior: 'smooth',
    });
};
</script>

<style scoped>
.event-feed {
    display: flex;
    flex-direction: column;
    gap: 0.9rem;
}

.event-feed-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 1rem;
}

.event-feed-heading {
    display: flex;
    align-items: baseline;
    gap: 0.6rem;
    min-width: 0;
}

.event-feed-title {
    margin: 0;
    color: var(--p-text-color);
    font-size: clamp(1.05rem, 0.95rem + 0.5vw, 1.35rem);
    font-weight: 750;
    letter-spacing: -0.02em;
}

.event-feed-subtitle {
    color: var(--p-text-muted-color, var(--p-grey-1));
    font-size: var(--app-font-sm);
    overflow: hidden;
    white-space: nowrap;
    text-overflow: ellipsis;
}

.event-feed-actions {
    display: flex;
    align-items: center;
    gap: 0.25rem;
    flex-shrink: 0;
}

.event-feed-count {
    color: var(--p-text-muted-color, var(--p-grey-1));
    font-size: var(--app-font-sm);
    font-weight: 600;
    white-space: nowrap;
}

.event-feed-button {
    flex-shrink: 0;
}

.event-feed-track {
    display: flex;
    gap: 1.25rem;
    padding: 0.25rem 0.25rem 0.75rem;
    margin: -0.25rem -0.25rem -0.75rem;
    overflow-x: auto;
    overflow-y: hidden;
    scroll-behavior: smooth;
    scrollbar-width: none;
    -ms-overflow-style: none;
    overscroll-behavior-inline: contain;
    -webkit-overflow-scrolling: touch;
}

.event-feed-track::-webkit-scrollbar {
    display: none;
}

.event-feed-item {
    flex: 0 0 300px;
    width: 300px;
}

.event-feed-more {
    flex: 0 0 300px;
    width: 300px;
    align-self: stretch;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 0.6rem;
    padding: 1.25rem;
    border: 1.5px dashed color-mix(in srgb, var(--p-primary-color) 40%, var(--p-grey-4));
    border-radius: 18px;
    background: color-mix(in srgb, var(--p-primary-color) 6%, var(--p-bg-color-1));
    color: var(--p-primary-color);
    font-size: 0.95rem;
    font-weight: 700;
    text-align: center;
    cursor: pointer;
    transition: border-color 0.18s ease, background 0.18s ease, transform 0.18s ease;
}

.event-feed-more i {
    font-size: 1.5rem;
}

.event-feed-more-label {
    max-width: 100%;
}

.event-feed-more:hover {
    border-color: var(--p-primary-color);
    background: color-mix(in srgb, var(--p-primary-color) 12%, var(--p-bg-color-1));
}

.event-feed-more:active {
    transform: scale(0.98);
}

@media (max-width: 900px) {
    .event-feed-button {
        display: none;
    }

    .event-feed-subtitle {
        display: none;
    }
}

@media (max-width: 480px) {
    .event-feed-item {
        flex-basis: 244px;
        width: 244px;
    }

    .event-feed-more {
        flex-basis: 244px;
        width: 244px;
    }
}
</style>

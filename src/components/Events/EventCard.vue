<template>
    <article
        class="event-card"
        :class="{
            'event-card--selected': selected,
            'event-card--cover-light': overlayTone === 'light',
        }"
        role="button"
        tabindex="0"
        :aria-label="event.title"
        @click="activate"
        @keydown.enter="activate"
        @keydown.space.prevent="activate"
    >
        <div class="event-card-media">
            <img
                v-if="hasCover"
                class="event-card-image"
                :src="event.cover"
                :alt="event.title"
                loading="lazy"
                decoding="async"
                @error="coverFailed = true"
            />
            <span v-if="isNew" class="event-card-badge">Новое</span>
            <span
                v-if="participationInfo"
                class="event-card-badge event-card-badge--participation"
                :class="`event-card-badge--${participationInfo.variant}`"
            >
                {{ participationInfo.label }}
            </span>
            <button
                v-if="editable"
                type="button"
                class="event-card-preview"
                aria-label="Предпросмотр мероприятия"
                @click.stop="emit('preview', event)"
            >
                <i class="pi pi-eye" aria-hidden="true"></i>
            </button>

            <h4 class="event-card-title" :title="event.title">{{ event.title }}</h4>
        </div>

        <div class="event-card-body">
            <div class="event-card-chips">
                <span v-for="tag in visibleTags" :key="tag.id" class="event-card-chip">
                    {{ tag.title }}
                </span>
            </div>

            <div v-if="showStatus" class="event-card-status">
                <EventStatusBadge :statement="event.statement" />
            </div>

            <div class="event-card-footer">
                <span class="event-card-date" :title="dateLabelLong">{{ dateLabel }}</span>

                <div v-if="showLocation" class="event-card-locations">
                    <span
                        v-for="location in visibleLocations"
                        :key="location.key"
                        class="event-card-location"
                        :title="location.address || location.label"
                    >
                        <i class="pi pi-map-marker" aria-hidden="true"></i>
                        <span class="event-card-city">{{ location.label }}</span>
                    </span>
                </div>

                <span v-if="registrationLabel" class="event-card-registration">
                    {{ registrationLabel }}
                </span>

                <span v-if="selected" class="event-card-selected">
                    <i class="pi pi-check-circle" aria-hidden="true"></i>
                    Выбрано
                </span>
            </div>
        </div>
    </article>
</template>

<script setup>
import { computed, ref, watch } from 'vue';

import EventStatusBadge from '@/components/Events/EventStatusBadge.vue';
import {
    formatEventDateRange,
    formatRegistrationLeft,
    getTodayKey,
    isRecentlyCreated,
} from '@/utils/events.js';
import { getEventStatusMeta } from '@/utils/eventStatus.js';
import { getParticipationInfo } from '@/utils/eventModel.js';
import { getImageTone } from '@/utils/imageTone.js';

const props = defineProps({
    event: {
        type: Object,
        required: true,
    },
    maxChips: {
        type: Number,
        default: 2,
    },
    editable: {
        type: Boolean,
        default: false,
    },
    selected: {
        type: Boolean,
        default: false,
    },
    showLocation: {
        type: Boolean,
        default: true,
    },
});

const emit = defineEmits(['open', 'preview', 'edit']);
const activate = () => emit(props.editable ? 'edit' : 'open', props.event);
const todayKey = getTodayKey();
const coverFailed = ref(false);
const hasCover = computed(() => Boolean(props.event.cover) && !coverFailed.value);
const coverTone = ref('dark');
const overlayTone = computed(() => (hasCover.value ? coverTone.value : 'light'));
let coverToneRequest = 0;

const visibleLocations = computed(() => {
    const locations = Array.isArray(props.event.locations) && props.event.locations.length
        ? props.event.locations
        : (props.event.location ? [{ title: props.event.location }] : []);

    if (!locations.length) return [{ key: 'empty', label: 'Место уточняется', address: '' }];

    return locations.map((location, index) => ({
        key: location.id ?? `${index}-${location.title ?? location.address ?? ''}`,
        label: location.title || location.address || 'Место уточняется',
        address: location.address || '',
    }));
});

watch(
    () => [props.event?.id, props.event?.cover],
    () => {
        coverFailed.value = false;
    },
);

watch(
    () => props.event?.cover,
    async (cover) => {
        const requestId = ++coverToneRequest;
        coverTone.value = 'dark';

        if (!cover) {
            coverTone.value = 'light';
            return;
        }

        const tone = await getImageTone(cover);
        if (requestId === coverToneRequest && tone) coverTone.value = tone;
    },
    { immediate: true },
);

const visibleTags = computed(() => (props.event.tags ?? []).slice(0, props.maxChips));
const dateLabel = computed(() => [formatEventDateRange(props.event.date, props.event.endDate), props.event.time].filter(Boolean).join(', '));
const dateLabelLong = computed(() => [formatEventDateRange(props.event.date, props.event.endDate, 'long'), props.event.time].filter(Boolean).join(', '));
const isNew = computed(() => isRecentlyCreated(props.event.createdAt, todayKey));
const participationInfo = computed(() => getParticipationInfo(props.event.participationState));

const showStatus = computed(() => {
    if (!getEventStatusMeta(props.event.statement)) return false;
    if (props.editable) return true;

    return props.event.statement !== 'Open';
});

const registrationLabel = computed(() => {
    if (!props.event.registrationEndsAt) return '';
    return formatRegistrationLeft(props.event.registrationEndsAt, todayKey);
});
</script>

<style scoped>
.event-card {
    position: relative;
    display: flex;
    flex-direction: column;
    height: 100%;
    overflow: hidden;
    border-radius: 16px;
    border: 1px solid color-mix(in srgb, var(--p-primary-color) 10%, var(--p-grey-4));
    background: var(--p-bg-color-1);
    box-shadow: 0 4px 8px rgba(15, 23, 42, 0.06);
    cursor: pointer;
    transition: transform 0.3s ease, box-shadow 0.3s ease, border-color 0.3s ease;
}

.event-card:hover {
    transform: translateY(-4px);
    border-color: color-mix(in srgb, var(--p-primary-color) 38%, var(--p-grey-4));
    box-shadow: 0 14px 30px rgba(15, 23, 42, 0.12);
}

.event-card:focus-visible {
    outline: 2px solid var(--p-primary-color);
    outline-offset: 2px;
}

.event-card--selected {
    border-color: var(--p-primary-color);
    box-shadow: 0 0 0 2px color-mix(in srgb, var(--p-primary-color) 45%, transparent), 0 14px 30px rgba(15, 23, 42, 0.12);
}

.event-card-selected {
    display: inline-flex;
    align-items: center;
    gap: 0.3rem;
    color: var(--p-primary-color);
    font-size: 11px;
    font-weight: 700;
}

.event-card-media {
    position: relative;
    height: 180px;
    overflow: hidden;
    background: linear-gradient(135deg, var(--p-grey-6), var(--p-grey-4));
}

.event-card-media::after {
    position: absolute;
    inset: 0;
    background: linear-gradient(180deg, rgba(0, 0, 0, 0.04) 24%, rgba(0, 0, 0, 0.78) 100%);
    content: '';
    pointer-events: none;
}

.event-card--cover-light .event-card-media::after {
    background: linear-gradient(180deg, rgba(255, 255, 255, 0) 24%, rgba(255, 255, 255, 0.9) 100%);
}

.event-card-image {
    display: block;
    width: 100%;
    height: 100%;
    object-fit: cover;
    transition: transform 0.5s ease;
}

.event-card:hover .event-card-image {
    transform: scale(1.05);
}

.event-card-badge {
    position: absolute;
    top: 14px;
    left: 14px;
    z-index: 1;
    padding: 6px 10px;
    border-radius: 999px;
    background: var(--p-bg-color-1);
    color: var(--p-primary-color);
    font-size: 11px;
    font-weight: 700;
    letter-spacing: 0.04em;
    text-transform: uppercase;
}

.event-card-badge--participation {
    left: auto;
    right: 14px;
    max-width: calc(100% - 28px);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
}

.event-card-badge--registered {
    background: var(--p-primary-color);
    color: var(--p-primary-contrast-color, #fff);
}

.event-card-badge--visited {
    background: #0f766e;
    color: #fff;
}

.event-card-badge--missed {
    background: var(--p-red-500, #ef4444);
    color: #fff;
}

.event-card-badge--canceled {
    background: #64748b;
    color: #fff;
}

.event-card-preview {
    position: absolute;
    top: 14px;
    right: 14px;
    z-index: 2;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 36px;
    height: 36px;
    padding: 0;
    border: 0;
    border-radius: 999px;
    background: var(--p-bg-color-1);
    color: var(--p-primary-color);
    font: inherit;
    cursor: pointer;
    transition: transform 0.15s ease, background 0.15s ease;
}

.event-card-preview:hover {
    transform: scale(1.06);
    background: var(--p-primary-color);
    color: var(--p-primary-contrast-color, #fff);
}

.event-card-body {
    display: flex;
    flex: 1 1 auto;
    flex-direction: column;
    gap: 0.55rem;
    min-height: 150px;
    padding: 16px;
}

.event-card-chips {
    display: flex;
    flex-wrap: wrap;
    gap: 5px;
    min-height: 24px;
}

.event-card-status {
    display: flex;
    flex-wrap: wrap;
    gap: 5px;
}

.event-card-chip {
    display: inline-flex;
    align-items: center;
    max-width: 100%;
    height: 24px;
    padding: 3px 8px;
    overflow: hidden;
    border: 1px solid color-mix(in srgb, var(--p-primary-color) 22%, var(--p-grey-4));
    border-radius: 999px;
    color: var(--p-text-color);
    font-size: 11px;
    font-weight: 700;
    white-space: nowrap;
    text-overflow: ellipsis;
}

.event-card-chip:first-child {
    border-color: transparent;
    background: var(--p-primary-color);
    color: var(--p-primary-contrast-color, #fff);
}

.event-card-title {
    position: absolute;
    right: 16px;
    bottom: 14px;
    left: 16px;
    z-index: 2;
    display: -webkit-box;
    margin: 0;
    overflow: hidden;
    color: #fff;
    font-size: 1rem;
    font-weight: 700;
    line-height: 135%;
    text-shadow: 0 1px 3px rgba(0, 0, 0, 0.55);
    -webkit-box-orient: vertical;
    -webkit-line-clamp: 2;
}

.event-card--cover-light .event-card-title {
    color: #0f172a;
    text-shadow: 0 1px 2px rgba(255, 255, 255, 0.7);
}

.event-card-footer {
    display: flex;
    flex-direction: column;
    gap: 0.25rem;
    margin-top: auto;
    padding-top: 0.55rem;
}

.event-card-date {
    color: var(--p-text-muted-color, var(--p-grey-1));
    font-size: 13px;
}

.event-card-locations {
    display: flex;
    flex-direction: column;
    gap: 0.25rem;
}

.event-card-location {
    display: flex;
    align-items: flex-start;
    gap: 0.35rem;
    min-width: 0;
    color: var(--p-text-color);
    font-size: 12px;
}

.event-card-location .pi {
    flex-shrink: 0;
    margin-top: 0.1rem;
    color: var(--p-primary-color);
    font-size: 0.75rem;
}

.event-card-city {
    min-width: 0;
    line-height: 1.35;
    overflow-wrap: anywhere;
}

.event-card-registration {
    color: var(--p-red-500, #ef4444);
    font-size: 11px;
    font-weight: 700;
}

</style>

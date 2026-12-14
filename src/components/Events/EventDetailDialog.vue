<template>
    <Dialog
        :visible="visible"
        modal
        :draggable="false"
        :show-header="false"
        :style="{ width: 'min(94vw, 760px)' }"
        class="event-detail-dialog"
        @update:visible="emit('update:visible', $event)"
    >
        <div v-if="event" class="event-detail">
            <div class="event-detail-media">
                <img
                    v-if="hasCover"
                    class="event-detail-cover"
                    :src="event.cover"
                    :alt="event.title"
                    @error="coverFailed = true"
                />
                <div class="event-detail-scrim" aria-hidden="true"></div>
                <div class="event-detail-media-body">
                    <div v-if="event.tags.length" class="event-detail-tags">
                        <span v-for="tag in event.tags" :key="tag.id" class="event-detail-tag">
                            {{ tag.title }}
                        </span>
                    </div>
                    <h2>{{ event.title }}</h2>
                </div>
            </div>

            <button
                type="button"
                class="event-detail-close"
                aria-label="Закрыть"
                @click="emit('update:visible', false)"
            >
                <i class="pi pi-times" aria-hidden="true"></i>
            </button>

            <div ref="bodyRef" class="event-detail-body">
                <section class="event-detail-section">
                    <h3>Основная информация</h3>

                    <div class="event-detail-meta">
                        <span><i class="pi pi-calendar" aria-hidden="true"></i>{{ dateLabel }}</span>
                        <EventStatusBadge v-if="showStatus" :statement="event.statement" />
                        <Tag
                            v-if="participationInfo"
                            :value="participationInfo.label"
                            :severity="participationInfo.severity"
                            class="event-detail-participation"
                        />
                        <div v-if="visibleLocations.length" class="event-detail-meta-locations">
                            <span
                                v-for="location in visibleLocations"
                                :key="location.key"
                                class="event-detail-location-chip"
                                :title="location.address || location.label"
                            >
                                <i class="pi pi-map-marker" aria-hidden="true"></i>
                                {{ location.label }}
                            </span>
                        </div>
                        <span v-if="event.registrationEndsAt">
                            <i class="pi pi-clock" aria-hidden="true"></i>
                            {{ registrationLabel }}
                        </span>
                    </div>

                    <NewsMarkdownRenderer
                        v-if="event.description"
                        class="event-detail-description"
                        :markdown="event.description"
                    />

                    <div v-if="event.locations?.length" class="event-detail-subsection">
                        <h4>Места проведения</h4>
                        <ul class="event-detail-location-list">
                            <li
                                v-for="location in visibleLocations"
                                :key="location.key"
                                class="event-detail-location-chip"
                                :title="location.address || location.label"
                            >
                                <i class="pi pi-map-marker" aria-hidden="true"></i>
                                <span>
                                    {{ location.label }}
                                    <span v-if="location.address" class="event-detail-location-address">
                                        {{ location.address }}
                                    </span>
                                </span>
                            </li>
                        </ul>
                    </div>

                    <div v-if="visibleParticipantCategories.length" class="event-detail-subsection">
                        <h4>Категории участников</h4>
                        <div class="event-detail-chip-list">
                            <span
                                v-for="category in visibleParticipantCategories"
                                :key="category.key"
                                class="event-detail-chip"
                                :title="category.hint"
                            >
                                {{ category.title }}
                            </span>
                        </div>

                        <Button
                            v-if="canRegister"
                            class="event-detail-register"
                            label="Зарегистрироваться"
                            icon="pi pi-user-plus"
                            @click="openRegistration"
                        />
                        <Button
                            v-else-if="canUnregister"
                            class="event-detail-register"
                            label="Отменить регистрацию"
                            icon="pi pi-times-circle"
                            severity="danger"
                            outlined
                            :loading="unregistering"
                            @click="confirmUnregister"
                        />
                    </div>

                    <div v-if="event.links?.length" class="event-detail-subsection">
                        <h4>Ссылки</h4>
                        <div class="event-detail-links">
                            <a
                                v-for="link in event.links"
                                :key="link.id"
                                :href="link.address"
                                target="_blank"
                                rel="noopener noreferrer"
                            >
                                <i class="pi pi-link" aria-hidden="true"></i>
                                <span class="event-detail-link-label">{{ link.title || link.address }}</span>
                            </a>
                        </div>
                    </div>

                    <div v-if="documentMetas.length" class="event-detail-subsection">
                        <h4>Документы</h4>
                        <div class="event-detail-documents">
                            <button
                                v-for="meta in documentMetas"
                                :key="meta.id"
                                type="button"
                                class="event-detail-document"
                                :disabled="downloadingDocumentId === meta.id"
                                @click="downloadDocument(meta)"
                            >
                                <i
                                    class="pi"
                                    :class="downloadingDocumentId === meta.id ? 'pi-spin pi-spinner' : 'pi-paperclip'"
                                    aria-hidden="true"
                                ></i>
                                <span class="event-detail-document-label">{{ meta.title || 'Документ' }}</span>
                            </button>
                        </div>
                    </div>
                </section>

                <section v-if="visiblePriceCategories.length" class="event-detail-section">
                    <h3>Цены</h3>
                    <div class="event-detail-prices">
                        <article
                            v-for="category in visiblePriceCategories"
                            :key="category.key"
                            class="event-detail-price-category"
                            :class="{ 'event-detail-price-category--open': isPriceCategoryExpanded(category.key) }"
                        >
                            <button
                                type="button"
                                class="event-detail-price-summary"
                                :aria-expanded="isPriceCategoryExpanded(category.key)"
                                @click="togglePriceCategory(category.key)"
                            >
                                <span class="event-detail-price-heading">
                                    <i
                                        class="pi"
                                        :class="isPriceCategoryExpanded(category.key) ? 'pi-chevron-down' : 'pi-chevron-right'"
                                        aria-hidden="true"
                                    ></i>
                                    <span>{{ category.title || 'Категория цен' }}</span>
                                </span>
                                <span v-if="category.prices.length" class="event-detail-price-count">
                                    {{ countLabel(category.prices.length, ['цена', 'цены', 'цен']) }}
                                </span>
                            </button>

                            <div v-if="isPriceCategoryExpanded(category.key)" class="event-detail-price-list">
                                <p v-if="category.description" class="event-detail-price-category-description">
                                    {{ category.description }}
                                </p>
                                <div
                                    v-for="price in category.prices"
                                    :key="price.key"
                                    class="event-detail-price-row"
                                >
                                    <strong v-if="price.title">{{ price.title }}</strong>
                                    <span v-if="price.value" class="event-detail-price-value">{{ price.value }}</span>
                                    <span v-if="price.description" class="event-detail-price-description">
                                        {{ price.description }}
                                    </span>
                                </div>
                                <p v-if="!category.prices.length" class="event-detail-price-empty">
                                    Цены не указаны
                                </p>
                            </div>
                        </article>
                    </div>
                </section>

                <section v-if="visibleSimilarEvents.length" class="event-detail-section">
                    <h3>Похожие мероприятия</h3>
                    <div class="event-detail-similar-grid">
                        <EventCard
                            v-for="similar in visibleSimilarEvents"
                            :key="similar.key"
                            :event="similar"
                            :show-location="false"
                            @open="emit('open-similar', $event)"
                        />
                    </div>
                </section>
            </div>
        </div>
    </Dialog>

    <EventRegistrationDialog
        v-model:visible="isRegistrationVisible"
        :event="event"
        @registered="onRegistered"
    />
</template>

<script setup>
import { computed, nextTick, ref, watch } from 'vue';
import Dialog from 'primevue/dialog';
import Tag from 'primevue/tag';
import { useConfirm } from 'primevue/useconfirm';
import { useToast } from 'primevue/usetoast';

import { getEventMetaFile, unregisterFromEvent } from '@/api/events.js';
import EventCard from '@/components/Events/EventCard.vue';
import EventRegistrationDialog from '@/components/Events/EventRegistrationDialog.vue';
import EventStatusBadge from '@/components/Events/EventStatusBadge.vue';
import NewsMarkdownRenderer from '@/components/News/NewsMarkdownRenderer.vue';
import {
    getParticipationInfo,
    isDocumentMeta,
    normalizeEvent,
    normalizeParticipationState,
} from '@/utils/eventModel.js';
import { getEventStatusMeta } from '@/utils/eventStatus.js';
import {
    countLabel,
    formatEventDateRange,
    formatRegistrationDeadline,
    getTodayKey,
} from '@/utils/events.js';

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

const emit = defineEmits(['update:visible', 'open-similar', 'registered', 'unregistered']);
const bodyRef = ref(null);
const coverFailed = ref(false);
const expandedPriceCategoryKeys = ref([]);
const hasCover = computed(() => Boolean(props.event?.cover) && !coverFailed.value);

const showStatus = computed(() => {
    if (!getEventStatusMeta(props.event?.statement)) return false;

    return props.event.statement !== 'Open';
});

watch(
    () => [props.event?.id, props.event?.cover],
    async () => {
        coverFailed.value = false;
        expandedPriceCategoryKeys.value = [];
        await nextTick();
        const content = bodyRef.value?.closest('.p-dialog-content');
        if (content) content.scrollTop = 0;
    },
);

const isPriceCategoryExpanded = (key) => expandedPriceCategoryKeys.value.includes(key);

const togglePriceCategory = (key) => {
    expandedPriceCategoryKeys.value = isPriceCategoryExpanded(key)
        ? expandedPriceCategoryKeys.value.filter((item) => item !== key)
        : [...expandedPriceCategoryKeys.value, key];
};

const visibleLocations = computed(() => {
    const source = Array.isArray(props.event?.locations) && props.event.locations.length
        ? props.event.locations
        : (props.event?.location ? [{ title: props.event.location }] : []);
    const locations = source.length ? source : [{ label: 'Место уточняется' }];

    return locations.map((location, index) => {
        const label = location.label || location.title || location.address || 'Место уточняется';
        const address = location.address && location.address !== label ? location.address : '';

        return {
            key: location.id ?? `${index}-${label}-${address}`,
            label,
            address,
        };
    });
});

const visibleParticipantCategories = computed(() => (
    (props.event?.participantCategories ?? []).filter(Boolean).map((category, index) => {
        const title = category.title || 'Категория участников';
        const hint = category.maxParticipants
            ? `до ${category.maxParticipants} участников`
            : title;

        return {
            key: category.id ?? `${index}-${title}`,
            title,
            hint,
        };
    })
));

const confirm = useConfirm();
const toast = useToast();

const registrationState = ref(null);
const isRegistrationVisible = ref(false);
const unregistering = ref(false);

const participationState = computed(() => {
    if (registrationState.value === true) return 'Registered';
    if (registrationState.value === false) return 'NotParticipating';

    return normalizeParticipationState(props.event?.participationState);
});
const participationInfo = computed(() => getParticipationInfo(participationState.value));
const isRegistered = computed(() => participationState.value === 'Registered');

const hasCategories = computed(() => visibleParticipantCategories.value.length > 0);
const hasOpenRegistrationCategory = computed(() => {
    const categories = (props.event?.participantCategories ?? []).filter(Boolean);
    if (!categories.length) return false;

    const now = Date.now();

    return categories.some((category) => {
        const start = category.startRegistrationTime
            ? new Date(category.startRegistrationTime).getTime()
            : null;
        const end = category.endRegistrationTime
            ? new Date(category.endRegistrationTime).getTime()
            : null;

        if (start !== null && !Number.isNaN(start) && now < start) return false;
        if (end !== null && !Number.isNaN(end) && now > end) return false;

        return true;
    });
});
const canRegister = computed(() => (
    props.event?.statement === 'Open'
    && hasOpenRegistrationCategory.value
    && ['NotParticipating', 'Unspecified', 'Canceled'].includes(participationState.value)
));
const canUnregister = computed(() => hasCategories.value && isRegistered.value);

watch(
    () => props.event?.id,
    () => {
        registrationState.value = null;
    },
);

watch(
    () => props.event?.participationState,
    () => {
        registrationState.value = null;
    },
);

const openRegistration = () => {
    if (isRegistered.value) return;
    isRegistrationVisible.value = true;
};

const onRegistered = (eventId) => {
    registrationState.value = true;
    emit('registered', eventId);
};

const getErrorMessage = (error) => (
    error?.response?.data?.detail
    || error?.response?.data?.title
    || error?.message
    || 'Не удалось отменить регистрацию'
);

const unregister = async () => {
    if (!props.event?.id || unregistering.value) return;

    unregistering.value = true;
    try {
        await unregisterFromEvent(props.event.id);
        toast.add({
            severity: 'success',
            summary: 'Готово',
            detail: 'Регистрация отменена',
            life: 2500,
        });
        registrationState.value = false;
        emit('unregistered', props.event.id);
    } catch (error) {
        toast.add({
            severity: 'error',
            summary: 'Ошибка',
            detail: getErrorMessage(error),
            life: 4000,
        });
    } finally {
        unregistering.value = false;
    }
};

const confirmUnregister = () => {
    if (unregistering.value) return;

    confirm.require({
        header: 'Отмена регистрации',
        message: 'Вы уверены, что хотите отменить регистрацию на мероприятие?',
        icon: 'pi pi-exclamation-triangle',
        acceptLabel: 'Отменить регистрацию',
        rejectLabel: 'Назад',
        acceptProps: { severity: 'danger' },
        rejectProps: { severity: 'secondary', outlined: true },
        accept: () => {
            unregister();
        },
    });
};

const visibleSimilarEvents = computed(() => (
    (props.event?.similarEvents ?? []).filter(Boolean).map((item, index) => {
        const event = normalizeEvent(item);
        return { ...event, key: event.id ?? `similar-${index}` };
    })
));

const documentMetas = computed(() => (
    (props.event?.metas ?? []).filter(isDocumentMeta)
));

const downloadingDocumentId = ref(null);

const downloadDocument = async (meta) => {
    if (!meta?.id || downloadingDocumentId.value) return;

    downloadingDocumentId.value = meta.id;

    try {
        const response = await getEventMetaFile(meta.id);
        const blob = response.data instanceof Blob
            ? response.data
            : new Blob([response.data], { type: 'application/octet-stream' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');

        link.href = url;
        link.download = meta.title || 'document';
        document.body.appendChild(link);
        link.click();
        link.remove();
        setTimeout(() => URL.revokeObjectURL(url), 0);
    } catch {
        toast.add({
            severity: 'error',
            summary: 'Ошибка',
            detail: 'Не удалось скачать документ',
            life: 3000,
        });
    } finally {
        downloadingDocumentId.value = null;
    }
};

const pickFirst = (source, keys) => {
    if (!source || typeof source !== 'object') return '';

    for (const key of keys) {
        const value = source[key];
        if (value !== null && value !== undefined && value !== '') return value;
    }

    return '';
};

const hasTrueFlag = (source, keys) => (
    Boolean(source && typeof source === 'object' && keys.some((key) => source[key] === true))
);

const formatNumberPrice = (value, currency) => {
    const number = new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 2 }).format(value);
    const normalizedCurrency = typeof currency === 'string' ? currency.trim() : '';
    const code = normalizedCurrency.toUpperCase();

    if (/^[A-Z]{3}$/.test(code)) {
        try {
            return new Intl.NumberFormat('ru-RU', {
                style: 'currency',
                currency: code,
                maximumFractionDigits: 2,
            }).format(value);
        } catch {
            return `${number} ${normalizedCurrency}`;
        }
    }

    const suffix = normalizedCurrency || '₽';
    return `${number} ${suffix}`;
};

const formatPrice = (value, currency) => {
    if (value === null || value === undefined || value === '') return '';

    if (typeof value === 'string') {
        const trimmed = value.trim();
        if (!trimmed) return '';
        if (!/^-?\d+(?:[.,]\d+)?$/.test(trimmed)) return trimmed;

        return formatNumberPrice(Number(trimmed.replace(',', '.')), currency);
    }

    const numeric = Number(value);
    if (!Number.isFinite(numeric)) return String(value);

    return formatNumberPrice(numeric, currency);
};

const categoryTitleKeys = ['title', 'name', 'label', 'categoryName', 'category'];
const priceTitleKeys = ['title', 'name', 'label'];
const priceValueKeys = ['price', 'amount', 'cost', 'sum', 'priceValue', 'value'];
const priceCurrencyKeys = ['currency', 'currencyCode', 'currencySymbol'];
const priceDescriptionKeys = ['description', 'comment', 'note'];
const priceFreeKeys = ['isFree', 'free'];
const nestedPriceListKeys = ['priceItems', 'items', 'categoryPrices', 'priceCategoryPrices'];

const normalizePriceItem = (item, index, fallbackCurrency = '') => {
    if (item === null || typeof item !== 'object') {
        const value = formatPrice(item, fallbackCurrency);
        return value ? { key: `price-${index}`, title: '', value, description: '' } : null;
    }

    const nested = item.price && typeof item.price === 'object' ? item.price : null;
    const itemValue = pickFirst(item, priceValueKeys);
    const rawValue = itemValue !== '' ? itemValue : pickFirst(nested, priceValueKeys);
    const valueObject = rawValue && typeof rawValue === 'object' ? rawValue : null;
    const amount = valueObject ? pickFirst(valueObject, priceValueKeys) : rawValue;
    const currency = pickFirst(item, priceCurrencyKeys)
        || pickFirst(nested, priceCurrencyKeys)
        || pickFirst(valueObject, priceCurrencyKeys)
        || fallbackCurrency;
    const isFree = hasTrueFlag(item, priceFreeKeys)
        || hasTrueFlag(nested, priceFreeKeys)
        || hasTrueFlag(valueObject, priceFreeKeys);
    const zeroAmount = amount !== null && amount !== undefined && amount !== '' && Number(amount) === 0;
    const value = isFree || zeroAmount ? 'Бесплатно' : formatPrice(amount, currency);
    const title = pickFirst(item, priceTitleKeys) || pickFirst(nested, priceTitleKeys);
    const description = pickFirst(item, priceDescriptionKeys) || pickFirst(nested, priceDescriptionKeys);

    if (!title && !value && !description) return null;

    return {
        key: item.id ?? `${index}-${title}-${value}`,
        title,
        value,
        description,
    };
};

const visiblePriceCategories = computed(() => {
    const raw = props.event?.priceCategories ?? props.event?.prices ?? [];
    const source = Array.isArray(raw)
        ? raw
        : (raw && typeof raw === 'object' ? [raw] : []);

    return source.map((category, index) => {
        if (category === null || typeof category !== 'object') {
            const prices = [normalizePriceItem(category, 0)].filter(Boolean);
            return prices.length ? { key: `category-${index}`, title: '', description: '', prices } : null;
        }

        const nestedCategory = category.priceCategory && typeof category.priceCategory === 'object'
            ? category.priceCategory
            : null;
        const title = pickFirst(category, categoryTitleKeys) || pickFirst(nestedCategory, categoryTitleKeys);
        const description = pickFirst(category, priceDescriptionKeys)
            || pickFirst(nestedCategory, priceDescriptionKeys);
        const currency = pickFirst(category, priceCurrencyKeys)
            || pickFirst(nestedCategory, priceCurrencyKeys);
        const nestedPriceList = nestedPriceListKeys
            .map((key) => category[key])
            .find((value) => Array.isArray(value));
        const priceListSource = Array.isArray(category.prices)
            ? category.prices
            : (nestedPriceList ?? (Array.isArray(nestedCategory?.prices) ? nestedCategory.prices : []));
        const prices = priceListSource
            .map((price, priceIndex) => normalizePriceItem(price, priceIndex, currency))
            .filter(Boolean);

        if (!prices.length) {
            const flatPrice = normalizePriceItem(category, 0, currency);
            if (flatPrice?.value) prices.push(flatPrice);
        }

        if (!title && !description && !prices.length) return null;

        return {
            key: category.id ?? category.priceCategoryId ?? `${index}-${title}`,
            title,
            description,
            prices,
        };
    }).filter(Boolean);
});

const dateLabel = computed(() => (
    props.event
        ? [formatEventDateRange(props.event.date, props.event.endDate, 'full'), props.event.time].filter(Boolean).join(', ')
        : ''
));

const registrationLabel = computed(() => (
    props.event?.registrationEndsAt
        ? formatRegistrationDeadline(props.event.registrationEndsAt, getTodayKey())
        : ''
));
</script>

<style scoped>
.event-detail-dialog :deep(.p-dialog-content) {
    padding: 0;
}

.event-detail {
    position: relative;
}

.event-detail-media {
    position: relative;
    width: 100%;
    max-width: 100%;
    aspect-ratio: 16 / 9;
    margin-top: 0.75rem;
    overflow: hidden;
    border-radius: 16px;
    background: linear-gradient(135deg, var(--p-grey-6), var(--p-grey-4));
}

.event-detail-cover {
    display: block;
    width: 100%;
    height: 100%;
    object-fit: cover;
}

.event-detail-scrim {
    position: absolute;
    inset: 0;
    background: linear-gradient(to top, rgba(15, 23, 42, 0.88), rgba(15, 23, 42, 0.16));
}

.event-detail-media-body {
    position: absolute;
    z-index: 1;
    right: 1.4rem;
    bottom: 1.2rem;
    left: 1.4rem;
    color: #fff;
}

.event-detail-media-body h2 {
    margin: 0;
    font-size: clamp(1.35rem, 1rem + 1.2vw, 2rem);
}

.event-detail-tags {
    display: flex;
    flex-wrap: wrap;
    gap: 0.4rem;
    margin-bottom: 0.6rem;
}

.event-detail-tag {
    padding: 0.25rem 0.65rem;
    border-radius: 999px;
    background: color-mix(in srgb, var(--p-primary-color) 75%, transparent);
    font-size: 0.78rem;
    font-weight: 700;
}

.event-detail-close {
    position: absolute;
    z-index: 3;
    top: 0.75rem;
    right: 1rem;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 2.4rem;
    height: 2.4rem;
    padding: 0;
    border: 1px solid rgba(255, 255, 255, 0.6);
    border-radius: 999px;
    background: rgba(15, 23, 42, 0.58);
    color: #fff;
    cursor: pointer;
    backdrop-filter: blur(6px);
    transition: background 0.18s ease, border-color 0.18s ease, transform 0.18s ease;
}

.event-detail-close .pi {
    font-size: 0.9rem;
}

.event-detail-close:hover {
    border-color: rgba(255, 255, 255, 0.85);
    background: rgba(15, 23, 42, 0.82);
    transform: scale(1.04);
}

.event-detail-close:focus-visible {
    outline: 2px solid #fff;
    outline-offset: 2px;
}

.event-detail-body {
    display: flex;
    flex-direction: column;
    padding: 1.1rem 1.4rem 1.4rem;
}

.event-detail-meta {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 0.7rem 1.2rem;
    color: var(--p-text-muted-color, var(--p-grey-1));
    font-size: 0.88rem;
}

.event-detail-meta > span {
    display: inline-flex;
    align-items: center;
    gap: 0.4rem;
}

.event-detail-meta .pi {
    color: var(--p-primary-color);
}

.event-detail-meta-locations {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 0.4rem;
}

.event-detail-section {
    margin-top: 1.25rem;
    padding-top: 1.25rem;
    border-top: 1px solid color-mix(in srgb, var(--p-primary-color) 12%, var(--p-grey-4));
}

.event-detail-section:first-child {
    margin-top: 0;
    padding-top: 0;
    border-top: 0;
}

.event-detail-section h3 {
    margin: 0 0 0.7rem;
    color: var(--p-text-color);
    font-size: 1.12rem;
    font-weight: 700;
    line-height: 1.3;
}

.event-detail-subsection {
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
    margin-top: 0.9rem;
}

.event-detail-subsection h4 {
    margin: 0;
    color: var(--p-text-muted-color, var(--p-grey-1));
    font-size: 0.82rem;
    font-weight: 700;
}

.event-detail-location-list {
    display: flex;
    flex-wrap: wrap;
    gap: 0.5rem;
    margin: 0;
    padding: 0;
    list-style: none;
}

.event-detail-location-chip {
    display: inline-flex;
    align-items: center;
    gap: 0.4rem;
    max-width: 100%;
    min-width: 0;
    padding: 0.3rem 0.65rem;
    border: 1px solid color-mix(in srgb, var(--p-primary-color) 22%, var(--p-grey-4));
    border-radius: 999px;
    background: var(--p-grey-7);
    color: var(--p-text-color);
    font-size: 0.82rem;
    line-height: 1.35;
    overflow-wrap: anywhere;
}

.event-detail-location-chip .pi {
    flex-shrink: 0;
    color: var(--p-primary-color);
    font-size: 0.75rem;
}

.event-detail-location-address {
    display: block;
    color: var(--p-text-muted-color, var(--p-grey-1));
    font-size: 0.76rem;
}

.event-detail-chip-list {
    display: flex;
    flex-wrap: wrap;
    gap: 0.4rem;
}

.event-detail-register {
    align-self: flex-start;
    margin-top: 0.85rem;
}

.event-detail-links {
    display: flex;
    flex-wrap: wrap;
    gap: 0.5rem;
}

.event-detail-chip {
    display: inline-flex;
    align-items: center;
    max-width: 100%;
    padding: 0.3rem 0.7rem;
    border: 1px solid color-mix(in srgb, var(--p-primary-color) 22%, var(--p-grey-4));
    border-radius: 999px;
    background: var(--p-grey-7);
    color: var(--p-text-color);
    font-size: 0.82rem;
    line-height: 1.35;
    overflow-wrap: anywhere;
}

.event-detail-similar-grid {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 0.75rem;
}

@media (max-width: 560px) {
    .event-detail-similar-grid {
        grid-template-columns: minmax(0, 1fr);
    }

    .event-detail-close {
        top: 0.75rem;
        right: 1.5rem;
        width: 2.2rem;
        height: 2.2rem;
    }
}

@media (max-width: 380px) {
    .event-detail-close {
        right: 1.75rem;
    }
}

.event-detail-prices {
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
}

.event-detail-price-category {
    overflow: hidden;
    border: 1px solid color-mix(in srgb, var(--p-primary-color) 18%, var(--p-grey-4));
    border-radius: 10px;
    background: var(--p-grey-7);
    transition: border-color 0.18s ease;
}

.event-detail-price-category--open {
    border-color: color-mix(in srgb, var(--p-primary-color) 42%, var(--p-grey-4));
}

.event-detail-price-summary {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 0.75rem;
    width: 100%;
    padding: 0.65rem 0.8rem;
    border: 0;
    background: transparent;
    color: var(--p-text-color);
    font: inherit;
    text-align: left;
    cursor: pointer;
}

.event-detail-price-summary:hover {
    background: color-mix(in srgb, var(--p-primary-color) 6%, var(--p-grey-7));
}

.event-detail-price-summary:focus-visible {
    outline: 2px solid var(--p-primary-color);
    outline-offset: -2px;
}

.event-detail-price-heading {
    display: inline-flex;
    align-items: center;
    gap: 0.5rem;
    min-width: 0;
    font-size: 0.88rem;
    font-weight: 650;
}

.event-detail-price-heading .pi {
    flex-shrink: 0;
    color: var(--p-primary-color);
    font-size: 0.75rem;
}

.event-detail-price-count {
    flex-shrink: 0;
    color: var(--p-text-muted-color, var(--p-grey-1));
    font-size: 0.76rem;
}

.event-detail-price-list {
    display: flex;
    flex-direction: column;
    gap: 0.45rem;
    padding: 0 0.8rem 0.75rem;
    border-top: 1px solid color-mix(in srgb, var(--p-primary-color) 12%, var(--p-grey-4));
}

.event-detail-price-category-description {
    margin: 0.6rem 0 0;
    color: var(--p-text-muted-color, var(--p-grey-1));
    font-size: 0.76rem;
}

.event-detail-price-row {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    gap: 0.35rem 0.65rem;
    padding-top: 0.55rem;
}

.event-detail-price-row strong {
    color: var(--p-text-color);
    font-size: 0.85rem;
}

.event-detail-price-value {
    color: var(--p-primary-color);
    font-weight: 700;
}

.event-detail-price-description {
    flex: 1 1 100%;
    color: var(--p-text-muted-color, var(--p-grey-1));
    font-size: 0.76rem;
}

.event-detail-price-empty {
    margin: 0.6rem 0 0;
    color: var(--p-text-muted-color, var(--p-grey-1));
    font-size: 0.8rem;
}

.event-detail-links a {
    display: inline-flex;
    align-items: center;
    gap: 0.45rem;
    max-width: 100%;
    min-width: 0;
    padding: 0.5rem 0.85rem;
    border: 1px solid color-mix(in srgb, var(--p-primary-color) 28%, var(--p-grey-4));
    border-radius: 999px;
    background: color-mix(in srgb, var(--p-primary-color) 10%, var(--p-bg-color-1));
    color: var(--p-primary-color);
    font-size: 0.88rem;
    font-weight: 600;
    text-decoration: none;
    transition: background 0.18s ease, border-color 0.18s ease, transform 0.18s ease;
}

.event-detail-links a .pi {
    flex-shrink: 0;
}

.event-detail-link-label {
    min-width: 0;
    overflow-wrap: anywhere;
}

.event-detail-links a:hover {
    border-color: var(--p-primary-color);
    background: color-mix(in srgb, var(--p-primary-color) 18%, var(--p-bg-color-1));
    text-decoration: none;
    transform: translateY(-1px);
}

.event-detail-links a:focus-visible {
    outline: 2px solid var(--p-primary-color);
    outline-offset: 2px;
}

.event-detail-documents {
    display: flex;
    flex-wrap: wrap;
    gap: 0.5rem;
}

.event-detail-document {
    display: inline-flex;
    align-items: center;
    gap: 0.45rem;
    max-width: 100%;
    min-width: 0;
    padding: 0.5rem 0.85rem;
    border: 1px solid color-mix(in srgb, var(--p-primary-color) 28%, var(--p-grey-4));
    border-radius: 999px;
    background: color-mix(in srgb, var(--p-primary-color) 10%, var(--p-bg-color-1));
    color: var(--p-primary-color);
    font: inherit;
    font-size: 0.88rem;
    font-weight: 600;
    cursor: pointer;
    transition: background 0.18s ease, border-color 0.18s ease, transform 0.18s ease;
}

.event-detail-document .pi {
    flex-shrink: 0;
}

.event-detail-document-label {
    min-width: 0;
    overflow-wrap: anywhere;
}

.event-detail-document:hover:not(:disabled) {
    border-color: var(--p-primary-color);
    background: color-mix(in srgb, var(--p-primary-color) 18%, var(--p-bg-color-1));
    transform: translateY(-1px);
}

.event-detail-document:disabled {
    cursor: default;
    opacity: 0.7;
}

.event-detail-document:focus-visible {
    outline: 2px solid var(--p-primary-color);
    outline-offset: 2px;
}
</style>

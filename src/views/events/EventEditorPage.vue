<template>
    <main class="event-editor-page">
        <div class="content-wrapper">
            <header class="event-editor-titlebar">
                <Button
                    class="event-editor-back"
                    icon="pi pi-arrow-left"
                    outlined
                    severity="secondary"
                    rounded
                    aria-label="Назад"
                    @click="goBack"
                />

                <div class="event-editor-title-field">
                    <InputText
                        inputId="event-title"
                        v-model.trim="form.title"
                        class="event-title-input"
                        :class="{ 'event-title-input--invalid': titleValidationError }"
                        placeholder="Название мероприятия"
                        aria-label="Название мероприятия"
                    />
                    <p v-if="titleValidationError" class="event-editor-error event-title-error">
                        {{ titleValidationError }}
                    </p>
                </div>

                <div class="event-editor-actions">
                    <Button
                        label="Отмена"
                        severity="secondary"
                        outlined
                        @click="goBack"
                    />
                    <Button
                        label="Предпросмотр"
                        icon="pi pi-eye"
                        severity="secondary"
                        outlined
                        @click="openPreview"
                    />
                    <Button
                        :label="isEditing ? 'Сохранить изменения' : 'Создать'"
                        icon="pi pi-check"
                        :loading="saving"
                        @click="save"
                    />
                </div>
            </header>

            <Tabs v-model:value="activeTab" class="event-editor-tabs">
                <TabList>
                    <Tab value="general" as="div">Основная информация</Tab>
                    <Tab value="prices" as="div">Цены</Tab>
                    <Tab value="roles" as="div">Роли и сотрудники</Tab>
                    <Tab value="participants" as="div">Участники</Tab>
                    <Tab value="documents" as="div">Документы</Tab>
                    <Tab value="similar" as="div">Похожие мероприятия</Tab>
                </TabList>

                <TabPanels>
                    <TabPanel value="general">
                        <div class="event-editor-tab-content">
                            <section v-if="loading" class="event-editor-card event-editor-loading">
                                <ProgressSpinner style="width: 38px; height: 38px" strokeWidth="5" />
                                <span>Загружаем мероприятие…</span>
                            </section>

                            <div v-else class="event-editor-form-grid">
                                <section class="event-editor-panel event-editor-span-4">
                                    <div class="event-editor-panel-heading">
                                        <h2>Обложка</h2>
                                        <span>Формат 16:9</span>
                                    </div>

                                    <FileDropzone
                                        ref="coverDropzoneRef"
                                        accept="image/*"
                                        compact
                                        icon="pi pi-image"
                                        :title="coverPreview ? 'Перетащите новую обложку' : 'Перетащите обложку мероприятия'"
                                        subtitle="или нажмите, чтобы выбрать изображение"
                                        active-subtitle="Отпустите изображение для загрузки"
                                        @select="onCoverSelected"
                                    />

                                    <div v-if="coverPreview" class="event-editor-cover-preview">
                                        <div class="event-editor-cover-preview-header">
                                            <div>
                                                <strong>Так будет выглядеть обложка</strong>
                                                <span>Изображение обрезается по центру до формата 16:9</span>
                                            </div>
                                            <div class="event-editor-cover-preview-actions">
                                                <Button
                                                    label="Заменить"
                                                    icon="pi pi-refresh"
                                                    size="small"
                                                    severity="secondary"
                                                    outlined
                                                    @click="replaceCover"
                                                />
                                                <Button
                                                    label="Удалить"
                                                    icon="pi pi-trash"
                                                    size="small"
                                                    severity="danger"
                                                    text
                                                    @click="removeCover"
                                                />
                                            </div>
                                        </div>

                                        <div class="event-editor-cover-frame">
                                            <img :src="coverPreview" alt="Предпросмотр обложки" />
                                        </div>
                                    </div>
                                </section>

                                <section class="event-editor-panel event-editor-span-8">
                                    <div class="event-editor-panel-heading">
                                        <h2>Описание</h2>
                                    </div>

                                    <NewsMarkdownEditor
                                        v-model="form.description"
                                        :allow-media-upload="false"
                                        :rows="8"
                                        placeholder="Описание мероприятия"
                                        class="event-editor-markdown"
                                    />
                                </section>

                                <section class="event-editor-panel event-editor-span-4">
                                    <div class="event-editor-panel-heading">
                                        <h2>Даты</h2>
                                    </div>

                                    <div class="event-editor-field-stack">
                                        <div class="event-editor-field">
                                            <label for="event-start">Начало</label>
                                            <DatePicker
                                                inputId="event-start"
                                                v-model="form.startDateTime"
                                                showTime
                                                hourFormat="24"
                                                placeholder="Начало"
                                                class="w-100"
                                            />
                                        </div>
                                        <div class="event-editor-field">
                                            <label for="event-end">Окончание</label>
                                            <DatePicker
                                                inputId="event-end"
                                                v-model="form.endDateTime"
                                                showTime
                                                hourFormat="24"
                                                placeholder="Окончание"
                                                class="w-100"
                                            />
                                        </div>
                                    </div>
                                </section>

                                <section class="event-editor-panel event-editor-span-4">
                                    <div class="event-editor-panel-heading">
                                        <h2>Классификация</h2>
                                    </div>

                                    <div class="event-editor-field-stack">
                                        <div class="event-editor-field">
                                            <label for="event-level">Уровень</label>
                                            <InputText
                                                inputId="event-level"
                                                v-model.trim="form.level"
                                                placeholder="Уровень мероприятия"
                                                class="w-100"
                                            />
                                        </div>
                                        <div v-if="canChangeStatus && isEditing" class="event-editor-field">
                                            <label for="event-status">Статус</label>
                                            <Select
                                                inputId="event-status"
                                                v-model="form.statement"
                                                :options="statusOptions"
                                                optionLabel="label"
                                                optionValue="value"
                                                placeholder="Статус"
                                                class="w-100"
                                            />
                                        </div>
                                    </div>
                                </section>

                                <section class="event-editor-panel event-editor-span-4">
                                    <div class="event-editor-panel-heading">
                                        <h2>Теги</h2>
                                    </div>

                                    <div class="event-editor-field">
                                        <label>Теги мероприятия</label>
                                        <EventTagPicker
                                            ref="tagPickerRef"
                                            v-model="form.tagsIds"
                                            :initial-tags="initialEvent?.tags ?? []"
                                            placeholder="Теги"
                                        />
                                    </div>
                                </section>

                                <section class="event-editor-panel event-editor-span-6">
                                    <div class="event-editor-panel-heading">
                                        <h2>Места проведения</h2>
                                        <Button
                                            label="Добавить место"
                                            icon="pi pi-plus"
                                            size="small"
                                            severity="secondary"
                                            outlined
                                            @click="addLocation"
                                        />
                                    </div>

                                    <p v-if="!form.locations.length" class="event-editor-empty-inline">
                                        Места проведения пока не добавлены
                                    </p>
                                    <div
                                        v-for="(location, index) in form.locations"
                                        :key="index"
                                        class="event-editor-item"
                                    >
                                        <InputText v-model.trim="location.title" placeholder="Название места" class="w-100" />
                                        <InputText v-model.trim="location.address" placeholder="Адрес" class="w-100" />
                                        <DatePicker
                                            v-model="location.date"
                                            showTime
                                            hourFormat="24"
                                            placeholder="Дата и время"
                                            class="w-100"
                                        />
                                        <Button
                                            icon="pi pi-trash"
                                            severity="danger"
                                            text
                                            rounded
                                            aria-label="Удалить место"
                                            @click="removeLocation(index)"
                                        />
                                    </div>
                                </section>

                                <section class="event-editor-panel event-editor-span-6">
                                    <div class="event-editor-panel-heading">
                                        <h2>Ссылки</h2>
                                        <Button
                                            label="Добавить ссылку"
                                            icon="pi pi-plus"
                                            size="small"
                                            severity="secondary"
                                            outlined
                                            @click="addLink"
                                        />
                                    </div>

                                    <p v-if="!form.links.length" class="event-editor-empty-inline">
                                        Ссылки пока не добавлены
                                    </p>
                                    <div
                                        v-for="(link, index) in form.links"
                                        :key="index"
                                        class="event-editor-item event-editor-item--links"
                                    >
                                        <InputText v-model.trim="link.title" placeholder="Название" class="w-100" />
                                        <InputText v-model.trim="link.address" placeholder="https://..." class="w-100" />
                                        <Button
                                            icon="pi pi-trash"
                                            severity="danger"
                                            text
                                            rounded
                                            aria-label="Удалить ссылку"
                                            @click="removeLink(index)"
                                        />
                                    </div>
                                </section>

                                <p v-if="generalValidationError" class="event-editor-error event-editor-form-error event-editor-span-12">
                                    {{ generalValidationError }}
                                </p>
                            </div>
                        </div>
                    </TabPanel>

                    <TabPanel value="prices">
                        <div class="event-editor-tab-content">
                            <section v-if="!isEditing" class="event-editor-panel">
                                <div class="event-editor-panel-heading">
                                    <h2>Категории цен</h2>
                                    <Button
                                        label="Добавить категорию"
                                        icon="pi pi-plus"
                                        size="small"
                                        severity="secondary"
                                        outlined
                                        @click="addPriceCategory"
                                    />
                                </div>

                                <p class="event-editor-hint">Стоимость «0» отображается как «Бесплатно».</p>

                                <p v-if="!form.priceCategories.length" class="event-editor-empty-inline">
                                    Категории цен пока не добавлены
                                </p>
                                <div
                                    v-for="(category, index) in form.priceCategories"
                                    :key="index"
                                    class="event-editor-price-category"
                                >
                                    <div class="event-editor-panel-heading">
                                        <h3>Категория {{ index + 1 }}</h3>
                                        <Button
                                            label="Удалить категорию"
                                            icon="pi pi-trash"
                                            size="small"
                                            severity="danger"
                                            text
                                            @click="removePriceCategory(index)"
                                        />
                                    </div>

                                    <div class="event-editor-field">
                                        <label :for="`event-price-category-${index}`">Название категории</label>
                                        <InputText
                                            :inputId="`event-price-category-${index}`"
                                            v-model.trim="category.title"
                                            placeholder="Например, Студенты"
                                            class="w-100"
                                        />
                                    </div>

                                    <div class="event-editor-price-list">
                                        <div
                                            v-for="(price, priceIndex) in category.prices"
                                            :key="priceIndex"
                                            class="event-editor-price-row"
                                        >
                                            <div class="event-editor-field">
                                                <label :for="`event-price-value-${index}-${priceIndex}`">Стоимость</label>
                                                <InputNumber
                                                    :inputId="`event-price-value-${index}-${priceIndex}`"
                                                    v-model="price.value"
                                                    :min="0"
                                                    :maxFractionDigits="2"
                                                    placeholder="0"
                                                    class="w-100"
                                                />
                                            </div>
                                            <div class="event-editor-field">
                                                <label :for="`event-price-description-${index}-${priceIndex}`">Описание</label>
                                                <InputText
                                                    :inputId="`event-price-description-${index}-${priceIndex}`"
                                                    v-model.trim="price.description"
                                                    placeholder="Например, до 18 лет"
                                                    class="w-100"
                                                />
                                            </div>
                                            <Button
                                                icon="pi pi-trash"
                                                severity="danger"
                                                text
                                                rounded
                                                aria-label="Удалить цену"
                                                @click="removePrice(category, priceIndex)"
                                            />
                                        </div>

                                        <Button
                                            label="Добавить цену"
                                            icon="pi pi-plus"
                                            size="small"
                                            severity="secondary"
                                            outlined
                                            class="event-editor-add-price"
                                            @click="addPrice(category)"
                                        />
                                    </div>
                                </div>

                                <p v-if="priceValidationError" class="event-editor-error event-editor-form-error">
                                    {{ priceValidationError }}
                                </p>
                            </section>

                            <section v-else class="event-editor-panel">
                                <div class="event-editor-panel-heading">
                                    <h2>Цены</h2>
                                </div>

                                <p class="event-editor-readonly-note">
                                    Изменение цен при редактировании мероприятия пока недоступно.
                                </p>
                                <p v-if="!form.priceCategories.length" class="event-editor-empty-inline">
                                    Цены не указаны
                                </p>
                                <div
                                    v-for="(category, index) in form.priceCategories"
                                    :key="index"
                                    class="event-editor-price-category"
                                >
                                    <h3>{{ category.title || `Категория ${index + 1}` }}</h3>
                                    <div v-if="!category.prices.length" class="event-editor-empty-inline">
                                        Цены не указаны
                                    </div>
                                    <div
                                        v-for="(price, priceIndex) in category.prices"
                                        :key="priceIndex"
                                        class="event-editor-price-readonly-row"
                                    >
                                        <strong>{{ formatPriceValue(price.value) }}</strong>
                                        <span v-if="price.description">{{ price.description }}</span>
                                    </div>
                                </div>
                            </section>
                        </div>
                    </TabPanel>

                    <TabPanel value="roles">
                        <div class="event-editor-tab-content">
                            <section class="event-editor-empty">
                                <i class="pi pi-users" aria-hidden="true"></i>
                                <h2>Роли и сотрудники</h2>
                                <p>Раздел для ролей и сотрудников будет добавлен отдельно.</p>
                            </section>
                        </div>
                    </TabPanel>

                    <TabPanel value="participants">
                        <div class="event-editor-tab-content">
                            <section class="event-editor-panel">
                                <div class="event-editor-panel-heading">
                                    <h2>Категории участников</h2>
                                    <Button
                                        label="Добавить категорию"
                                        icon="pi pi-plus"
                                        size="small"
                                        severity="secondary"
                                        outlined
                                        @click="addParticipantCategory"
                                    />
                                </div>

                                <p v-if="!form.participantCategories.length" class="event-editor-empty-inline">
                                    Категории участников пока не добавлены
                                </p>
                                <div
                                    v-for="(category, index) in form.participantCategories"
                                    :key="index"
                                    class="event-editor-category"
                                >
                                    <div class="event-editor-field">
                                        <label :for="`event-category-${index}`">Название категории</label>
                                        <InputText
                                            :inputId="`event-category-${index}`"
                                            v-model.trim="category.title"
                                            placeholder="Название категории"
                                            class="w-100"
                                        />
                                    </div>
                                    <div class="event-editor-row">
                                        <div class="event-editor-field">
                                            <label :for="`event-category-start-${index}`">Начало регистрации</label>
                                            <DatePicker
                                                :inputId="`event-category-start-${index}`"
                                                v-model="category.startRegistrationTime"
                                                showTime
                                                hourFormat="24"
                                                placeholder="Начало регистрации"
                                                class="w-100"
                                            />
                                        </div>
                                        <div class="event-editor-field">
                                            <label :for="`event-category-end-${index}`">Окончание регистрации</label>
                                            <DatePicker
                                                :inputId="`event-category-end-${index}`"
                                                v-model="category.endRegistrationTime"
                                                showTime
                                                hourFormat="24"
                                                placeholder="Окончание регистрации"
                                                class="w-100"
                                            />
                                        </div>
                                    </div>
                                    <div class="event-editor-row">
                                        <div class="event-editor-field">
                                            <label :for="`event-category-max-${index}`">Максимум участников</label>
                                            <InputNumber
                                                :inputId="`event-category-max-${index}`"
                                                v-model="category.maxParticipants"
                                                :min="1"
                                                placeholder="Максимум участников"
                                                class="w-100"
                                            />
                                        </div>
                                        <label class="event-editor-switch">
                                            <Checkbox v-model="category.lockingWhenMax" binary />
                                            <span>Закрывать при заполнении</span>
                                        </label>
                                    </div>
                                    <Button
                                        label="Удалить категорию"
                                        icon="pi pi-trash"
                                        severity="danger"
                                        text
                                        size="small"
                                        class="event-editor-remove"
                                        @click="removeParticipantCategory(index)"
                                    />
                                </div>
                            </section>
                        </div>
                    </TabPanel>

                    <TabPanel value="documents">
                        <div class="event-editor-tab-content">
                            <section class="event-editor-empty">
                                <i class="pi pi-file" aria-hidden="true"></i>
                                <h2>Документы</h2>
                                <p>Раздел для документов будет добавлен отдельно.</p>
                            </section>
                        </div>
                    </TabPanel>

                    <TabPanel value="similar">
                        <div class="event-editor-tab-content">
                            <section class="event-editor-empty">
                                <i class="pi pi-copy" aria-hidden="true"></i>
                                <h2>Похожие мероприятия</h2>
                                <p>Раздел для похожих мероприятий будет добавлен отдельно.</p>
                            </section>
                        </div>
                    </TabPanel>
                </TabPanels>
            </Tabs>
        </div>

        <EventDetailDialog
            v-model:visible="isPreviewVisible"
            :event="previewEvent"
        />
    </main>
</template>

<script setup>
import { computed, onMounted, reactive, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import Button from 'primevue/button';
import Checkbox from 'primevue/checkbox';
import DatePicker from 'primevue/datepicker';
import InputNumber from 'primevue/inputnumber';
import InputText from 'primevue/inputtext';
import ProgressSpinner from 'primevue/progressspinner';
import Select from 'primevue/select';
import Tab from 'primevue/tab';
import TabList from 'primevue/tablist';
import TabPanel from 'primevue/tabpanel';
import TabPanels from 'primevue/tabpanels';
import Tabs from 'primevue/tabs';
import { useToast } from 'primevue/usetoast';

import { createEvent, getEventAdmin, updateEvent } from '@/api/events.js';
import EventDetailDialog from '@/components/Events/EventDetailDialog.vue';
import EventTagPicker from '@/components/Events/EventTagPicker.vue';
import NewsMarkdownEditor from '@/components/News/NewsMarkdownEditor.vue';
import FileDropzone from '@/components/Utils/FileDropzone.vue';
import { usePermissionStore } from '@/stores/permissions.js';
import { normalizeEvent } from '@/utils/eventModel.js';
import { canChangeEventStatus } from '@/utils/eventPermissions.js';

const route = useRoute();
const router = useRouter();
const toast = useToast();
const permissionStore = usePermissionStore();

const statusOptions = [
    { label: 'Черновик', value: 'Draft' },
    { label: 'Предложено', value: 'Suggested' },
    { label: 'Принято', value: 'Accepted' },
    { label: 'Отклонено', value: 'Rejected' },
    { label: 'Открыто', value: 'Open' },
    { label: 'Закрыто', value: 'Closed' },
];

const PRICE_VALIDATION_MESSAGES = [
    'Укажите название категории цен',
    'Укажите стоимость для каждой цены',
    'Стоимость не может быть отрицательной',
];

const activeTab = ref('general');
const saving = ref(false);
const loading = ref(false);
const validationError = ref('');
const coverPreview = ref('');
const coverDropzoneRef = ref(null);
const tagPickerRef = ref(null);
const removedCoverMetaIds = ref([]);
const initialEvent = ref(null);
const previewEvent = ref(null);
const isPreviewVisible = ref(false);
const form = reactive(emptyForm());

const isEditing = computed(() => Boolean(route.params.eventId));
const canChangeStatus = computed(() => canChangeEventStatus(permissionStore));
const titleValidationError = computed(() => (
    validationError.value === 'Укажите название мероприятия' ? validationError.value : ''
));
const priceValidationError = computed(() => (
    PRICE_VALIDATION_MESSAGES.includes(validationError.value) ? validationError.value : ''
));
const generalValidationError = computed(() => (
    validationError.value && !titleValidationError.value && !priceValidationError.value
        ? validationError.value
        : ''
));

const returnTo = computed(() => {
    const value = route.query.returnTo;
    if (typeof value !== 'string' || !value.startsWith('/') || value.startsWith('//')) {
        return route.query.mode === 'management' ? '/services/events?mode=management' : '/services/events';
    }

    return value;
});

const COVER_META_VALUE_KEYS = ['value', 'url', 'address', 'href', 'link', 'title'];

const isCoverMeta = (meta) => Boolean(meta) && String(meta.type).toLowerCase() === 'label';

const getCoverMetaValue = (metas = []) => {
    const coverMeta = metas.find(isCoverMeta);
    if (!coverMeta) return '';

    for (const key of COVER_META_VALUE_KEYS) {
        const value = coverMeta[key];
        if (typeof value === 'string' && value.trim()) return value;
    }

    return '';
};

const pickFirst = (source, keys) => {
    if (!source || typeof source !== 'object') return '';

    for (const key of keys) {
        const value = source[key];
        if (value !== null && value !== undefined && value !== '') return value;
    }

    return '';
};

const toNumber = (value) => {
    if (value === null || value === undefined || value === '') return null;
    const normalized = typeof value === 'string' ? value.replace(',', '.') : value;
    const numeric = Number(normalized);
    return Number.isFinite(numeric) ? numeric : null;
};

const formatPriceValue = (value) => {
    const numeric = toNumber(value);
    if (numeric === null) return '';
    if (numeric === 0) return 'Бесплатно';

    return `${new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 2 }).format(numeric)} ₽`;
};

const readImageAsDataUrl = (file) => new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(reader.error || new Error('Не удалось прочитать изображение.'));
    reader.readAsDataURL(file);
});

function emptyForm() {
    return {
        title: '',
        description: '',
        level: '',
        statement: 'Draft',
        startDateTime: null,
        endDateTime: null,
        tagsIds: [],
        locations: [],
        links: [],
        participantCategories: [],
        priceCategories: [],
        metas: [],
    };
}

const toDate = (value) => {
    if (!value) return null;
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? null : date;
};

const toIso = (value) => (value instanceof Date ? value.toISOString() : null);

const applyEvent = (event) => {
    Object.assign(form, emptyForm());
    coverPreview.value = '';
    removedCoverMetaIds.value = [];
    if (!event) return;

    form.title = event.title ?? '';
    form.description = event.description ?? '';
    form.level = event.level ?? '';
    form.statement = event.statement ?? 'Draft';
    form.startDateTime = event.start ?? toDate(event.startDateTime);
    form.endDateTime = event.end ?? toDate(event.endDateTime);
    form.tagsIds = (event.tags ?? []).map((tag) => tag.id);
    form.locations = (event.locations ?? []).map((location) => ({
        title: location.title ?? '',
        address: location.address ?? '',
        date: toDate(location.date),
    }));
    form.links = (event.links ?? []).map((link) => ({
        title: link.title ?? '',
        address: link.address ?? '',
    }));
    form.participantCategories = (event.participantCategories ?? []).map((category) => ({
        title: category.title ?? '',
        startRegistrationTime: toDate(category.startRegistrationTime),
        endRegistrationTime: toDate(category.endRegistrationTime),
        maxParticipants: category.maxParticipants ?? null,
        lockingWhenMax: Boolean(category.lockingWhenMax),
    }));

    const rawPriceCategories = event.priceCategories ?? event.PriceCategories ?? [];
    form.priceCategories = (Array.isArray(rawPriceCategories) ? rawPriceCategories : []).map((category) => {
        const rawPrices = category?.prices ?? category?.Prices ?? [];
        return {
            title: String(pickFirst(category, ['title', 'Title']) ?? ''),
            prices: (Array.isArray(rawPrices) ? rawPrices : []).map((price) => ({
                value: toNumber(pickFirst(price, ['value', 'Value'])),
                description: String(pickFirst(price, ['description', 'Description']) ?? ''),
            })),
        };
    });

    const rawMetas = event.metas ?? event.meta ?? [];
    form.metas = Array.isArray(rawMetas) ? rawMetas.map((meta) => ({ ...meta })) : [];
    coverPreview.value = event.cover || getCoverMetaValue(form.metas);
};

const loadEvent = async () => {
    if (!isEditing.value) return;

    loading.value = true;
    try {
        const response = await getEventAdmin(route.params.eventId);
        const event = normalizeEvent(response?.data?.event ?? response?.data ?? {});
        initialEvent.value = event;
        applyEvent(event);
    } catch {
        toast.add({
            severity: 'error',
            summary: 'Ошибка',
            detail: 'Не удалось загрузить мероприятие',
            life: 3500,
        });
        await router.push(returnTo.value);
    } finally {
        loading.value = false;
    }
};

const goBack = () => {
    router.push(returnTo.value);
};

const replaceCover = () => {
    coverDropzoneRef.value?.openFileDialog();
};

const onCoverSelected = async (files = []) => {
    const [file] = files;
    if (!file) return;

    if (!String(file.type || '').startsWith('image/')) {
        toast.add({
            severity: 'error',
            summary: 'Ошибка',
            detail: 'Для обложки нужно изображение',
            life: 3000,
        });
        return;
    }

    try {
        const dataUrl = await readImageAsDataUrl(file);
        if (!dataUrl.startsWith('data:image/')) throw new Error('Invalid image data');

        const coverMeta = form.metas.find(isCoverMeta);
        if (coverMeta) {
            coverMeta.value = dataUrl;
        } else {
            form.metas.push({ type: 'Label', value: dataUrl });
        }

        coverPreview.value = dataUrl;
    } catch {
        toast.add({
            severity: 'error',
            summary: 'Ошибка',
            detail: 'Не удалось загрузить обложку',
            life: 3000,
        });
    }
};

const removeCover = () => {
    const coverIndexes = form.metas
        .map((meta, index) => (isCoverMeta(meta) ? index : -1))
        .filter((index) => index >= 0)
        .sort((left, right) => right - left);

    coverIndexes.forEach((index) => {
        const [meta] = form.metas.splice(index, 1);
        if (isEditing.value && meta?.id) {
            removedCoverMetaIds.value = [...new Set([...removedCoverMetaIds.value, meta.id])];
        }
    });

    coverPreview.value = '';
};

const addLocation = () => {
    form.locations.push({ title: '', address: '', date: null });
};

const removeLocation = (index) => {
    form.locations.splice(index, 1);
};

const addLink = () => {
    form.links.push({ title: '', address: '' });
};

const removeLink = (index) => {
    form.links.splice(index, 1);
};

const addParticipantCategory = () => {
    form.participantCategories.push({
        title: '',
        startRegistrationTime: new Date(),
        endRegistrationTime: null,
        maxParticipants: null,
        lockingWhenMax: false,
    });
};

const removeParticipantCategory = (index) => {
    form.participantCategories.splice(index, 1);
};

const addPriceCategory = () => {
    form.priceCategories.push({ title: '', prices: [{ value: null, description: '' }] });
};

const removePriceCategory = (index) => {
    form.priceCategories.splice(index, 1);
};

const addPrice = (category) => {
    category.prices.push({ value: null, description: '' });
};

const removePrice = (category, index) => {
    category.prices.splice(index, 1);
};

const mapPriceCategories = () => form.priceCategories.map((category) => ({
    title: category.title,
    prices: category.prices.map((price) => ({
        value: toNumber(price.value),
        description: price.description || '',
    })),
}));

const buildPayload = (includePriceCategories = true) => ({
    title: form.title,
    description: form.description,
    level: form.level || null,
    statement: isEditing.value ? form.statement : 'Draft',
    startDateTime: toIso(form.startDateTime),
    endDateTime: toIso(form.endDateTime),
    qrCheckInIsActive: false,
    manualCheckInIsActive: false,
    tagsIds: form.tagsIds,
    locations: form.locations.map((location) => ({
        title: location.title || null,
        address: location.address,
        date: toIso(location.date),
    })),
    links: form.links.map((link) => ({
        title: link.title,
        address: link.address,
    })),
    participantCategories: form.participantCategories.map((category) => ({
        title: category.title,
        startRegistrationTime: toIso(category.startRegistrationTime),
        endRegistrationTime: toIso(category.endRegistrationTime),
        maxParticipants: category.maxParticipants,
        lockingWhenMax: category.lockingWhenMax,
    })),
    similarEventsIds: [],
    metas: form.metas,
    roles: [],
    priceCategories: includePriceCategories ? mapPriceCategories() : [],
});

const validate = () => {
    if (!form.title.trim()) return 'Укажите название мероприятия';
    if (!form.description.trim()) return 'Укажите описание мероприятия';
    if (!form.startDateTime || !form.endDateTime) return 'Укажите даты начала и окончания';
    if (form.startDateTime >= form.endDateTime) return 'Дата окончания должна быть позже начала';

    if (!isEditing.value) {
        for (const category of form.priceCategories) {
            if (!category.title.trim()) return 'Укажите название категории цен';

            for (const price of category.prices) {
                const value = toNumber(price.value);
                if (value === null) return 'Укажите стоимость для каждой цены';
                if (value < 0) return 'Стоимость не может быть отрицательной';
            }
        }
    }

    return '';
};

const openPreview = () => {
    previewEvent.value = normalizeEvent({
        ...buildPayload(true),
        id: 'preview',
        cover: coverPreview.value || getCoverMetaValue(form.metas),
        tags: tagPickerRef.value?.selectedTags ?? [],
        createdAt: new Date().toISOString(),
    });
    isPreviewVisible.value = true;
};

const save = async () => {
    validationError.value = validate();
    if (validationError.value || saving.value) {
        if (validationError.value) {
            activeTab.value = priceValidationError.value ? 'prices' : 'general';
        }
        return;
    }

    saving.value = true;

    try {
        const payload = buildPayload(!isEditing.value);

        if (isEditing.value) {
            payload.updateMask = [
                'title',
                'start_date_time',
                'end_date_time',
                'description',
                'level',
                'tags',
                'locations',
                'links',
                'participant_categories',
                'metas',
            ];

            if (canChangeStatus.value) {
                payload.updateMask.push('statement');
            }

            payload.removedMetasIds = [...removedCoverMetaIds.value];
            await updateEvent(route.params.eventId, payload);
        } else {
            await createEvent(payload);
        }

        toast.add({
            severity: 'success',
            summary: isEditing.value ? 'Мероприятие изменено' : 'Мероприятие создано',
            life: 2500,
        });
        router.push(returnTo.value);
    } catch {
        toast.add({
            severity: 'error',
            summary: 'Ошибка',
            detail: isEditing.value ? 'Не удалось сохранить мероприятие' : 'Не удалось создать мероприятие',
            life: 3500,
        });
    } finally {
        saving.value = false;
    }
};

onMounted(loadEvent);
</script>

<style scoped>
.event-editor-page {
    padding: 10px 0 2.5rem;
}

.content-wrapper {
    display: flex;
    flex-direction: column;
    gap: 1rem;
    padding: var(--app-page-padding-y) var(--app-page-padding-x) 1.5rem;
    color: var(--p-text-color);
}

.event-editor-titlebar {
    display: grid;
    grid-template-columns: auto minmax(0, 1fr) auto;
    align-items: center;
    gap: 1rem;
    padding: 1rem 1.25rem;
    border: 1px solid color-mix(in srgb, var(--p-primary-color) 15%, var(--p-grey-4));
    border-radius: 20px;
    background:
        radial-gradient(circle at top left, rgba(var(--p-blue-500-rgb), 0.12), transparent 38%),
        linear-gradient(135deg, var(--p-bg-color-1), var(--p-grey-7));
    box-shadow: 0 14px 34px rgba(15, 23, 42, 0.07);
}

.event-editor-back {
    flex-shrink: 0;
}

.event-editor-title-field {
    min-width: 0;
}

.event-title-input {
    width: 100%;
    padding: 0.25rem 0 0.55rem;
    color: var(--p-text-color);
    font-size: clamp(1.5rem, 1.25rem + 1vw, 2.15rem);
    font-weight: 750;
    letter-spacing: -0.025em;
    background: transparent;
    border: 0;
    border-bottom: 1px solid rgba(var(--p-blue-500-rgb), 0.24);
    border-radius: 0;
    box-shadow: none;
}

.event-title-input:focus,
.event-title-input:focus-visible {
    outline: none;
    border-bottom-color: var(--p-primary-color);
    box-shadow: none;
}

.event-title-input::placeholder {
    color: var(--p-text-muted-color, var(--p-grey-2));
    opacity: 0.75;
}

.event-title-input--invalid {
    border-bottom-color: var(--p-red-500);
}

.event-title-error {
    margin-top: 0.4rem;
}

.event-editor-actions {
    display: flex;
    justify-content: flex-end;
    gap: 0.6rem;
    flex-wrap: wrap;
}

.event-editor-tabs {
    overflow: hidden;
    border: 1px solid var(--p-content-border-color, var(--p-grey-5));
    border-radius: 18px;
    background: color-mix(in srgb, var(--p-bg-color-1) 94%, transparent);
    box-shadow: 0 12px 28px rgba(15, 23, 42, 0.05);
}

.event-editor-tabs :deep(.p-tabs),
.event-editor-tabs :deep(.p-tabpanels) {
    max-width: 100%;
}

.event-editor-tabs :deep(.p-tablist) {
    border-bottom: 1px solid var(--p-grey-5);
}

.event-editor-tabs :deep(.p-tablist-tab-list) {
    flex-wrap: nowrap;
    overflow-x: auto;
    scrollbar-width: thin;
}

.event-editor-tabs :deep(.p-tab) {
    white-space: nowrap;
    color: var(--p-text-muted-color, var(--p-grey-1));
    font-weight: 600;
}

.event-editor-tabs :deep(.p-tab[aria-selected='true']) {
    color: var(--p-primary-color);
}

.event-editor-tabs :deep(.p-tabpanels) {
    padding: 0;
}

.event-editor-tab-content {
    display: flex;
    flex-direction: column;
    gap: 1rem;
    padding: 1.25rem;
}

.event-editor-card {
    padding: 1.25rem;
    border: 1px solid var(--p-grey-5);
    border-radius: 18px;
    background: var(--p-bg-color-1);
}

.event-editor-loading {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 0.75rem;
    min-height: 220px;
    color: var(--p-text-muted-color, var(--p-grey-1));
}

.event-editor-form-grid {
    display: grid;
    grid-template-columns: repeat(12, minmax(0, 1fr));
    gap: 1rem;
}

.event-editor-span-4 {
    grid-column: span 4;
}

.event-editor-span-6 {
    grid-column: span 6;
}

.event-editor-span-8 {
    grid-column: span 8;
}

.event-editor-span-12 {
    grid-column: 1 / -1;
}

.event-editor-panel {
    display: flex;
    flex-direction: column;
    gap: 0.85rem;
    min-width: 0;
    padding: 1.15rem;
    border: 1px solid var(--p-content-border-color, var(--p-grey-5));
    border-radius: 16px;
    background: var(--p-bg-color-1);
}

.event-editor-panel-heading {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 0.75rem;
    flex-wrap: wrap;
}

.event-editor-panel h2 {
    margin: 0;
    color: var(--p-text-color);
    font-size: 1rem;
    font-weight: 700;
}

.event-editor-panel-heading > span {
    color: var(--p-text-muted-color, var(--p-grey-1));
    font-size: var(--app-font-sm);
}

.event-editor-field-stack {
    display: flex;
    flex-direction: column;
    gap: 0.85rem;
}

.event-editor-field {
    display: flex;
    flex-direction: column;
    gap: 0.4rem;
    min-width: 0;
}

.event-editor-field label {
    color: var(--p-text-color);
    font-size: var(--app-font-sm);
    font-weight: 600;
}

.event-editor-cover-preview {
    display: flex;
    flex-direction: column;
    gap: 0.6rem;
}

.event-editor-cover-preview-header {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 0.75rem;
    flex-wrap: wrap;
}

.event-editor-cover-preview-header > div:first-child {
    display: flex;
    flex-direction: column;
    gap: 0.15rem;
}

.event-editor-cover-preview-header strong {
    font-size: 0.95rem;
}

.event-editor-cover-preview-header span {
    color: var(--p-text-color);
    font-size: var(--app-font-sm);
    opacity: 0.7;
}

.event-editor-cover-preview-actions {
    display: flex;
    gap: 0.4rem;
    flex-wrap: wrap;
}

.event-editor-cover-frame {
    width: 100%;
    aspect-ratio: 16 / 9;
    overflow: hidden;
    border: 1px solid var(--p-grey-4);
    border-radius: 16px;
    background: linear-gradient(135deg, var(--p-grey-6), var(--p-grey-4));
}

.event-editor-cover-frame img {
    display: block;
    width: 100%;
    height: 100%;
    object-fit: cover;
}

.event-editor-row {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 0.75rem;
    align-items: end;
}

.event-editor-item {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr)) auto;
    gap: 0.6rem;
    align-items: center;
    padding: 0.65rem;
    border-radius: 12px;
    background: var(--p-grey-7);
}

.event-editor-item--links {
    grid-template-columns: repeat(2, minmax(0, 1fr)) auto;
}

.event-editor-category {
    display: flex;
    flex-direction: column;
    gap: 0.75rem;
    padding: 0.85rem;
    border-radius: 12px;
    background: var(--p-grey-7);
}

.event-editor-hint {
    margin: 0;
    color: var(--p-text-muted-color, var(--p-grey-1));
    font-size: var(--app-font-sm);
}

.event-editor-readonly-note {
    margin: 0;
    color: var(--p-text-muted-color, var(--p-grey-1));
    font-size: var(--app-font-sm);
}

.event-editor-price-category {
    display: flex;
    flex-direction: column;
    gap: 0.85rem;
    padding: 0.9rem;
    border: 1px solid var(--p-content-border-color, var(--p-grey-5));
    border-radius: 12px;
    background: var(--p-grey-7);
}

.event-editor-price-category h3 {
    margin: 0;
    color: var(--p-text-color);
    font-size: 0.95rem;
    font-weight: 700;
}

.event-editor-price-list {
    display: flex;
    flex-direction: column;
    gap: 0.65rem;
}

.event-editor-price-row {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(0, 1.5fr) auto;
    gap: 0.6rem;
    align-items: end;
    padding: 0.65rem;
    border-radius: 12px;
    background: var(--p-bg-color-1);
}

.event-editor-add-price {
    align-self: flex-start;
}

.event-editor-price-readonly-row {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: 1rem;
    padding: 0.6rem 0;
    border-bottom: 1px solid var(--p-content-border-color, var(--p-grey-5));
}

.event-editor-price-readonly-row:last-child {
    border-bottom: 0;
}

.event-editor-price-readonly-row span {
    color: var(--p-text-muted-color, var(--p-grey-1));
    font-size: var(--app-font-sm);
    text-align: right;
}

.event-editor-switch {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    min-height: 2.5rem;
    color: var(--p-text-color);
    font-size: var(--app-font-sm);
}

.event-editor-remove {
    align-self: flex-start;
}

.event-editor-empty-inline {
    margin: 0;
    padding: 0.85rem 1rem;
    border: 1px dashed var(--p-grey-4);
    border-radius: 12px;
    color: var(--p-text-muted-color, var(--p-grey-1));
    font-size: var(--app-font-sm);
}

.event-editor-empty {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 0.65rem;
    min-height: 260px;
    padding: 2rem;
    border: 1px dashed var(--p-grey-4);
    border-radius: 16px;
    background: var(--p-bg-color-1);
    text-align: center;
}

.event-editor-empty i {
    display: grid;
    place-items: center;
    width: 3rem;
    height: 3rem;
    border-radius: 999px;
    background: rgba(var(--p-primary-500-rgb), 0.12);
    color: var(--p-primary-color);
    font-size: 1.35rem;
}

.event-editor-empty h2 {
    margin: 0;
    font-size: 1.1rem;
}

.event-editor-empty p {
    max-width: 26rem;
    margin: 0;
    color: var(--p-text-muted-color, var(--p-grey-1));
}

.event-editor-error {
    margin: 0;
    color: var(--p-red-500);
    font-size: var(--app-font-sm);
}

.event-editor-form-error {
    padding: 0.85rem 1rem;
    border: 1px solid color-mix(in srgb, var(--p-red-500) 35%, transparent);
    border-radius: 12px;
    background: color-mix(in srgb, var(--p-red-500) 8%, transparent);
}

@media (max-width: 1200px) {
    .event-editor-span-4,
    .event-editor-span-8 {
        grid-column: 1 / -1;
    }
}

@media (max-width: 900px) {
    .event-editor-titlebar {
        grid-template-columns: auto minmax(0, 1fr);
    }

    .event-editor-actions {
        grid-column: 1 / -1;
        justify-content: stretch;
    }

    .event-editor-actions > * {
        flex: 1 1 auto;
    }

    .event-editor-span-6 {
        grid-column: 1 / -1;
    }
}

@media (max-width: 640px) {
    .event-editor-page {
        padding-top: 0;
    }

    .content-wrapper {
        padding-top: 10px;
    }

    .event-editor-titlebar {
        gap: 0.75rem;
        padding: 0.9rem;
    }

    .event-editor-tab-content {
        padding: 0.85rem;
    }

    .event-editor-panel {
        padding: 0.95rem;
    }

    .event-editor-row,
    .event-editor-item,
    .event-editor-item--links,
    .event-editor-price-row {
        grid-template-columns: minmax(0, 1fr);
    }

    .event-editor-empty {
        min-height: 200px;
        padding: 1.5rem 1rem;
    }
}
</style>

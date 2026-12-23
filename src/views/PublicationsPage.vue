<template>
    <Teleport to="#pub-header-actions" defer>
        <span class="pub-filter-wrap">
            <Button
                icon="pi pi-sliders-h"
                outlined
                severity="secondary"
                class="pub-filter-toggle"
                :aria-label="showFilters ? 'Скрыть фильтры' : 'Показать фильтры'"
                v-tooltip.bottom="'Фильтры'"
                @click="toggleFilters"
            />
            <span v-if="activeFilterCount" class="pub-filter-badge">{{ activeFilterCount }}</span>
        </span>

        <Button
            v-if="canCreate"
            label="Новая публикация"
            icon="pi pi-plus"
            @click="createVisible = true"
        />
    </Teleport>
                <Transition
                    name="pub-filters-expand"
                    @before-enter="onBeforeEnter"
                    @enter="onEnter"
                    @after-enter="onAfterEnter"
                    @leave="onLeave"
                    @after-leave="onAfterLeave"
                >
                    <div v-if="showFilters" class="pub-filters-collapse">
                        <form class="pub-filters" @submit.prevent="applyFilters">
                            <div class="pub-filters-head">
                                <span class="pub-filters-title"><i class="pi pi-sliders-h" aria-hidden="true"></i> Фильтры</span>
                                <Button
                                    label="Сбросить"
                                    icon="pi pi-filter-slash"
                                    text
                                    severity="secondary"
                                    size="small"
                                    :disabled="!hasActiveFilters"
                                    @click="resetFilters"
                                />
                            </div>

                            <div class="pub-filters-grid">
                            <div class="pub-field pub-field--type">
                                <span class="pub-field-label">Тип</span>
                                <div class="pub-filter-chip-row" role="group" aria-label="Тип публикации">
                                    <button
                                        type="button"
                                        class="pub-filter-chip pub-filter-chip--all"
                                        :class="{ active: !filters.publicationTypeId }"
                                        @click="filters.publicationTypeId = null"
                                    >
                                        Все
                                    </button>
                                    <button
                                        v-for="type in types"
                                        :key="type.id"
                                        type="button"
                                        class="pub-filter-chip"
                                        :class="{ active: Number(filters.publicationTypeId) === Number(type.id) }"
                                        @click="selectPublicationType(type.id)"
                                    >
                                        {{ type.title }}
                                    </button>
                                </div>
                            </div>

                            <div class="pub-field pub-field--status">
                                <span class="pub-field-label">Статус</span>
                                <div class="pub-filter-chip-row" role="group" aria-label="Статус публикации">
                                    <button
                                        type="button"
                                        class="pub-filter-chip pub-filter-chip--all"
                                        :class="{ active: !filters.statements.length }"
                                        @click="selectAllStatements"
                                    >
                                        Все
                                    </button>
                                    <button
                                        v-for="option in PUBLICATION_STATEMENT_OPTIONS"
                                        :key="option.value"
                                        type="button"
                                        class="pub-filter-chip"
                                        :class="[`pub-filter-chip--${option.severity}`, { active: isStatementActive(option.value) }]"
                                        @click="toggleStatement(option.value)"
                                    >
                                        <span v-if="option.severity !== 'secondary'" class="pub-filter-dot" aria-hidden="true"></span>
                                        {{ option.label }}
                                    </button>
                                </div>
                            </div>

                            <div class="pub-field pub-field--period">
                                <label for="pub-filter-period">Месяц и год</label>
                                <DatePicker
                                    id="pub-filter-period"
                                    :model-value="periodDate"
                                    view="month"
                                    dateFormat="MM yy"
                                    placeholder="Любой месяц"
                                    showIcon
                                    showClear
                                    :manualInput="false"
                                    @update:model-value="onPeriodChange"
                                />
                            </div>

                            <div class="pub-field pub-field--pages">
                                <span class="pub-field-label">Страниц</span>
                                <div class="pub-range">
                                    <InputNumber
                                        id="pub-filter-min-pages"
                                        v-model="filters.minPages"
                                        :min="0"
                                        :use-grouping="false"
                                        placeholder="От"
                                        aria-label="Страниц от"
                                    />
                                    <span class="pub-range-sep" aria-hidden="true">—</span>
                                    <InputNumber
                                        id="pub-filter-max-pages"
                                        v-model="filters.maxPages"
                                        :min="0"
                                        :use-grouping="false"
                                        placeholder="До"
                                        aria-label="Страниц до"
                                    />
                                </div>
                            </div>

                            <div class="pub-field pub-field--author">
                                <span class="pub-field-label">Автор</span>
                                <label class="pub-toggle">
                                    <Checkbox
                                        v-model="filters.onlyMine"
                                        binary
                                        :disabled="!canReadByRole"
                                    />
                                    <span>Только мои публикации</span>
                                </label>
                            </div>
                            </div>

                            <div class="pub-filter-actions">
                            <Button label="Применить" icon="pi pi-filter" type="submit" :loading="loading" />
                            </div>
                        </form>
                    </div>
                </Transition>

                <form class="pub-search pub-search--list" role="search" @submit.prevent="applySearch">
                    <i class="pi pi-search pub-search-icon" aria-hidden="true"></i>
                    <InputText
                        id="pub-filter-title"
                        :model-value="filters.title"
                        placeholder="Поиск по названию публикации"
                        aria-label="Поиск по названию публикации"
                        @update:model-value="onSearchInput"
                    />
                    <button
                        v-if="filters.title"
                        type="button"
                        class="pub-search-clear"
                        aria-label="Очистить поиск"
                        @click="clearSearch"
                    >
                        <i class="pi pi-times" aria-hidden="true"></i>
                    </button>
                </form>

                <PublicationsSkeleton v-if="loading" variant="rows" />

                <div v-else-if="error" class="pub-state">
                    <i class="pi pi-exclamation-circle"></i>
                    <strong>Не удалось загрузить публикации</strong>
                    <span>{{ error }}</span>
                    <Button label="Повторить" icon="pi pi-refresh" outlined @click="loadPublications" />
                </div>

                <div v-else-if="!items.length" class="pub-state">
                    <i class="pi pi-inbox"></i>
                    <strong>Публикаций пока нет</strong>
                    <span>Измените фильтры или создайте новую публикацию.</span>
                </div>

                <template v-else>
                    <div class="pub-row-list">
                        <article
                            v-for="item in items"
                            :key="item.id"
                            class="pub-row-card"
                            :class="`pub-row-card--${getPublicationStatementMeta(item.statement).severity}`"
                            role="button"
                            tabindex="0"
                            :aria-label="`Открыть публикацию № ${item.number}`"
                            @click="openPublication(item)"
                            @keydown.enter="openPublication(item)"
                            @keydown.space.prevent="openPublication(item)"
                        >
                            <div class="pub-row-main">
                                <div class="pub-row-top">
                                    <span class="pub-row-number">№ {{ item.number }}</span>
                                    <span class="pub-row-date">
                                        <i class="pi pi-clock" aria-hidden="true"></i>
                                        {{ formatDate(item.updatedAt) }}
                                    </span>
                                </div>
                                <h3 class="pub-row-title" :title="item.title">{{ item.title }}</h3>
                                <div class="pub-row-meta">
                                    <span v-if="item.authors?.length" class="pub-row-meta-item">
                                        <i class="pi pi-users" aria-hidden="true"></i>
                                        {{ formatAuthors(item.authors) }}
                                    </span>
                                    <span class="pub-row-meta-item">
                                        <i class="pi pi-file" aria-hidden="true"></i>
                                        {{ item.numberOfPages }} стр.
                                    </span>
                                    <span class="pub-row-meta-item">
                                        <i class="pi pi-calendar" aria-hidden="true"></i>
                                        {{ getMonthLabel(item.month) }}
                                    </span>
                                </div>
                                <div v-if="item.formatTypes?.length" class="pub-chip-list">
                                    <span v-for="format in item.formatTypes" :key="format.id" class="pub-chip">
                                        {{ getFormatTypeMeta(format.formatType).label }}
                                    </span>
                                </div>
                            </div>

                            <div class="pub-row-status">
                                <Tag
                                    :value="getPublicationStatementMeta(item.statement).label"
                                    :severity="getPublicationStatementMeta(item.statement).severity"
                                    rounded
                                />
                            </div>

                            <i class="pi pi-angle-right pub-row-chevron" aria-hidden="true"></i>
                        </article>
                    </div>

                    <PublicationsPagination
                        :page="pagination.page"
                        :page-size="pagination.pageSize"
                        :count-pages="pagination.countPages"
                        :count-entities="pagination.countEntities"
                        :shown="items.length"
                        @change-page="goToPage"
                        @change-page-size="changePageSize"
                    />
                </template>

        <Dialog
            v-model:visible="detailsVisible"
            class="pub-modal pub-details-dialog"
            modal
            draggable="false"
            header="Публикация"
            :style="{ width: '100%', maxWidth: '1100px' }"
            @hide="selectedPublicationId = ''"
        >
            <PublicationDetailsPanel
                v-if="selectedPublicationId"
                :publication-id="selectedPublicationId"
                @changed="loadPublications()"
            />
        </Dialog>

        <PublicationFormDialog v-model:visible="createVisible" @saved="handleCreated" />
</template>

<script setup>
import { computed, onBeforeUnmount, onMounted, reactive, ref } from 'vue';
import { useToast } from 'primevue/usetoast';
import { getPublications, getPublicationTypes } from '@/api/publications.js';
import { usePermissionStore } from '@/stores/permissions.js';
import { useHeightTransition } from '@/composables/useHeightTransition.js';
import { getCurrentUser } from '@/utils/currentUser.js';
import { getApiErrorMessage } from '@/utils/apiErrors.js';
import {
    canCreatePublication,
    canReadAcademicDepartments,
    canReadInstitutes as canReadInstitutesPermission,
    canReadPublicationsByRole,
    canReadReviewDepartments,
} from '@/utils/publicationsPermissions.js';
import {
    PUBLICATION_STATEMENT_OPTIONS,
    getAuthorDisplayName,
    getFormatTypeMeta,
    getMonthLabel,
    getPublicationStatementMeta,
} from '@/utils/publicationStatements.js';
import PublicationFormDialog from '@/components/Publications/PublicationFormDialog.vue';
import PublicationDetailsPanel from '@/components/Publications/PublicationDetailsPanel.vue';
import PublicationsSkeleton from '@/components/Publications/PublicationsSkeleton.vue';
import PublicationsPagination from '@/components/Publications/PublicationsPagination.vue';
import '@/components/Publications/publications.css';

const toast = useToast();
const permissionStore = usePermissionStore();

const items = ref([]);
const types = ref([]);
const pagination = reactive({ page: 1, pageSize: 12, countPages: 0, countEntities: 0 });
const loading = ref(true);
const error = ref('');
const createVisible = ref(false);
const detailsVisible = ref(false);
const selectedPublicationId = ref('');
const currentUserId = ref('');

const filters = reactive({
    title: '',
    publicationTypeId: null,
    statements: [],
    month: null,
    year: '',
    minPages: null,
    maxPages: null,
    onlyMine: false,
});

const showFilters = ref(false);
const periodDate = ref(null);
let searchTimer = null;
const { onBeforeEnter, onEnter, onAfterEnter, onLeave, onAfterLeave } = useHeightTransition();

const hasActiveFilters = computed(() => Boolean(
    filters.title.trim()
    || filters.publicationTypeId
    || filters.statements.length
    || filters.month
    || (filters.year !== '' && filters.year !== null)
    || (filters.minPages !== null && filters.minPages !== undefined)
    || (filters.maxPages !== null && filters.maxPages !== undefined)
    || filters.onlyMine
));

const activeFilterCount = computed(() => {
    let count = 0;
    if (filters.title.trim()) count += 1;
    if (filters.publicationTypeId) count += 1;
    if (filters.statements.length) count += 1;
    if (filters.month || (filters.year !== '' && filters.year !== null)) count += 1;
    if ((filters.minPages !== null && filters.minPages !== undefined)
        || (filters.maxPages !== null && filters.maxPages !== undefined)) count += 1;
    if (filters.onlyMine) count += 1;
    return count;
});

const toggleFilters = () => {
    showFilters.value = !showFilters.value;
};

const selectPublicationType = (id) => {
    filters.publicationTypeId = Number(filters.publicationTypeId) === Number(id) ? null : id;
};

const onPeriodChange = (date) => {
    periodDate.value = date || null;
    if (date instanceof Date && !Number.isNaN(date.getTime())) {
        filters.month = date.getMonth() + 1;
        filters.year = date.getFullYear();
    } else {
        filters.month = null;
        filters.year = '';
    }
};

const applySearch = () => {
    if (searchTimer) {
        clearTimeout(searchTimer);
        searchTimer = null;
    }
    applyFilters();
};

const onSearchInput = (value) => {
    filters.title = value || '';
    if (searchTimer) clearTimeout(searchTimer);
    searchTimer = setTimeout(() => {
        searchTimer = null;
        applyFilters();
    }, 400);
};

const clearSearch = () => {
    if (searchTimer) {
        clearTimeout(searchTimer);
        searchTimer = null;
    }
    filters.title = '';
    applyFilters();
};

onBeforeUnmount(() => {
    if (searchTimer) clearTimeout(searchTimer);
});

const isStatementActive = (value) => filters.statements.includes(value);

const toggleStatement = (value) => {
    filters.statements = filters.statements.includes(value)
        ? filters.statements.filter((item) => item !== value)
        : [...filters.statements, value];
};

const selectAllStatements = () => {
    filters.statements = [];
};


const canCreate = computed(() => canCreatePublication(permissionStore));
const canReadByRole = computed(() => canReadPublicationsByRole(permissionStore));
const canReadInstitutes = computed(() => canReadInstitutesPermission(permissionStore));
const canReadDepartments = computed(() => canReadAcademicDepartments(permissionStore));
const canReadReview = computed(() => canReadReviewDepartments(permissionStore));

const buildFilters = () => {
    const result = {};

    if (filters.title.trim()) result.Title = filters.title.trim();
    if (filters.publicationTypeId) result.PublicationTypeId = filters.publicationTypeId;
    if (filters.statements.length) result.Statements = [...filters.statements];
    if (filters.month) result.Month = filters.month;
    if (filters.year !== '' && filters.year !== null) result.Year = Number(filters.year);
    if (filters.minPages !== null && filters.minPages !== undefined) {
        result.MinNumberOfPages = Number(filters.minPages);
    }
    if (filters.maxPages !== null && filters.maxPages !== undefined) {
        result.MaxNumberOfPages = Number(filters.maxPages);
    }
    if (filters.onlyMine && currentUserId.value) result.AuthorUserId = currentUserId.value;

    return result;
};

const loadPublications = async (page = pagination.page) => {
    loading.value = true;
    error.value = '';

    try {
        const { data } = await getPublications({
            page,
            pageSize: pagination.pageSize,
            filters: buildFilters(),
        });

        items.value = data.items;
        Object.assign(pagination, data.pagination);
        if (!pagination.countPages) pagination.countPages = 0;
    } catch (loadError) {
        error.value = getApiErrorMessage(loadError, 'Проверьте соединение и попробуйте ещё раз');
        items.value = [];
    } finally {
        loading.value = false;
    }
};

const applyFilters = () => {
    pagination.page = 1;
    loadPublications(1);
};

const resetFilters = () => {
    if (searchTimer) {
        clearTimeout(searchTimer);
        searchTimer = null;
    }
    filters.title = '';
    filters.publicationTypeId = null;
    filters.statements = [];
    periodDate.value = null;
    filters.month = null;
    filters.year = '';
    filters.minPages = null;
    filters.maxPages = null;
    filters.onlyMine = !canReadByRole.value;
    applyFilters();
};

const goToPage = (page) => {
    if (page < 1 || page > pagination.countPages) return;
    pagination.page = page;
    loadPublications(page);
};

const changePageSize = (pageSize) => {
    if (pagination.pageSize === pageSize) return;
    pagination.pageSize = pageSize;
    pagination.page = 1;
    loadPublications(1);
};

const openPublication = (item) => {
    selectedPublicationId.value = item.id;
    detailsVisible.value = true;
};

const handleCreated = (publication) => {
    toast.add({ severity: 'success', summary: 'Публикация создана', life: 2500 });
    loadPublications();
    if (publication?.id) {
        selectedPublicationId.value = publication.id;
        detailsVisible.value = true;
    }
};

const formatAuthors = (authors = []) => (
    authors.length
        ? authors.map((author) => getAuthorDisplayName(author)).join(', ')
        : '—'
);

const formatDate = (value) => {
    if (!value) return '—';
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return '—';
    return date.toLocaleDateString('ru-RU');
};

onMounted(async () => {
    try {
        const [user, typesResponse] = await Promise.all([
            getCurrentUser(),
            getPublicationTypes({ page: 1, pageSize: 200 }),
        ]);
        currentUserId.value = user?.id || '';
        types.value = typesResponse.data.items;
    } catch (loadError) {
        console.debug('Не удалось загрузить справочники публикаций:', loadError);
    }

    filters.onlyMine = !canReadByRole.value && Boolean(currentUserId.value);
    loadPublications(1);
});
</script>

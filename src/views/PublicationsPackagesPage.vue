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
                            <div class="pub-field pub-field--year">
                                <label for="pkg-filter-year">Год</label>
                                <DatePicker
                                    id="pkg-filter-year"
                                    :model-value="yearDate"
                                    view="year"
                                    dateFormat="yy"
                                    placeholder="Любой год"
                                    showIcon
                                    showClear
                                    :manualInput="false"
                                    @update:model-value="onYearChange"
                                />
                            </div>

                            <div v-if="canReadInstitutes" class="pub-field pub-field--institute">
                                <label for="pkg-filter-institute">Институт</label>
                                <Select
                                    id="pkg-filter-institute"
                                    v-model="filters.instituteId"
                                    :options="institutes"
                                    option-label="title"
                                    option-value="id"
                                    filter
                                    show-clear
                                    placeholder="Все институты"
                                />
                            </div>

                            <div class="pub-field pub-field--full">
                                <span class="pub-field-label">Статус</span>
                                <div class="pub-filter-chip-row" role="group" aria-label="Статус пакета">
                                    <button
                                        type="button"
                                        class="pub-filter-chip pub-filter-chip--all"
                                        :class="{ active: !filters.statements.length }"
                                        @click="selectAllStatements"
                                    >
                                        Все
                                    </button>
                                    <button
                                        v-for="option in PACKAGE_STATEMENT_OPTIONS"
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
                        id="pkg-filter-title"
                        :model-value="filters.title"
                        placeholder="Поиск по названию пакета"
                        aria-label="Поиск по названию пакета"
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

                <PublicationsSkeleton v-if="loading" variant="packages" />

                <div v-else-if="error" class="pub-state">
                    <i class="pi pi-exclamation-circle"></i>
                    <strong>Не удалось загрузить пакеты</strong>
                    <span>{{ error }}</span>
                    <Button label="Повторить" icon="pi pi-refresh" outlined @click="loadPackages" />
                </div>

                <div v-else-if="!items.length" class="pub-state">
                    <i class="pi pi-box"></i>
                    <strong>Пакетов не найдено</strong>
                    <span>Измените фильтры и попробуйте снова.</span>
                </div>

                <div v-else class="pub-card-list">
                    <article
                        v-for="pkg in items"
                        :key="pkg.id"
                        class="pub-card pub-card--clickable pub-entity-card"
                        :class="`pub-card--${getPackageStatementMeta(pkg.statement).severity}`"
                        role="button"
                        tabindex="0"
                        :aria-label="`Открыть пакет «${pkg.title}»`"
                        @click="selected = pkg"
                        @keydown.enter="selected = pkg"
                        @keydown.space.prevent="selected = pkg"
                    >
                        <span class="pub-entity-icon" aria-hidden="true">
                            <i class="pi pi-box"></i>
                        </span>

                        <div class="pub-entity-body">
                            <div class="pub-card-head">
                                <h2 class="pub-card-title">{{ pkg.title }}</h2>
                                <Tag
                                    :value="getPackageStatementMeta(pkg.statement).label"
                                    :severity="getPackageStatementMeta(pkg.statement).severity"
                                    rounded
                                />
                            </div>

                            <div class="pub-meta">
                                <span><strong>Год:</strong> {{ pkg.year }}</span>
                                <span><strong>Создан:</strong> {{ formatDate(pkg.createdAt) }}</span>
                                <span><strong>Обновлён:</strong> {{ formatDate(pkg.updatedAt) }}</span>
                                <span v-if="pkg.closedAt"><strong>Закрыт:</strong> {{ formatDate(pkg.closedAt) }}</span>
                            </div>

                            <div class="pub-chip-list">
                                <span class="pub-chip">
                                    Кафедральных пакетов: {{ pkg.packages?.length || 0 }}
                                </span>
                                <span v-if="canViewDetails" class="pub-chip">
                                    Проверок: {{ pkg.packageReviews?.length || 0 }}
                                </span>
                            </div>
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
        <Dialog
            class="pub-modal"
            :visible="!!selected"
            modal
            draggable="false"
            :header="selected?.title || 'Пакет'"
            :style="{ width: '100%', maxWidth: '760px' }"
            @update:visible="(value) => { if (!value) selected = null }"
        >
            <div v-if="selected" class="pub-dialog-body">
                <section class="pub-modal-section">
                    <div class="pub-modal-section-head">
                        <span class="pub-modal-section-icon" aria-hidden="true">
                            <i class="pi pi-box"></i>
                        </span>
                        <h3>Пакеты кафедр</h3>
                        <span class="pub-modal-count">{{ selected.packages?.length || 0 }}</span>
                    </div>

                    <div v-if="!selected.packages?.length" class="pub-modal-empty">
                        <i class="pi pi-inbox" aria-hidden="true"></i>
                        Вложенных пакетов кафедр нет.
                    </div>

                    <div v-else class="pub-modal-list">
                        <article
                            v-for="deptPkg in selected.packages"
                            :key="deptPkg.id"
                            class="pub-modal-card"
                        >
                            <div class="pub-modal-card-head">
                                <h4 class="pub-modal-card-title">{{ deptPkg.title }}</h4>
                            </div>

                            <div class="pub-modal-meta">
                                <span><strong>Создан:</strong> {{ formatDate(deptPkg.createdAt) }}</span>
                                <span><strong>Закрыт:</strong> {{ formatDate(deptPkg.closedAt) }}</span>
                            </div>

                            <div v-if="canViewDetails && deptPkg.files?.length" class="pub-modal-sublist">
                                <div class="pub-modal-sublabel">Файлы</div>
                                <div
                                    v-for="file in deptPkg.files"
                                    :key="file.id"
                                    class="pub-list-item pub-modal-list-item"
                                >
                                    <span class="pub-list-icon" aria-hidden="true">
                                        <i class="pi pi-file"></i>
                                    </span>
                                    <div class="pub-list-item-main">
                                        <span class="pub-list-item-title">{{ file.title }}</span>
                                        <span class="pub-list-item-sub">{{ formatDate(file.createdAt) }}</span>
                                    </div>
                                </div>
                            </div>
                        </article>
                    </div>
                </section>

                <template v-if="canViewDetails">
                    <section class="pub-modal-section">
                        <div class="pub-modal-section-head">
                            <span class="pub-modal-section-icon" aria-hidden="true">
                                <i class="pi pi-verified"></i>
                            </span>
                            <h3>Проверки пакета</h3>
                            <span class="pub-modal-count">{{ selected.packageReviews?.length || 0 }}</span>
                        </div>

                        <div v-if="!selected.packageReviews?.length" class="pub-modal-empty">
                            <i class="pi pi-inbox" aria-hidden="true"></i>
                            Проверок пока нет.
                        </div>

                        <div v-else class="pub-modal-list">
                            <article
                                v-for="review in selected.packageReviews"
                                :key="review.id"
                                class="pub-modal-card"
                            >
                                <div class="pub-modal-card-head">
                                    <h4 class="pub-modal-card-title">
                                        {{ review.reviewDepartment?.title || 'Проверяющая кафедра' }}
                                    </h4>
                                    <Tag
                                        :value="review.isApproved ? 'Согласовано' : 'Есть замечания'"
                                        :severity="review.isApproved ? 'success' : 'danger'"
                                        rounded
                                    />
                                </div>
                                <div class="pub-modal-review-text">
                                    {{ review.comment || 'Без комментария' }}
                                </div>
                                <div class="pub-modal-meta">
                                    <span>
                                        <i class="pi pi-clock" aria-hidden="true"></i>
                                        {{ formatDateTime(review.updatedAt || review.createdAt) }}
                                    </span>
                                </div>
                            </article>
                        </div>
                    </section>

                    <section class="pub-modal-section">
                        <div class="pub-modal-section-head">
                            <span class="pub-modal-section-icon" aria-hidden="true">
                                <i class="pi pi-paperclip"></i>
                            </span>
                            <h3>Файлы пакета</h3>
                            <span class="pub-modal-count">{{ selected.files?.length || 0 }}</span>
                        </div>

                        <div v-if="!selected.files?.length" class="pub-modal-empty">
                            <i class="pi pi-inbox" aria-hidden="true"></i>
                            Файлы не прикреплены.
                        </div>

                        <div v-else class="pub-modal-list">
                            <div
                                v-for="file in selected.files"
                                :key="file.id"
                                class="pub-list-item pub-modal-list-item"
                            >
                                <span class="pub-list-icon" aria-hidden="true">
                                    <i class="pi pi-file"></i>
                                </span>
                                <div class="pub-list-item-main">
                                    <span class="pub-list-item-title">{{ file.title }}</span>
                                    <span class="pub-list-item-sub">{{ formatDate(file.createdAt) }}</span>
                                </div>
                            </div>
                        </div>
                    </section>
                </template>
            </div>
        </Dialog>
</template>

<script setup>
import { computed, onBeforeUnmount, onMounted, reactive, ref } from 'vue';
import { getPublicationInstitutes, getPublicationPackages } from '@/api/publications.js';
import { usePermissionStore } from '@/stores/permissions.js';
import { useHeightTransition } from '@/composables/useHeightTransition.js';
import { getApiErrorMessage } from '@/utils/apiErrors.js';
import {
    canReadAcademicDepartments,
    canReadInstitutes,
    canReadReviewDepartments,
    canViewPackageDetails,
} from '@/utils/publicationsPermissions.js';
import {
    PACKAGE_STATEMENT_OPTIONS,
    getPackageStatementMeta,
} from '@/utils/publicationStatements.js';
import PublicationsSkeleton from '@/components/Publications/PublicationsSkeleton.vue';
import PublicationsPagination from '@/components/Publications/PublicationsPagination.vue';
import '@/components/Publications/publications.css';

const permissionStore = usePermissionStore();

const items = ref([]);
const institutes = ref([]);
const selected = ref(null);
const pagination = reactive({ page: 1, pageSize: 12, countPages: 0, countEntities: 0 });
const loading = ref(true);
const error = ref('');

const filters = reactive({
    title: '',
    year: '',
    statements: [],
    instituteId: null,
});

const showFilters = ref(false);
const yearDate = ref(null);
let searchTimer = null;
const { onBeforeEnter, onEnter, onAfterEnter, onLeave, onAfterLeave } = useHeightTransition();

const hasActiveFilters = computed(() => Boolean(
    filters.title.trim()
    || (filters.year !== '' && filters.year !== null)
    || filters.statements.length
    || filters.instituteId
));

const activeFilterCount = computed(() => {
    let count = 0;
    if (filters.title.trim()) count += 1;
    if (filters.year !== '' && filters.year !== null) count += 1;
    if (filters.statements.length) count += 1;
    if (filters.instituteId) count += 1;
    return count;
});

const toggleFilters = () => {
    showFilters.value = !showFilters.value;
};

const onYearChange = (date) => {
    yearDate.value = date || null;
    filters.year = date instanceof Date && !Number.isNaN(date.getTime()) ? date.getFullYear() : '';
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


const canReadInstitutesFlag = computed(() => canReadInstitutes(permissionStore));
const canReadDepartments = computed(() => canReadAcademicDepartments(permissionStore));
const canReadReview = computed(() => canReadReviewDepartments(permissionStore));
const canViewDetails = computed(() => canViewPackageDetails(permissionStore));
const canReadInstitutesValue = canReadInstitutesFlag;

const buildIncludes = () => {
    const includes = {
        PackagesIncludes: {
            Pagination: { Page: 1, PageSize: 100 },
            ...(canViewDetails.value
                ? { Includes: { FilesIncludes: { Pagination: { Page: 1, PageSize: 100 } } } }
                : {}),
        },
    };

    if (canViewDetails.value) {
        includes.PackageReviewsIncludes = { Pagination: { Page: 1, PageSize: 100 } };
        includes.FilesIncludes = { Pagination: { Page: 1, PageSize: 100 } };
    }

    return includes;
};

const buildFilters = () => {
    const result = {};

    if (filters.title.trim()) result.Title = filters.title.trim();
    if (filters.year !== '' && filters.year !== null) result.Year = Number(filters.year);
    if (filters.statements.length) result.Statements = [...filters.statements];
    if (filters.instituteId) result.InstituteId = filters.instituteId;

    return result;
};

const loadPackages = async (page = pagination.page) => {
    loading.value = true;
    error.value = '';

    try {
        const { data } = await getPublicationPackages({
            page,
            pageSize: pagination.pageSize,
            filters: buildFilters(),
            includes: buildIncludes(),
        });

        items.value = data.items;
        Object.assign(pagination, data.pagination);
    } catch (loadError) {
        error.value = getApiErrorMessage(loadError, 'Проверьте соединение и попробуйте ещё раз');
        items.value = [];
    } finally {
        loading.value = false;
    }
};

const applyFilters = () => {
    selected.value = null;
    pagination.page = 1;
    loadPackages(1);
};

const resetFilters = () => {
    if (searchTimer) {
        clearTimeout(searchTimer);
        searchTimer = null;
    }
    filters.title = '';
    yearDate.value = null;
    filters.year = '';
    filters.statements = [];
    filters.instituteId = null;
    applyFilters();
};

const goToPage = (page) => {
    if (page < 1 || page > pagination.countPages) return;
    selected.value = null;
    pagination.page = page;
    loadPackages(page);
};

const changePageSize = (pageSize) => {
    if (pagination.pageSize === pageSize) return;
    pagination.pageSize = pageSize;
    pagination.page = 1;
    selected.value = null;
    loadPackages(1);
};

const formatDate = (value) => {
    if (!value) return '—';
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return '—';
    return date.toLocaleDateString('ru-RU');
};

const formatDateTime = (value) => {
    if (!value) return '—';
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return '—';
    return date.toLocaleString('ru-RU');
};

onMounted(async () => {
    if (canReadInstitutesFlag.value) {
        try {
            const { data } = await getPublicationInstitutes({ page: 1, pageSize: 200 });
            institutes.value = data.items;
        } catch (loadError) {
            console.debug('Не удалось загрузить институты:', loadError);
        }
    }

    loadPackages(1);
});
</script>

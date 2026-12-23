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
                            <div class="pub-field">
                                <label for="inst-filter-title">Название института</label>
                                <InputText id="inst-filter-title" v-model="filters.title" placeholder="Поиск по названию" />
                            </div>
                            </div>

                            <div class="pub-filter-actions">
                            <Button label="Применить" icon="pi pi-filter" type="submit" :loading="loading" />
                            </div>
                        </form>
                    </div>
                </Transition>

                <PublicationsSkeleton v-if="loading" variant="entities" />

                <div v-else-if="error" class="pub-state">
                    <i class="pi pi-exclamation-circle"></i>
                    <strong>Не удалось загрузить институты</strong>
                    <span>{{ error }}</span>
                    <Button label="Повторить" icon="pi pi-refresh" outlined @click="loadInstitutes" />
                </div>

                <div v-else-if="!items.length" class="pub-state">
                    <i class="pi pi-building"></i>
                    <strong>Институты не найдены</strong>
                    <span>Измените фильтры и попробуйте снова.</span>
                </div>

                <div v-else class="pub-card-list">
                    <article
                        v-for="institute in items"
                        :key="institute.id"
                        class="pub-card pub-card--clickable pub-entity-card"
                        role="button"
                        tabindex="0"
                        :aria-label="`Открыть институт «${institute.title}»`"
                        @click="selected = institute"
                        @keydown.enter="selected = institute"
                        @keydown.space.prevent="selected = institute"
                    >
                        <span class="pub-entity-icon" aria-hidden="true">
                            <i class="pi pi-building"></i>
                        </span>

                        <div class="pub-entity-body">
                            <div class="pub-card-head">
                                <h2 class="pub-card-title">{{ institute.title }}</h2>
                                <div class="pub-chip-list">
                                    <span class="pub-chip">Кафедр: {{ institute.academicDepartments?.length || 0 }}</span>
                                    <span class="pub-chip">Пакетов: {{ institute.packages?.length || 0 }}</span>
                                    <span class="pub-chip">Проверяющих: {{ institute.reviewDepartments?.length || 0 }}</span>
                                </div>
                            </div>

                            <div v-if="institute.directorId" class="pub-meta">
                                <span><strong>ID директора:</strong> {{ institute.directorId }}</span>
                            </div>

                            <div class="pub-entity-hint">Кафедры, пакеты и проверяющие подразделения</div>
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
            :header="selected?.title || 'Институт'"
            :style="{ width: '100%', maxWidth: '860px' }"
            @update:visible="(value) => { if (!value) selected = null }"
        >
            <div v-if="selected" class="pub-dialog-body">
                <section class="pub-modal-section">
                    <div class="pub-modal-section-head">
                        <span class="pub-modal-section-icon" aria-hidden="true">
                            <i class="pi pi-sitemap"></i>
                        </span>
                        <h3>Кафедры</h3>
                        <span class="pub-modal-count">{{ selected.academicDepartments?.length || 0 }}</span>
                    </div>

                    <div v-if="!selected.academicDepartments?.length" class="pub-modal-empty">
                        <i class="pi pi-inbox" aria-hidden="true"></i>
                        Кафедры не указаны.
                    </div>

                    <div v-else class="pub-modal-list">
                        <article
                            v-for="department in selected.academicDepartments"
                            :key="department.id"
                            class="pub-modal-card"
                        >
                            <div class="pub-modal-card-head">
                                <h4 class="pub-modal-card-title">{{ department.title }}</h4>
                            </div>

                            <div v-if="department.headOfDepartmentId" class="pub-modal-meta">
                                <span><strong>ID заведующего:</strong> {{ department.headOfDepartmentId }}</span>
                            </div>

                            <div v-if="department.packages?.length" class="pub-modal-sublist">
                                <div class="pub-modal-sublabel">Пакеты кафедры</div>
                                <article
                                    v-for="pkg in department.packages"
                                    :key="pkg.id"
                                    class="pub-modal-card pub-modal-card--nested"
                                >
                                    <div class="pub-modal-card-head">
                                        <h4 class="pub-modal-card-title">{{ pkg.title }}</h4>
                                    </div>

                                    <div class="pub-modal-meta">
                                        <span><strong>Создан:</strong> {{ formatDate(pkg.createdAt) }}</span>
                                        <span><strong>Закрыт:</strong> {{ formatDate(pkg.closedAt) }}</span>
                                    </div>

                                    <div v-if="pkg.files?.length" class="pub-modal-sublist">
                                        <div class="pub-modal-sublabel">Файлы</div>
                                        <div
                                            v-for="file in pkg.files"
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
                        </article>
                    </div>
                </section>

                <section class="pub-modal-section">
                    <div class="pub-modal-section-head">
                        <span class="pub-modal-section-icon" aria-hidden="true">
                            <i class="pi pi-box"></i>
                        </span>
                        <h3>Пакеты института</h3>
                        <span class="pub-modal-count">{{ selected.packages?.length || 0 }}</span>
                    </div>

                    <div v-if="!selected.packages?.length" class="pub-modal-empty">
                        <i class="pi pi-inbox" aria-hidden="true"></i>
                        Пакетов пока нет.
                    </div>

                    <div v-else class="pub-modal-list">
                        <article
                            v-for="pkg in selected.packages"
                            :key="pkg.id"
                            class="pub-modal-card"
                        >
                            <div class="pub-modal-card-head">
                                <h4 class="pub-modal-card-title">{{ pkg.title }}</h4>
                                <Tag
                                    :value="getPackageStatementMeta(pkg.statement).label"
                                    :severity="getPackageStatementMeta(pkg.statement).severity"
                                    rounded
                                />
                            </div>

                            <div class="pub-modal-meta">
                                <span><strong>Год:</strong> {{ pkg.year }}</span>
                                <span><strong>Создан:</strong> {{ formatDate(pkg.createdAt) }}</span>
                                <span><strong>Закрыт:</strong> {{ formatDate(pkg.closedAt) }}</span>
                            </div>

                            <div v-if="canViewDetails && pkg.packageReviews?.length" class="pub-modal-sublist">
                                <div class="pub-modal-sublabel">Проверки</div>
                                <div
                                    v-for="review in pkg.packageReviews"
                                    :key="review.id"
                                    class="pub-list-item pub-modal-list-item"
                                >
                                    <span class="pub-list-icon" aria-hidden="true">
                                        <i class="pi pi-verified"></i>
                                    </span>
                                    <div class="pub-list-item-main">
                                        <span class="pub-list-item-title">
                                            {{ review.comment || 'Без комментария' }}
                                        </span>
                                        <span class="pub-list-item-sub">
                                            {{ formatDateTime(review.updatedAt || review.createdAt) }}
                                        </span>
                                    </div>
                                    <Tag
                                        :value="review.isApproved ? 'Согласовано' : 'Есть замечания'"
                                        :severity="review.isApproved ? 'success' : 'danger'"
                                        rounded
                                    />
                                </div>
                            </div>

                            <div v-if="canViewDetails && pkg.files?.length" class="pub-modal-sublist">
                                <div class="pub-modal-sublabel">Файлы</div>
                                <div
                                    v-for="file in pkg.files"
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

                <section class="pub-modal-section">
                    <div class="pub-modal-section-head">
                        <span class="pub-modal-section-icon" aria-hidden="true">
                            <i class="pi pi-check-square"></i>
                        </span>
                        <h3>Проверяющие подразделения</h3>
                        <span class="pub-modal-count">{{ selected.reviewDepartments?.length || 0 }}</span>
                    </div>

                    <div v-if="!selected.reviewDepartments?.length" class="pub-modal-empty">
                        <i class="pi pi-inbox" aria-hidden="true"></i>
                        Проверяющие подразделения не указаны.
                    </div>

                    <div v-else class="pub-modal-list">
                        <article
                            v-for="reviewDept in selected.reviewDepartments"
                            :key="reviewDept.id"
                            class="pub-modal-card"
                        >
                            <div class="pub-modal-card-head">
                                <h4 class="pub-modal-card-title">{{ reviewDept.title }}</h4>
                            </div>

                            <div v-if="reviewDept.employees?.length" class="pub-modal-sublist">
                                <div
                                    v-for="employee in reviewDept.employees"
                                    :key="employee.id"
                                    class="pub-list-item pub-modal-list-item"
                                >
                                    <span class="pub-list-icon" aria-hidden="true">
                                        <i class="pi pi-user"></i>
                                    </span>
                                    <div class="pub-list-item-main">
                                        <span class="pub-list-item-title">
                                            {{ employee.jobPosition || 'Сотрудник' }}
                                        </span>
                                        <span class="pub-list-item-sub">{{ employee.userId }}</span>
                                    </div>
                                </div>
                            </div>
                            <div v-else class="pub-modal-empty pub-modal-empty--compact">
                                <i class="pi pi-users" aria-hidden="true"></i>
                                Сотрудники не указаны.
                            </div>
                        </article>
                    </div>
                </section>
            </div>
        </Dialog>
</template>

<script setup>
import { computed, onMounted, reactive, ref } from 'vue';
import { getPublicationInstitutes } from '@/api/publications.js';
import { usePermissionStore } from '@/stores/permissions.js';
import { useHeightTransition } from '@/composables/useHeightTransition.js';
import { getApiErrorMessage } from '@/utils/apiErrors.js';
import {
    canReadAcademicDepartments,
    canReadReviewDepartments,
    canViewPackageDetails,
} from '@/utils/publicationsPermissions.js';
import { getPackageStatementMeta } from '@/utils/publicationStatements.js';
import PublicationsSkeleton from '@/components/Publications/PublicationsSkeleton.vue';
import PublicationsPagination from '@/components/Publications/PublicationsPagination.vue';
import '@/components/Publications/publications.css';

const permissionStore = usePermissionStore();

const items = ref([]);
const selected = ref(null);
const pagination = reactive({ page: 1, pageSize: 12, countPages: 0, countEntities: 0 });
const loading = ref(true);
const error = ref('');
const filters = reactive({ title: '' });

const showFilters = ref(false);
const { onBeforeEnter, onEnter, onAfterEnter, onLeave, onAfterLeave } = useHeightTransition();

const hasActiveFilters = computed(() => Boolean(filters.title.trim()));
const activeFilterCount = computed(() => (filters.title.trim() ? 1 : 0));

const toggleFilters = () => {
    showFilters.value = !showFilters.value;
};


const canReadDepartments = computed(() => canReadAcademicDepartments(permissionStore));
const canReadReview = computed(() => canReadReviewDepartments(permissionStore));
const canViewDetails = computed(() => canViewPackageDetails(permissionStore));

const buildIncludes = () => {
    const packageIncludes = {
        PackagesIncludes: {
            Pagination: { Page: 1, PageSize: 100 },
            Includes: { FilesIncludes: { Pagination: { Page: 1, PageSize: 100 } } },
        },
    };

    if (canViewDetails.value) {
        packageIncludes.PackageReviewsIncludes = { Pagination: { Page: 1, PageSize: 100 } };
        packageIncludes.FilesIncludes = { Pagination: { Page: 1, PageSize: 100 } };
    }

    return {
        AcademicDepartmentsIncludes: {
            Pagination: { Page: 1, PageSize: 100 },
            Includes: {
                PackagesIncludes: {
                    Pagination: { Page: 1, PageSize: 100 },
                    Includes: { FilesIncludes: { Pagination: { Page: 1, PageSize: 100 } } },
                },
            },
        },
        PackagesIncludes: {
            Pagination: { Page: 1, PageSize: 100 },
            Includes: packageIncludes,
        },
        ReviewDepartmentsIncludes: {
            Pagination: { Page: 1, PageSize: 100 },
            Includes: {
                EmployeesIncludes: { Pagination: { Page: 1, PageSize: 100 } },
            },
        },
    };
};

const loadInstitutes = async (page = pagination.page) => {
    loading.value = true;
    error.value = '';

    try {
        const params = { page, pageSize: pagination.pageSize, includes: buildIncludes() };
        if (filters.title.trim()) params.filters = { Title: filters.title.trim() };

        const { data } = await getPublicationInstitutes(params);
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
    loadInstitutes(1);
};

const resetFilters = () => {
    filters.title = '';
    applyFilters();
};

const goToPage = (page) => {
    if (page < 1 || page > pagination.countPages) return;
    selected.value = null;
    pagination.page = page;
    loadInstitutes(page);
};

const changePageSize = (pageSize) => {
    if (pagination.pageSize === pageSize) return;
    pagination.pageSize = pageSize;
    pagination.page = 1;
    selected.value = null;
    loadInstitutes(1);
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

onMounted(() => loadInstitutes(1));
</script>

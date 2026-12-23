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
                                <label for="review-filter-title">Название</label>
                                <InputText id="review-filter-title" v-model="filters.title" placeholder="Поиск по названию" />
                            </div>

                            <div v-if="canReadInstitutesFlag" class="pub-field">
                                <label for="review-filter-institute">Институт</label>
                                <Select
                                    id="review-filter-institute"
                                    v-model="filters.instituteId"
                                    :options="institutes"
                                    option-label="title"
                                    option-value="id"
                                    filter
                                    show-clear
                                    placeholder="Все институты"
                                />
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
                    <strong>Не удалось загрузить проверяющие кафедры</strong>
                    <span>{{ error }}</span>
                    <Button label="Повторить" icon="pi pi-refresh" outlined @click="loadReviewDepartments" />
                </div>

                <div v-else-if="!items.length" class="pub-state">
                    <i class="pi pi-check-square"></i>
                    <strong>Проверяющие кафедры не найдены</strong>
                    <span>Измените фильтры и попробуйте снова.</span>
                </div>

                <div v-else class="pub-card-list">
                    <article
                        v-for="department in items"
                        :key="department.id"
                        class="pub-card pub-card--clickable pub-entity-card"
                        role="button"
                        tabindex="0"
                        :aria-label="`Открыть проверяющую кафедру «${department.title}»`"
                        @click="selected = department"
                        @keydown.enter="selected = department"
                        @keydown.space.prevent="selected = department"
                    >
                        <span class="pub-entity-icon" aria-hidden="true">
                            <i class="pi pi-check-square"></i>
                        </span>

                        <div class="pub-entity-body">
                            <div class="pub-card-head">
                                <h2 class="pub-card-title">{{ department.title }}</h2>
                                <div class="pub-chip-list">
                                    <span class="pub-chip">Сотрудников: {{ department.employees?.length || 0 }}</span>
                                </div>
                            </div>

                            <div class="pub-entity-hint">Сотрудники проверяющей кафедры</div>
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
            :header="selected?.title || 'Проверяющая кафедра'"
            :style="{ width: '100%', maxWidth: '640px' }"
            @update:visible="(value) => { if (!value) selected = null }"
        >
            <div v-if="selected" class="pub-dialog-body">
                <section class="pub-modal-section">
                    <div class="pub-modal-section-head">
                        <span class="pub-modal-section-icon" aria-hidden="true">
                            <i class="pi pi-users"></i>
                        </span>
                        <h3>Сотрудники</h3>
                        <span class="pub-modal-count">{{ selected.employees?.length || 0 }}</span>
                    </div>

                    <div v-if="!selected.employees?.length" class="pub-modal-empty">
                        <i class="pi pi-inbox" aria-hidden="true"></i>
                        Сотрудники не указаны.
                    </div>

                    <div v-else class="pub-modal-list">
                        <article
                            v-for="employee in selected.employees"
                            :key="employee.id"
                            class="pub-modal-card"
                        >
                            <div class="pub-modal-card-head">
                                <span class="pub-list-icon" aria-hidden="true">
                                    <i class="pi pi-user"></i>
                                </span>
                                <div class="pub-modal-card-main">
                                    <h4 class="pub-modal-card-title">
                                        {{ employee.jobPosition || 'Сотрудник' }}
                                    </h4>
                                    <div class="pub-modal-meta">
                                        <span><strong>ID пользователя:</strong> {{ employee.userId }}</span>
                                    </div>
                                </div>
                            </div>
                        </article>
                    </div>
                </section>
            </div>
        </Dialog>
</template>

<script setup>
import { computed, onMounted, reactive, ref } from 'vue';
import { getPublicationInstitutes, getPublicationReviewDepartments } from '@/api/publications.js';
import { usePermissionStore } from '@/stores/permissions.js';
import { useHeightTransition } from '@/composables/useHeightTransition.js';
import { getApiErrorMessage } from '@/utils/apiErrors.js';
import {
    canReadAcademicDepartments,
    canReadInstitutes,
} from '@/utils/publicationsPermissions.js';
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
const filters = reactive({ title: '', instituteId: null });

const showFilters = ref(false);
const { onBeforeEnter, onEnter, onAfterEnter, onLeave, onAfterLeave } = useHeightTransition();

const hasActiveFilters = computed(() => Boolean(filters.title.trim() || filters.instituteId));

const activeFilterCount = computed(() => {
    let count = 0;
    if (filters.title.trim()) count += 1;
    if (filters.instituteId) count += 1;
    return count;
});

const toggleFilters = () => {
    showFilters.value = !showFilters.value;
};


const canReadInstitutesFlag = computed(() => canReadInstitutes(permissionStore));
const canReadDepartments = computed(() => canReadAcademicDepartments(permissionStore));

const buildIncludes = () => ({
    EmployeesIncludes: { Pagination: { Page: 1, PageSize: 100 } },
});

const buildFilters = () => {
    const result = {};
    if (filters.title.trim()) result.Title = filters.title.trim();
    if (filters.instituteId) result.InstituteId = filters.instituteId;
    return result;
};

const loadReviewDepartments = async (page = pagination.page) => {
    loading.value = true;
    error.value = '';

    try {
        const params = {
            page,
            pageSize: pagination.pageSize,
            includes: buildIncludes(),
        };
        const builtFilters = buildFilters();
        if (Object.keys(builtFilters).length) params.filters = builtFilters;

        const { data } = await getPublicationReviewDepartments(params);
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
    loadReviewDepartments(1);
};

const resetFilters = () => {
    filters.title = '';
    filters.instituteId = null;
    applyFilters();
};

const goToPage = (page) => {
    if (page < 1 || page > pagination.countPages) return;
    selected.value = null;
    pagination.page = page;
    loadReviewDepartments(page);
};

const changePageSize = (pageSize) => {
    if (pagination.pageSize === pageSize) return;
    pagination.pageSize = pageSize;
    pagination.page = 1;
    selected.value = null;
    loadReviewDepartments(1);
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

    loadReviewDepartments(1);
});
</script>

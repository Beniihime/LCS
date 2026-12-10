<template>
    <main>
        <div class="content">
            <div class="content-wrap">
                <section class="requests-layout">
                    <header class="requests-toolbar">
                        <div class="requests-heading">
                            <h1 class="requests-title">
                                Все заявки
                                <span v-if="totalRecords" class="requests-count">{{ totalRecords }}</span>
                            </h1>
                            <p class="requests-subtitle">Все обращения инфраструктуры и их статусы</p>
                        </div>

                        <div class="requests-toolbar-actions">
                            <div class="requests-search">
                                <i class="pi pi-search" aria-hidden="true"></i>
                                <InputText
                                    :model-value="searchQuery"
                                    placeholder="Номер или тема заявки"
                                    aria-label="Поиск по номеру или теме заявки"
                                    @update:model-value="applySearch"
                                />
                                <button
                                    v-if="searchQuery"
                                    type="button"
                                    class="requests-search-clear"
                                    aria-label="Очистить поиск"
                                    @click="applySearch('')"
                                >
                                    <i class="pi pi-times" aria-hidden="true"></i>
                                </button>
                            </div>

                            <div class="view-switch" :data-active="viewMode" role="group" aria-label="Вид отображения">
                                <button
                                    type="button"
                                    class="view-switch-btn"
                                    :class="{ active: viewMode === 'cards' }"
                                    :aria-pressed="viewMode === 'cards'"
                                    aria-label="Вид карточками"
                                    v-tooltip.bottom="'Карточки'"
                                    @click="setViewMode('cards')"
                                >
                                    <i class="pi pi-th-large" aria-hidden="true"></i>
                                </button>
                                <button
                                    type="button"
                                    class="view-switch-btn"
                                    :class="{ active: viewMode === 'table' }"
                                    :aria-pressed="viewMode === 'table'"
                                    aria-label="Список"
                                    v-tooltip.bottom="'Список'"
                                    @click="setViewMode('table')"
                                >
                                    <i class="pi pi-list" aria-hidden="true"></i>
                                </button>
                            </div>

                            <span class="requests-filter-wrap">
                                <Button
                                    icon="pi pi-sliders-h"
                                    outlined
                                    severity="secondary"
                                    class="requests-icon-btn"
                                    :aria-label="showFilters ? 'Скрыть фильтры' : 'Показать фильтры'"
                                    v-tooltip.bottom="'Фильтры'"
                                    @click="toggleFilters"
                                />
                                <span v-if="activeFilterCount" class="requests-filter-badge">{{ activeFilterCount }}</span>
                            </span>

                            <Button
                                icon="pi pi-refresh"
                                outlined
                                severity="secondary"
                                class="requests-icon-btn"
                                aria-label="Обновить список"
                                v-tooltip.bottom="'Обновить'"
                                :loading="loading"
                                @click="fetchCalls()"
                            />
                        </div>
                    </header>

                    <div class="requests-controls">
                        <div class="requests-status-filter" role="group" aria-label="Фильтр по статусу">
                            <button
                                type="button"
                                class="status-chip status-chip--all"
                                @click="selectAllStatuses"
                            >
                                Все
                                <span v-if="showStatusCounts" class="status-chip-count">{{ totalRecords }}</span>
                            </button>
                            <button
                                v-for="state in stateOptions"
                                :key="state.value"
                                type="button"
                                class="status-chip"
                                :class="[`status-${statusTone(state.value)}`, { active: isStatusActive(state.value) }]"
                                @click="toggleStatus(state.value)"
                            >
                                <span class="status-dot" aria-hidden="true"></span>
                                {{ state.label }}
                                <span v-if="showStatusCounts" class="status-chip-count">{{ statusCounts[state.value] || 0 }}</span>
                            </button>
                        </div>
                    </div>

                    <div class="requests-body">
                        <Transition
                            name="requests-filters-expand"
                            @before-enter="onBeforeEnter"
                            @enter="onEnter"
                            @after-enter="onAfterEnter"
                            @leave="onLeave"
                            @after-leave="onAfterLeave"
                        >
                            <div v-if="showFilters" class="requests-filters-collapse">
                                <div class="requests-filters">
                                    <div class="requests-filters-head">
                                        <span class="requests-filters-title">Фильтры</span>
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

                                    <div class="requests-filters-grid">
                                        <div class="filter-field">
                                            <span class="filter-label">Приоритет</span>
                                            <div class="filter-chip-row">
                                                <button
                                                    type="button"
                                                    class="filter-chip filter-chip--all"
                                                    @click="selectAllPriorities"
                                                >
                                                    Все
                                                </button>
                                                <button
                                                    v-for="option in priorityOptions"
                                                    :key="option.id"
                                                    type="button"
                                                    class="filter-chip"
                                                    :class="[
                                                        priorityTone(option.name) === 'none'
                                                            ? ''
                                                            : `priority-${priorityTone(option.name)}`,
                                                        { active: isPriorityActive(option.id) },
                                                    ]"
                                                    @click="selectPriority(option.id)"
                                                >
                                                    {{ option.name }}
                                                </button>
                                            </div>
                                        </div>

                                        <div class="filter-field">
                                            <span class="filter-label">Сервис</span>
                                            <div class="filter-chip-row filter-chip-row--services">
                                                <button
                                                    type="button"
                                                    class="filter-chip filter-chip--all"
                                                    @click="selectAllServices"
                                                >
                                                    Все
                                                </button>
                                                <button
                                                    v-for="service in serviceOptions"
                                                    :key="service.value"
                                                    type="button"
                                                    class="filter-chip"
                                                    :class="{ active: isServiceActive(service.value) }"
                                                    @click="toggleService(service.value)"
                                                >
                                                    {{ service.label }}
                                                </button>
                                            </div>
                                        </div>

                                        <div class="filter-field filter-field--wide">
                                            <span class="filter-label">Пользователь</span>
                                            <div class="filter-user-control">
                                                <AutoComplete
                                                    v-model="selectedUser"
                                                    :suggestions="userSuggestions"
                                                    optionLabel="fullName"
                                                    class="filter-user-autocomplete"
                                                    placeholder="Клиент, инициатор или владелец"
                                                    @complete="searchUsers"
                                                    @item-select="applyUserFilter"
                                                    @clear="clearUserFilter"
                                                />
                                                <Button
                                                    v-if="selectedUser"
                                                    icon="pi pi-times"
                                                    text
                                                    severity="secondary"
                                                    aria-label="Сбросить пользователя"
                                                    v-tooltip.bottom="'Сбросить пользователя'"
                                                    @click="clearUserFilter"
                                                />
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </Transition>

                        <div class="requests-results" :class="{ 'is-refreshing': loading && calls.length }">
                            <div v-if="loading && calls.length" class="requests-progress" aria-hidden="true"></div>

                            <template v-if="loading && !calls.length">
                                <div
                                    v-if="displayMode === 'cards'"
                                    class="requests-card-list"
                                    aria-busy="true"
                                    aria-label="Загрузка заявок"
                                >
                                    <div
                                        v-for="item in 6"
                                        :key="`requests-skeleton-${item}`"
                                        class="request-card request-card--skeleton"
                                    >
                                        <div class="request-card-top">
                                            <Skeleton width="3.4rem" height="0.78rem" borderRadius="6px" />
                                            <Skeleton width="4.6rem" height="0.68rem" borderRadius="6px" />
                                        </div>
                                        <Skeleton width="88%" height="1rem" borderRadius="6px" />
                                        <Skeleton width="62%" height="0.8rem" borderRadius="6px" />
                                        <div class="request-card-meta">
                                            <Skeleton width="5.2rem" height="1.45rem" borderRadius="7px" />
                                            <Skeleton width="4.2rem" height="1.45rem" borderRadius="7px" />
                                            <Skeleton width="4.8rem" height="1.45rem" borderRadius="7px" />
                                        </div>
                                        <div class="request-card-foot">
                                            <Skeleton width="4.8rem" height="0.78rem" borderRadius="6px" />
                                            <span class="request-executor">
                                                <Skeleton shape="circle" size="1.35rem" />
                                                <Skeleton width="6rem" height="0.75rem" borderRadius="6px" />
                                            </span>
                                            <Skeleton width="0.75rem" height="0.75rem" borderRadius="4px" />
                                        </div>
                                    </div>
                                </div>

                                <div
                                    v-else
                                    class="requests-list"
                                    aria-busy="true"
                                    aria-label="Загрузка заявок"
                                >
                                    <div
                                        v-for="item in 8"
                                        :key="`requests-row-skeleton-${item}`"
                                        class="request-row request-row--skeleton"
                                    >
                                        <div class="request-row-main">
                                            <div class="request-row-top">
                                                <Skeleton width="3.2rem" height="0.68rem" borderRadius="6px" />
                                                <Skeleton width="4.4rem" height="0.68rem" borderRadius="6px" />
                                            </div>
                                            <Skeleton width="72%" height="0.95rem" borderRadius="6px" />
                                            <Skeleton width="54%" height="0.75rem" borderRadius="6px" />
                                            <div class="request-row-meta">
                                                <Skeleton width="5rem" height="0.72rem" borderRadius="6px" />
                                                <Skeleton width="4.4rem" height="0.72rem" borderRadius="6px" />
                                                <Skeleton width="5.2rem" height="0.72rem" borderRadius="6px" />
                                            </div>
                                        </div>
                                        <div class="request-row-executor">
                                            <Skeleton shape="circle" size="1.35rem" />
                                            <Skeleton width="5.5rem" height="0.72rem" borderRadius="6px" />
                                        </div>
                                        <Skeleton width="0.7rem" height="0.7rem" borderRadius="4px" />
                                    </div>
                                </div>
                            </template>

                            <div v-else-if="displayMode === 'cards' && currentPageCalls.length" class="requests-card-list">
                                <article
                                    v-for="call in currentPageCalls"
                                    :key="call.id"
                                    class="request-card"
                                    :class="[`status-${statusTone(call.entityStateName)}`, { 'is-removed': call.removed }]"
                                    role="button"
                                    tabindex="0"
                                    :aria-label="`Открыть заявку № ${call.number || ''}`"
                                    @click="openCallDetails(call.id)"
                                    @keydown.enter="openCallDetails(call.id)"
                                    @keydown.space.prevent="openCallDetails(call.id)"
                                >
                                    <div class="request-card-top">
                                        <span class="request-number">№ {{ call.number || '—' }}</span>
                                        <span v-if="getRegisteredAt(call)" class="request-date">
                                            <i class="pi pi-clock" aria-hidden="true"></i>
                                            {{ getRegisteredAt(call) }}
                                        </span>
                                    </div>

                                    <h3 class="request-card-title">{{ call.callSummaryName || 'Заявка без темы' }}</h3>
                                    <p v-if="call.description" class="request-card-desc">{{ call.description }}</p>

                                    <div class="request-card-meta">
                                        <span v-if="call.serviceName" class="request-meta-item">
                                            <i class="pi pi-briefcase" aria-hidden="true"></i>
                                            {{ call.serviceName }}
                                        </span>
                                        <span
                                            v-if="call.clientFullName"
                                            class="request-meta-item request-meta-person"
                                            :title="`Клиент: ${call.clientFullName}`"
                                        >
                                            <i class="pi pi-user" aria-hidden="true"></i>
                                            {{ call.clientFullName }}
                                        </span>
                                        <span
                                            v-if="call.initiatorFullName"
                                            class="request-meta-item request-meta-person"
                                            :title="`Инициатор: ${call.initiatorFullName}`"
                                        >
                                            <i class="pi pi-user-edit" aria-hidden="true"></i>
                                            {{ call.initiatorFullName }}
                                        </span>
                                        <span v-if="call.documentCount" class="request-meta-item">
                                            <i class="pi pi-file" aria-hidden="true"></i>
                                            {{ call.documentCount }}
                                        </span>
                                    </div>

                                    <div class="request-card-foot">
                                        <span class="request-priority" :class="`priority-${priorityTone(call.priorityName)}`">
                                            <span class="priority-dot" aria-hidden="true"></span>
                                            {{ call.priorityName || 'Без приоритета' }}
                                        </span>
                                        <span class="request-executor">
                                            <span v-if="call.executorFullName" class="person-avatar" aria-hidden="true">
                                                {{ getInitials(call.executorFullName) }}
                                            </span>
                                            <span class="request-executor-name">{{ call.executorFullName || 'Не назначен' }}</span>
                                        </span>
                                        <i class="pi pi-angle-right request-card-chevron" aria-hidden="true"></i>
                                    </div>
                                </article>
                            </div>

                            <div v-else-if="displayMode === 'table' && currentPageCalls.length" class="requests-list">
                                <article
                                    v-for="call in currentPageCalls"
                                    :key="call.id"
                                    class="request-row"
                                    :class="[`status-${statusTone(call.entityStateName)}`, { 'is-removed': call.removed }]"
                                    role="button"
                                    tabindex="0"
                                    :aria-label="`Открыть заявку № ${call.number || ''}`"
                                    @click="openCallDetails(call.id)"
                                    @keydown.enter="openCallDetails(call.id)"
                                    @keydown.space.prevent="openCallDetails(call.id)"
                                >
                                    <div class="request-row-main">
                                        <div class="request-row-top">
                                            <span class="request-number">№ {{ call.number || '—' }}</span>
                                            <span v-if="getRegisteredAt(call)" class="request-date">
                                                <i class="pi pi-clock" aria-hidden="true"></i>
                                                {{ getRegisteredAt(call) }}
                                            </span>
                                            <span v-if="call.documentCount" class="request-docs">
                                                <i class="pi pi-file" aria-hidden="true"></i>
                                                {{ call.documentCount }}
                                            </span>
                                        </div>
                                        <h3 class="request-row-title" :title="call.callSummaryName">
                                            {{ call.callSummaryName || 'Заявка без темы' }}
                                        </h3>
                                        <p v-if="call.description" class="request-row-desc">{{ call.description }}</p>
                                        <div class="request-row-meta">
                                            <span v-if="call.serviceName" class="request-row-service">
                                                <i class="pi pi-briefcase" aria-hidden="true"></i>
                                                {{ call.serviceName }}
                                            </span>
                                            <span class="request-priority" :class="`priority-${priorityTone(call.priorityName)}`">
                                                <span class="priority-dot" aria-hidden="true"></span>
                                                {{ call.priorityName || 'Без приоритета' }}
                                            </span>
                                            <span
                                                v-if="call.clientFullName"
                                                class="request-row-person"
                                                :title="`Клиент: ${call.clientFullName}`"
                                            >
                                                <i class="pi pi-user" aria-hidden="true"></i>
                                                {{ getShortName(call.clientFullName) }}
                                            </span>
                                            <span
                                                v-if="call.initiatorFullName"
                                                class="request-row-person"
                                                :title="`Инициатор: ${call.initiatorFullName}`"
                                            >
                                                <i class="pi pi-user-edit" aria-hidden="true"></i>
                                                {{ getShortName(call.initiatorFullName) }}
                                            </span>
                                        </div>
                                    </div>

                                    <div class="request-row-executor">
                                        <span v-if="call.executorFullName" class="person-avatar" aria-hidden="true">
                                            {{ getInitials(call.executorFullName) }}
                                        </span>
                                        <span
                                            class="request-executor-name"
                                            :title="call.executorFullName || ''"
                                        >{{ call.executorFullName ? getShortName(call.executorFullName) : 'Не назначен' }}</span>
                                    </div>

                                    <i class="pi pi-angle-right request-row-chevron" aria-hidden="true"></i>
                                </article>
                            </div>

                            <AsyncState
                                v-else-if="callsLoadError"
                                tone="error"
                                icon="pi pi-exclamation-triangle"
                                title="Не удалось загрузить заявки"
                                description="Проверьте соединение и попробуйте ещё раз."
                                retry
                                @retry="fetchCalls"
                            />

                            <div v-else class="requests-empty">
                                <div class="requests-empty-icon">
                                    <i class="pi pi-inbox" aria-hidden="true"></i>
                                </div>
                                <strong>Заявок не найдено</strong>
                                <span>Измените условия поиска или сбросьте фильтры — подходящие обращения появятся в этом списке.</span>
                                <div v-if="hasActiveFilters" class="requests-empty-actions">
                                    <Button
                                        label="Сбросить фильтры"
                                        icon="pi pi-filter-slash"
                                        outlined
                                        severity="secondary"
                                        @click="resetFilters"
                                    />
                                </div>
                            </div>
                        </div>
                    </div>

                    <footer v-if="currentPageCalls.length" class="requests-footer">
                        <span class="requests-range">
                            Показано {{ rangeStart }}–{{ rangeEnd }} из {{ totalRecords }}
                        </span>

                        <div class="requests-pager" role="group" aria-label="Постраничная навигация">
                            <button
                                type="button"
                                class="pager-btn"
                                :disabled="currentPage <= 1"
                                aria-label="Первая страница"
                                @click="goToPage(1)"
                            >
                                <i class="pi pi-angle-double-left" aria-hidden="true"></i>
                            </button>
                            <button
                                type="button"
                                class="pager-btn"
                                :disabled="currentPage <= 1"
                                aria-label="Предыдущая страница"
                                @click="goToPage(currentPage - 1)"
                            >
                                <i class="pi pi-angle-left" aria-hidden="true"></i>
                            </button>
                            <span class="requests-page-label">{{ currentPage }} / {{ pageCount }}</span>
                            <button
                                type="button"
                                class="pager-btn"
                                :disabled="currentPage >= pageCount"
                                aria-label="Следующая страница"
                                @click="goToPage(currentPage + 1)"
                            >
                                <i class="pi pi-angle-right" aria-hidden="true"></i>
                            </button>
                            <button
                                type="button"
                                class="pager-btn"
                                :disabled="currentPage >= pageCount"
                                aria-label="Последняя страница"
                                @click="goToPage(pageCount)"
                            >
                                <i class="pi pi-angle-double-right" aria-hidden="true"></i>
                            </button>
                        </div>

                        <div class="requests-page-size">
                            <span class="requests-page-size-label">На странице</span>
                            <span class="page-size-switch" role="group" aria-label="Заявок на странице">
                                <button
                                    v-for="option in rowsPerPageOptions"
                                    :key="option.value"
                                    type="button"
                                    class="page-size-option"
                                    :class="{ active: rowsPerPage === option.value }"
                                    :aria-pressed="rowsPerPage === option.value"
                                    @click="setRowsPerPage(option.value)"
                                >
                                    {{ option.value }}
                                </button>
                            </span>
                        </div>
                    </footer>
                </section>
            </div>
        </div>
        <InfraManagerCallsMe
            ref="callDetailsRef"
            class="position-absolute opacity-0"
            details-base-path="/api/infra-manager/calls"
            @close="clearCallDetailsQuery"
        />
    </main>
</template>

<script setup>
import { ref, computed, onMounted, nextTick, watch, reactive } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import debounce from 'lodash/debounce';
import qs from 'qs';
import axiosInstance from '@/utils/axios.js';
import { formatDateOmskShortFromUtcString } from '@/utils/date.js';
import { getInitials, getShortName } from '@/utils/personName.js';
import { useResponsiveLayout } from '@/composables/useResponsiveLayout.js';
import { useMobileTableView } from '@/composables/useMobileTableView.js';
import { useViewModePreference } from '@/composables/useViewModePreference.js';
import { useHeightTransition } from '@/composables/useHeightTransition.js';
import {
    USE_MOCK_DATA,
    getInfraManagerCallsMock,
    infraManagerFilterMocks,
    searchInfraManagerUsers,
} from '@/config/mockRuntime.js';

import InfraManagerCallsMe from '@/components/InfraManager/InfraManagerCallsMe.vue';
import AsyncState from '@/components/Utils/AsyncState.vue';

const DEFAULT_STATUSES = ['Инициирована', 'Открыта', 'Зарегистрирована', 'Ожидает'];
const FILTER_KEYS = ['number', 'callSummaryName', 'serviceName', 'priorityId', 'entityStateNames'];

const parseArrayQuery = (value) => {
    if (Array.isArray(value)) return value;
    return value ? String(value).split(',').filter(Boolean) : [];
};

const loading = ref(true);
const callsLoadError = ref(false);
const calls = ref([]);
const currentPage = ref(1);
const rowsPerPage = ref(15);
const totalRecords = ref(0);
const loadedPages = ref(10);

const route = useRoute();
const router = useRouter();
const { isPhone } = useResponsiveLayout();
const { viewMode, setViewMode } = useViewModePreference('infraCalls', 'cards');
const { onBeforeEnter, onEnter, onAfterEnter, onLeave, onAfterLeave } = useHeightTransition();

const serviceOptions = ref([]);
const priorityOptions = ref([]);
const stateOptions = ref([]);

const selectedUser = ref(null);
const userSuggestions = ref([]);

const rowsPerPageOptions = [
    { label: '15', value: 15 },
    { label: '30', value: 30 },
    { label: '60', value: 60 },
];

const {
    firstRowIndex,
    currentPageItems: currentPageCalls,
    showMobileFilters: showFilters,
} = useMobileTableView({
    items: calls,
    currentPage,
    rowsPerPage,
    isPhone,
});

const displayMode = computed(() => (isPhone.value ? 'table' : viewMode.value));

const getRegisteredAt = (call) => {
    if (call.registeredAtShort) return call.registeredAtShort;

    const date = call.utcDateRegistered || call.utcDateCreated;
    return date ? formatDateOmskShortFromUtcString(date) : '';
};

const buildParams = (page) => {
    const params = {
        page,
        pageSize: rowsPerPage.value * 10,
        ...filters,
    };

    if (selectedUser.value?.id) {
        params.InitiatorIdOrClientIdOrOwnerId = selectedUser.value.id;
    }

    return params;
};

const fetchCalls = async () => {
    try {
        currentPage.value = 1;
        loading.value = true;
        callsLoadError.value = false;

        if (USE_MOCK_DATA && getInfraManagerCallsMock) {
            const response = getInfraManagerCallsMock({
                page: 1,
                pageSize: rowsPerPage.value * 10,
                filters: buildParams(1),
            });

            calls.value = response.entities;
            totalRecords.value = response.countAllEntities;
            loadedPages.value = 10;
            loading.value = false;
            return;
        }

        const response = await axiosInstance.get('/api/infra-manager/calls', {
            params: buildParams(1),
            paramsSerializer: (params) => qs.stringify(params, { arrayFormat: 'repeat' }),
        });

        if (response.data?.entities) {
            calls.value = response.data.entities;
            totalRecords.value = response.data.countAllEntities;
            loadedPages.value = 10;

            if (firstRowIndex.value >= totalRecords.value) {
                currentPage.value = 1;
            }
        }

        loading.value = false;
    } catch (error) {
        console.debug('Ошибка при загрузке: ', error);
        callsLoadError.value = true;
        loading.value = false;
    }
};

const loadMorePages = async () => {
    try {
        if (USE_MOCK_DATA && getInfraManagerCallsMock) {
            const response = getInfraManagerCallsMock({
                page: loadedPages.value / 10 + 1,
                pageSize: rowsPerPage.value * 10,
                filters: buildParams(1),
            });

            calls.value.push(...response.entities);
            loadedPages.value += 10;
            return;
        }

        const response = await axiosInstance.get('/api/infra-manager/calls', {
            params: buildParams(loadedPages.value / 10 + 1),
            paramsSerializer: (params) => qs.stringify(params, { arrayFormat: 'repeat' }),
        });

        if (response.data?.entities) {
            calls.value.push(...response.data.entities);
            loadedPages.value += 10;
        }
    } catch (error) {
        console.debug('Ошибка при загрузке: ', error);
    }
};

const pageCount = computed(() => Math.max(1, Math.ceil(totalRecords.value / rowsPerPage.value)));
const rangeStart = computed(() => (totalRecords.value ? firstRowIndex.value + 1 : 0));
const rangeEnd = computed(() => (
    totalRecords.value
        ? Math.min(firstRowIndex.value + currentPageCalls.value.length, totalRecords.value)
        : 0
));

const goToPage = async (page) => {
    const target = Math.min(Math.max(1, page), pageCount.value);
    if (target === currentPage.value) return;

    currentPage.value = target;

    if (
        (target >= loadedPages.value - 1 && calls.value.length !== totalRecords.value)
        || (target === loadedPages.value && calls.value.length !== totalRecords.value)
    ) {
        await loadMorePages();
    }
};

const onRowsPerPageChange = async () => {
    currentPage.value = 1;
    await fetchCalls();
};

const setRowsPerPage = (value) => {
    if (rowsPerPage.value === value) return;
    rowsPerPage.value = value;
    onRowsPerPageChange();
};

const fetchFilterOptions = async () => {
    try {
        if (USE_MOCK_DATA && infraManagerFilterMocks) {
            serviceOptions.value = infraManagerFilterMocks.services.map((service) => ({
                label: service,
                value: service,
            }));
            priorityOptions.value = infraManagerFilterMocks.priorities;
            stateOptions.value = infraManagerFilterMocks.states;
            return;
        }

        const [services, priorities, states] = await Promise.all([
            axiosInstance.get('/api/infra-manager/calls/service-names'),
            axiosInstance.get('/api/infra-manager/calls/priorities'),
            axiosInstance.get('/api/infra-manager/calls/states'),
        ]);

        serviceOptions.value = services.data.map((service) => ({ label: service, value: service }));
        priorityOptions.value = priorities.data;
        stateOptions.value = states.data.map((state) => ({ label: state, value: state }));
    } catch (error) {
        console.debug('Ошибка загрузки данных для фильтров: ', error);
    }
};

const filters = reactive({
    number: route.query.number || '',
    callSummaryName: route.query.callSummaryName || '',
    serviceName: parseArrayQuery(route.query.serviceName),
    priorityId: route.query.priorityId || '',
    entityStateNames: parseArrayQuery(route.query.entityStateNames).length
        ? parseArrayQuery(route.query.entityStateNames)
        : [...DEFAULT_STATUSES],
});

const searchQuery = ref(route.query.number || route.query.callSummaryName || '');

const debouncedPushFilters = debounce(() => {
    const query = { ...route.query };

    FILTER_KEYS.forEach((key) => {
        const value = filters[key];
        const isEmpty = value === '' || value === null || value === undefined
            || (Array.isArray(value) && value.length === 0);

        if (isEmpty) {
            delete query[key];
        } else {
            query[key] = value;
        }
    });

    router.push({ query });
}, 500);

const isDefaultStatusFilter = computed(() => (
    filters.entityStateNames.length === DEFAULT_STATUSES.length
    && DEFAULT_STATUSES.every((status) => filters.entityStateNames.includes(status))
));

const hasActiveFilters = computed(() => Boolean(
    filters.number
    || filters.callSummaryName
    || filters.priorityId
    || filters.serviceName.length
    || !isDefaultStatusFilter.value
    || selectedUser.value
));

const activeFilterCount = computed(() => {
    let count = 0;
    if (filters.number || filters.callSummaryName) count += 1;
    if (filters.priorityId) count += 1;
    if (filters.serviceName.length) count += 1;
    if (!isDefaultStatusFilter.value) count += 1;
    if (selectedUser.value) count += 1;
    return count;
});

const statusCounts = computed(() => {
    const counts = {};
    calls.value.forEach((call) => {
        if (!call.entityStateName) return;
        counts[call.entityStateName] = (counts[call.entityStateName] || 0) + 1;
    });
    return counts;
});

const showStatusCounts = computed(() => (
    totalRecords.value > 0 && calls.value.length >= totalRecords.value
));

const toggleFilters = () => {
    showFilters.value = !showFilters.value;
};

const handleFilterInput = (key, value) => {
    filters[key] = value;
    currentPage.value = 1;
    debouncedPushFilters();
};

const searchLooksLikeNumber = (value) => /^[^\d]{0,4}\d+$/.test(value);

const applySearch = (value) => {
    const query = (value || '').trim();
    searchQuery.value = value || '';
    const asNumber = query.length > 0 && searchLooksLikeNumber(query);

    filters.number = asNumber ? query : '';
    filters.callSummaryName = query && !asNumber ? query : '';
    currentPage.value = 1;
    debouncedPushFilters();
};

const isStatusActive = (status) => (
    !filters.entityStateNames.length || filters.entityStateNames.includes(status)
);

const isPriorityActive = (priorityId) => (
    !filters.priorityId || filters.priorityId === priorityId
);

const isServiceActive = (service) => (
    !filters.serviceName.length || filters.serviceName.includes(service)
);

const toggleStatus = (status) => {
    const current = filters.entityStateNames;
    const next = current.includes(status)
        ? current.filter((item) => item !== status)
        : [...current, status];

    handleFilterInput('entityStateNames', next);
};

const selectAllStatuses = () => {
    handleFilterInput('entityStateNames', []);
};

const selectAllPriorities = () => {
    handleFilterInput('priorityId', '');
};

const selectPriority = (priorityId) => {
    handleFilterInput('priorityId', filters.priorityId === priorityId ? '' : priorityId);
};

const toggleService = (service) => {
    const current = filters.serviceName;
    const next = current.includes(service)
        ? current.filter((item) => item !== service)
        : [...current, service];

    handleFilterInput('serviceName', next);
};

const selectAllServices = () => {
    handleFilterInput('serviceName', []);
};

const searchUsers = async (event) => {
    try {
        if (USE_MOCK_DATA && searchInfraManagerUsers) {
            userSuggestions.value = searchInfraManagerUsers(event.query);
            return;
        }

        const response = await axiosInstance.get('/api/infra-manager/users', {
            params: { patternSearch: event.query },
        });

        userSuggestions.value = response.data;
    } catch (error) {
        console.debug('Ошибка при поиске пользователей: ', error);
    }
};

const applyUserFilter = async (event) => {
    selectedUser.value = event.value || null;
    currentPage.value = 1;
    await fetchCalls();
};

const clearUserFilter = async () => {
    if (!selectedUser.value) return;

    selectedUser.value = null;
    currentPage.value = 1;
    await fetchCalls();
};

const resetFilters = async () => {
    debouncedPushFilters.cancel();

    searchQuery.value = '';
    selectedUser.value = null;
    filters.number = '';
    filters.callSummaryName = '';
    filters.serviceName = [];
    filters.priorityId = '';
    filters.entityStateNames = [...DEFAULT_STATUSES];
    currentPage.value = 1;

    const query = { ...route.query };
    const hadFilterKeys = FILTER_KEYS.some((key) => key in query);
    FILTER_KEYS.forEach((key) => delete query[key]);

    if (hadFilterKeys) {
        await router.replace({ query });
    } else {
        await fetchCalls();
    }
};

const statusTone = (status) => {
    switch (status) {
        case 'Открыта':
            return 'open';
        case 'Зарегистрирована':
            return 'registered';
        case 'Ожидает':
            return 'waiting';
        case 'Закрыта':
            return 'closed';
        case 'Инициирована':
            return 'initiated';
        default:
            return 'neutral';
    }
};

const priorityTone = (priority) => {
    switch (priority) {
        case 'Высокий':
            return 'high';
        case 'Средний':
            return 'medium';
        case 'Низкий':
            return 'low';
        default:
            return 'none';
    }
};

watch(
    () => route.query,
    async () => {
        await fetchCalls();
    },
    { immediate: true }
);

const callDetailsRef = ref(null);

const openCallDetailsById = (id) => {
    if (!id) return;

    nextTick(() => {
        callDetailsRef.value?.openCallDetails(id);
    });
};

const openCallDetails = (id) => {
    if (!id) return;

    if (String(route.query.callId || '') === String(id)) {
        openCallDetailsById(id);
        return;
    }

    router.push({
        query: {
            ...route.query,
            callId: id,
        },
    });
};

const clearCallDetailsQuery = () => {
    if (!route.query.callId) return;

    const query = { ...route.query };
    delete query.callId;
    router.replace({ query });
};

watch(
    () => route.query.callId,
    (callId) => {
        if (callId) {
            openCallDetailsById(callId);
        }
    },
    { immediate: true }
);

onMounted(async () => {
    const defaultQuery = {
        entityStateNames: [...DEFAULT_STATUSES],
    };

    const updatedQuery = { ...route.query };

    let needsUpdate = false;

    for (const key in defaultQuery) {
        if (!updatedQuery[key]) {
            updatedQuery[key] = defaultQuery[key];
            needsUpdate = true;
        }
    }

    if (needsUpdate) {
        router.replace({ query: updatedQuery });
    }

    await fetchFilterOptions();
});

defineExpose({
    loading,
});
</script>

<style scoped>
.content {
    position: relative;
    display: flex;
    flex-direction: column;
    box-sizing: border-box;
    min-height: 100dvh;
}
.content-wrap {
    flex: 1 1 auto;
    box-sizing: border-box;
    min-height: 0;
    padding: var(--app-page-padding-y) var(--app-page-padding-x);
    color: var(--p-text-color);
}

.requests-layout {
    --req-border: color-mix(in srgb, var(--p-text-color) 10%, transparent);
    --req-border-strong: color-mix(in srgb, var(--p-text-color) 18%, transparent);
    --req-muted: color-mix(in srgb, var(--p-text-color) 58%, transparent);
    --req-surface: var(--p-bg-color-1);
    --req-surface-muted: var(--p-bg-color-2);
    --req-hover: color-mix(in srgb, var(--p-primary-color) 5%, var(--p-bg-color-1));
    --req-radius: 14px;

    --req-gap: 1rem;

    display: flex;
    flex-direction: column;
    gap: var(--req-gap);
    max-width: 100rem;
    margin: 0 auto;
}

.requests-toolbar {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 1rem;
    flex-wrap: wrap;
}

.requests-title {
    display: flex;
    align-items: center;
    gap: 0.55rem;
    margin: 0;
    font-size: 1.55rem;
    font-weight: 650;
    letter-spacing: -0.02em;
    line-height: 1.2;
}

.requests-count {
    display: inline-grid;
    place-items: center;
    min-width: 1.55rem;
    height: 1.55rem;
    padding: 0 0.45rem;
    border-radius: 999px;
    background: color-mix(in srgb, var(--p-primary-color) 12%, transparent);
    color: var(--p-primary-color);
    font-size: 0.78rem;
    font-weight: 700;
    font-variant-numeric: tabular-nums;
}

.requests-subtitle {
    margin: 0.3rem 0 0;
    color: var(--req-muted);
    font-size: 0.9rem;
}

.requests-toolbar-actions {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    flex-wrap: wrap;
}

.requests-search {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    width: clamp(14rem, 24vw, 22rem);
    height: 2.55rem;
    padding: 0 0.75rem;
    border: 1px solid var(--req-border);
    border-radius: 10px;
    background: var(--req-surface);
    transition: border-color 0.15s ease, box-shadow 0.15s ease;
}

.requests-search:focus-within {
    border-color: var(--p-primary-color);
    box-shadow: 0 0 0 3px color-mix(in srgb, var(--p-primary-color) 14%, transparent);
}

.requests-search > i {
    color: var(--req-muted);
    font-size: 0.88rem;
}

.requests-search :deep(.p-inputtext) {
    flex: 1;
    min-width: 0;
    height: 100%;
    padding: 0;
    border: 0;
    background: transparent;
    box-shadow: none;
    font-size: 0.9rem;
}

.requests-search :deep(.p-inputtext:enabled:focus) {
    box-shadow: none;
}

.requests-search-clear {
    display: grid;
    place-items: center;
    width: 1.35rem;
    height: 1.35rem;
    padding: 0;
    border: 0;
    border-radius: 50%;
    background: var(--req-surface-muted);
    color: var(--req-muted);
    cursor: pointer;
}

.requests-search-clear:hover {
    color: var(--p-text-color);
}

.requests-search-clear i {
    font-size: 0.62rem;
}

.view-switch {
    position: relative;
    display: inline-flex;
    gap: 0.15rem;
    padding: 0.2rem;
    border: 1px solid var(--req-border);
    border-radius: 10px;
    background: var(--req-surface-muted);
}

.view-switch::before {
    content: '';
    position: absolute;
    top: 0.2rem;
    left: 0.2rem;
    width: 2.1rem;
    height: 2.1rem;
    border-radius: 8px;
    background: var(--p-bg-color-1);
    box-shadow: 0 1px 2px rgba(0, 0, 0, 0.08);
    transition: transform 0.22s cubic-bezier(0.22, 1, 0.36, 1);
}

.view-switch[data-active='table']::before {
    transform: translateX(calc(2.1rem + 0.15rem));
}

.view-switch-btn {
    position: relative;
    z-index: 1;
    display: grid;
    place-items: center;
    width: 2.1rem;
    height: 2.1rem;
    padding: 0;
    border: 0;
    border-radius: 8px;
    background: transparent;
    color: var(--req-muted);
    cursor: pointer;
    transition: color 0.18s ease;
}

.view-switch-btn i {
    font-size: 0.86rem;
}

.view-switch-btn:hover {
    color: var(--p-text-color);
}

.view-switch-btn.active {
    color: var(--p-primary-color);
}

.requests-filter-wrap {
    position: relative;
    display: inline-flex;
}

.requests-filter-badge {
    position: absolute;
    top: -0.3rem;
    right: -0.3rem;
    display: grid;
    place-items: center;
    min-width: 1.05rem;
    height: 1.05rem;
    padding: 0 0.22rem;
    border-radius: 999px;
    background: var(--p-primary-color);
    color: var(--p-primary-contrast-color, #fff);
    font-size: 0.62rem;
    font-weight: 700;
    line-height: 1;
    pointer-events: none;
}

.requests-icon-btn {
    width: 2.55rem;
    height: 2.55rem;
    padding: 0;
}

.requests-create {
    height: 2.55rem;
}

.requests-controls {
    display: flex;
    align-items: center;
    gap: 0.75rem;
    min-width: 0;
}

.requests-status-filter {
    display: flex;
    align-items: center;
    gap: 0.4rem;
    min-width: 0;
    overflow-x: auto;
    padding-bottom: 0.1rem;
    scrollbar-width: none;
}

.requests-status-filter::-webkit-scrollbar {
    display: none;
}

.status-chip {
    display: inline-flex;
    align-items: center;
    gap: 0.4rem;
    padding: 0.38rem 0.7rem;
    border: 1px solid var(--req-border);
    border-radius: 999px;
    background: transparent;
    color: var(--req-muted);
    font-size: 0.79rem;
    font-weight: 600;
    white-space: nowrap;
    cursor: pointer;
    transition: border-color 0.15s ease, background-color 0.15s ease, color 0.15s ease;
}

.status-chip:hover {
    background: var(--req-surface-muted);
    color: var(--p-text-color);
}

.status-chip.active {
    border-color: color-mix(in srgb, var(--status-color, var(--p-primary-color)) 45%, transparent);
    background: color-mix(in srgb, var(--status-color, var(--p-primary-color)) 12%, transparent);
    color: var(--status-color, var(--p-primary-color));
}

.status-chip-count {
    font-size: 0.7rem;
    font-weight: 600;
    font-variant-numeric: tabular-nums;
    opacity: 0.7;
}

.requests-body {
    display: flex;
    flex-direction: column;
    min-width: 0;
}

.requests-filters-collapse {
    min-height: 0;
    margin-bottom: var(--req-gap);
}

.requests-filters-expand-enter-active,
.requests-filters-expand-leave-active {
    overflow: hidden;
    transition:
        height 0.28s cubic-bezier(0.4, 0, 0.2, 1),
        margin-bottom 0.28s cubic-bezier(0.4, 0, 0.2, 1),
        opacity 0.2s ease;
}

.requests-filters-expand-enter-from,
.requests-filters-expand-leave-to {
    margin-bottom: 0;
    opacity: 0;
}

.requests-filters {
    display: flex;
    flex-direction: column;
    gap: 0.85rem;
    padding: 1rem 1.1rem;
    border: 1px solid var(--req-border);
    border-radius: var(--req-radius);
    background: var(--req-surface-muted);
}

.requests-filters-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 0.75rem;
}

.requests-filters-title {
    font-size: 0.82rem;
    font-weight: 650;
    letter-spacing: -0.01em;
}

.requests-filters-head :deep(.p-button) {
    margin-right: -0.4rem;
}

.requests-filters-grid {
    display: grid;
    grid-template-columns: minmax(0, auto) minmax(0, 1fr);
    align-items: start;
    gap: 1.15rem;
}

.filter-field {
    display: flex;
    flex-direction: column;
    gap: 0.45rem;
    min-width: 0;
}

.filter-label {
    color: var(--req-muted);
    font-size: 0.7rem;
    font-weight: 650;
    letter-spacing: 0.05em;
    text-transform: uppercase;
}

.filter-chip-row {
    display: flex;
    flex-wrap: wrap;
    gap: 0.4rem;
    min-width: 0;
}

.filter-chip {
    display: inline-flex;
    align-items: center;
    padding: 0.38rem 0.7rem;
    border: 1px solid var(--req-border);
    border-radius: 999px;
    background: transparent;
    color: var(--req-muted);
    font-size: 0.79rem;
    font-weight: 600;
    white-space: nowrap;
    cursor: pointer;
    transition: border-color 0.15s ease, background-color 0.15s ease, color 0.15s ease;
}

.filter-chip:hover {
    background: var(--req-surface-muted);
    color: var(--p-text-color);
}

.filter-chip.active {
    border-color: color-mix(in srgb, var(--priority-color, var(--p-primary-color)) 45%, transparent);
    background: color-mix(in srgb, var(--priority-color, var(--p-primary-color)) 12%, transparent);
    color: var(--priority-color, var(--p-primary-color));
}

.status-chip--all,
.filter-chip--all {
    background: var(--req-surface-muted);
    color: var(--req-muted);
}

.requests-results {
    position: relative;
    display: flex;
    flex-direction: column;
    gap: 0.75rem;
    min-height: 8rem;
}

.requests-results.is-refreshing .requests-card-list,
.requests-results.is-refreshing .requests-list {
    opacity: 0.72;
    transition: opacity 0.15s ease;
}

.requests-progress {
    position: relative;
    height: 2px;
    overflow: hidden;
    border-radius: 2px;
    background: color-mix(in srgb, var(--p-primary-color) 12%, transparent);
}

.requests-progress::after {
    content: '';
    position: absolute;
    top: 0;
    bottom: 0;
    left: -35%;
    width: 35%;
    border-radius: 2px;
    background: var(--p-primary-color);
    animation: requests-progress 1.1s ease-in-out infinite;
}

@keyframes requests-progress {
    0% { left: -35%; }
    100% { left: 100%; }
}

.requests-card-list {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(min(100%, 22rem), 1fr));
    gap: 0.85rem;
}

.request-card {
    display: flex;
    flex-direction: column;
    gap: 0.65rem;
    min-width: 0;
    padding: 1.25rem 1rem;
    border: 1px solid var(--req-border);
    border-left: 3px solid var(--status-color, var(--req-border));
    border-radius: var(--req-radius);
    background: var(--req-surface);
    cursor: pointer;
    transition: border-color 0.16s ease, background-color 0.16s ease;
}

.request-card:hover {
    border-color: color-mix(in srgb, var(--p-primary-color) 42%, var(--req-border));
    border-left-color: var(--status-color, var(--req-border));
    background: var(--req-hover);
}

.request-card:focus-visible {
    outline: 2px solid var(--p-primary-color);
    outline-offset: 2px;
}

.request-card.is-removed,
.request-row.is-removed {
    opacity: 0.5;
}

.request-card.is-new,
.request-row.is-new {
    animation: request-new 5s ease forwards;
}

@keyframes request-new {
    0%, 30% {
        border-color: var(--p-primary-color);
        box-shadow: 0 0 0 3px color-mix(in srgb, var(--p-primary-color) 16%, transparent);
    }
    100% {
        border-color: var(--req-border);
        box-shadow: 0 0 0 0 transparent;
    }
}

.request-card-top {
    display: flex;
    align-items: center;
    gap: 0.45rem;
    flex-wrap: wrap;
}

.request-number {
    color: var(--req-muted);
    font-size: 0.8rem;
    font-weight: 650;
    font-variant-numeric: tabular-nums;
    white-space: nowrap;
}

.request-date {
    display: inline-flex;
    align-items: center;
    gap: 0.28rem;
    color: var(--req-muted);
    font-size: 0.74rem;
    font-variant-numeric: tabular-nums;
    white-space: nowrap;
}

.request-date i {
    font-size: 0.7rem;
}

.status-dot {
    width: 0.42rem;
    height: 0.42rem;
    flex: 0 0 auto;
    border-radius: 50%;
    background: currentColor;
}

.status-open { --status-color: #1660c9; }
.status-registered { --status-color: #9a5b00; }
.status-waiting { --status-color: #6247c7; }
.status-closed { --status-color: #157347; }
.status-initiated { --status-color: #0e7490; }
.status-neutral { --status-color: #5b6573; }

:global(.p-dark) .status-open { --status-color: #7cb3ff; }
:global(.p-dark) .status-registered { --status-color: #f0b45c; }
:global(.p-dark) .status-waiting { --status-color: #b7a6ff; }
:global(.p-dark) .status-closed { --status-color: #6fd39a; }
:global(.p-dark) .status-initiated { --status-color: #67e8f9; }
:global(.p-dark) .status-neutral { --status-color: #aab4c0; }

.request-card-title {
    display: -webkit-box;
    overflow: hidden;
    margin: 0;
    font-size: 1rem;
    font-weight: 600;
    line-height: 1.35;
    letter-spacing: -0.01em;
    -webkit-box-orient: vertical;
    -webkit-line-clamp: 2;
}

.request-card-desc {
    display: -webkit-box;
    overflow: hidden;
    margin: 0;
    color: var(--req-muted);
    font-size: 0.85rem;
    line-height: 1.45;
    -webkit-box-orient: vertical;
    -webkit-line-clamp: 2;
}

.request-card-meta {
    display: flex;
    align-items: center;
    gap: 0.4rem;
    flex-wrap: wrap;
    margin-top: auto;
}

.request-meta-item {
    display: inline-flex;
    align-items: center;
    gap: 0.32rem;
    min-width: 0;
    padding: 0.24rem 0.5rem;
    border-radius: 7px;
    background: var(--req-surface-muted);
    color: var(--req-muted);
    font-size: 0.74rem;
    font-weight: 550;
}

.request-meta-item i {
    font-size: 0.7rem;
}

.request-card-foot {
    display: flex;
    align-items: center;
    gap: 0.55rem;
    padding-top: 0.65rem;
    border-top: 1px solid var(--req-border);
}

.request-priority {
    display: inline-flex;
    align-items: center;
    gap: 0.36rem;
    color: var(--priority-color);
    font-size: 0.78rem;
    font-weight: 650;
    white-space: nowrap;
}

.priority-dot {
    width: 0.42rem;
    height: 0.42rem;
    flex: 0 0 auto;
    border-radius: 50%;
    background: currentColor;
}

.priority-high { --priority-color: #c62828; }
.priority-medium { --priority-color: #9a5b00; }
.priority-low { --priority-color: #157347; }
.priority-none { --priority-color: var(--req-muted); }

:global(.p-dark) .priority-high { --priority-color: #ff8a80; }
:global(.p-dark) .priority-medium { --priority-color: #f0b45c; }
:global(.p-dark) .priority-low { --priority-color: #6fd39a; }

.request-executor {
    display: inline-flex;
    align-items: center;
    gap: 0.38rem;
    min-width: 0;
    margin-left: auto;
}

.person-avatar {
    display: inline-grid;
    place-items: center;
    width: 1.35rem;
    height: 1.35rem;
    flex: 0 0 auto;
    border-radius: 50%;
    background: color-mix(in srgb, var(--p-primary-color) 14%, transparent);
    color: var(--p-primary-color);
    font-size: 0.6rem;
    font-weight: 700;
    letter-spacing: 0.01em;
}

.request-executor-name {
    overflow: hidden;
    max-width: 10rem;
    color: var(--req-muted);
    font-size: 0.78rem;
    text-overflow: ellipsis;
    white-space: nowrap;
}

.request-card-chevron {
    margin-left: 0.1rem;
    color: var(--req-muted);
    font-size: 0.8rem;
    transition: transform 0.16s ease, color 0.16s ease;
}

.request-card:hover .request-card-chevron {
    transform: translateX(2px);
    color: var(--p-primary-color);
}

.request-card--skeleton {
    cursor: default;
    gap: 0.7rem;
}

.request-card--skeleton:hover {
    border-color: var(--req-border);
    background: var(--req-surface);
}

.request-row--skeleton {
    cursor: default;
}

.request-row--skeleton:hover {
    border-color: var(--req-border);
    border-left-color: var(--status-color, var(--req-border));
    background: var(--req-surface);
}

.request-row--skeleton .request-row-main {
    gap: 0.34rem;
}

.requests-list {
    display: flex;
    flex-direction: column;
    gap: 0.55rem;
}

.request-row {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(8rem, 11rem) 1rem;
    align-items: center;
    gap: 1.15rem;
    min-width: 0;
    padding: 0.85rem 1rem;
    border: 1px solid var(--req-border);
    border-left: 3px solid var(--status-color, var(--req-border));
    border-radius: 12px;
    background: var(--req-surface);
    cursor: pointer;
    transition: border-color 0.16s ease, background-color 0.16s ease;
}

.request-row:hover {
    border-color: color-mix(in srgb, var(--p-primary-color) 42%, var(--req-border));
    border-left-color: var(--status-color, var(--req-border));
    background: var(--req-hover);
}

.request-row:focus-visible {
    outline: 2px solid var(--p-primary-color);
    outline-offset: 2px;
}

.request-row-main {
    display: flex;
    flex-direction: column;
    gap: 0.18rem;
    min-width: 0;
}

.request-row-top {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    flex-wrap: wrap;
}

.request-row-top .request-number {
    font-size: 0.74rem;
}

.request-row-title {
    overflow: hidden;
    margin: 0;
    font-size: 0.95rem;
    font-weight: 600;
    line-height: 1.35;
    letter-spacing: -0.01em;
    text-overflow: ellipsis;
    white-space: nowrap;
}

.request-row-desc {
    overflow: hidden;
    margin: 0;
    color: var(--req-muted);
    font-size: 0.8rem;
    line-height: 1.4;
    text-overflow: ellipsis;
    white-space: nowrap;
}

.request-row-service {
    display: flex;
    align-items: center;
    gap: 0.3rem;
    min-width: 0;
    overflow: hidden;
    color: var(--req-muted);
    font-size: 0.78rem;
    text-overflow: ellipsis;
    white-space: nowrap;
}

.request-row-service i {
    flex: 0 0 auto;
    font-size: 0.68rem;
}

.request-row-meta {
    display: flex;
    align-items: center;
    gap: 0.55rem;
    min-width: 0;
    flex-wrap: wrap;
}

.request-row-meta .request-priority {
    flex: 0 0 auto;
}

.request-row-executor {
    display: flex;
    align-items: center;
    justify-content: flex-end;
    gap: 0.42rem;
    max-width: 13rem;
    min-width: 0;
}

.request-row-executor .request-executor-name {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
}

.request-row-chevron {
    color: var(--req-muted);
    font-size: 0.8rem;
    transition: transform 0.16s ease, color 0.16s ease;
}

.request-row:hover .request-row-chevron {
    transform: translateX(2px);
    color: var(--p-primary-color);
}

.request-docs {
    display: inline-flex;
    align-items: center;
    gap: 0.2rem;
    color: var(--req-muted);
    font-size: 0.72rem;
    font-variant-numeric: tabular-nums;
}

.request-docs i {
    font-size: 0.68rem;
}

.requests-footer {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 1rem;
    flex-wrap: wrap;
    padding-top: 0.15rem;
}

.requests-range {
    color: var(--req-muted);
    font-size: 0.81rem;
    font-variant-numeric: tabular-nums;
}

.requests-pager {
    display: flex;
    align-items: center;
    gap: 0.25rem;
}

.pager-btn {
    display: grid;
    place-items: center;
    width: 2rem;
    height: 2rem;
    padding: 0;
    border: 1px solid var(--req-border);
    border-radius: 8px;
    background: var(--req-surface);
    color: var(--p-text-color);
    cursor: pointer;
    transition: border-color 0.15s ease, color 0.15s ease;
}

.pager-btn i {
    font-size: 0.76rem;
}

.pager-btn:hover:not(:disabled) {
    border-color: var(--p-primary-color);
    color: var(--p-primary-color);
}

.pager-btn:disabled {
    opacity: 0.4;
    cursor: default;
}

.requests-page-label {
    min-width: 4rem;
    color: var(--req-muted);
    font-size: 0.81rem;
    font-variant-numeric: tabular-nums;
    text-align: center;
}

.requests-page-size {
    display: flex;
    align-items: center;
    gap: 0.55rem;
    color: var(--req-muted);
    font-size: 0.79rem;
}

.requests-page-size-label {
    white-space: nowrap;
}

.page-size-switch {
    display: inline-flex;
    align-items: center;
    gap: 0.1rem;
    padding: 0.15rem;
    border: 1px solid var(--req-border);
    border-radius: 9px;
    background: var(--req-surface-muted);
}

.page-size-option {
    min-width: 1.75rem;
    height: 1.7rem;
    padding: 0 0.35rem;
    border: 0;
    border-radius: 6px;
    background: transparent;
    color: var(--req-muted);
    font-size: 0.76rem;
    font-weight: 650;
    font-variant-numeric: tabular-nums;
    cursor: pointer;
    transition: background-color 0.15s ease, color 0.15s ease, box-shadow 0.15s ease;
}

.page-size-option:hover {
    color: var(--p-text-color);
}

.page-size-option.active {
    background: var(--p-bg-color-1);
    color: var(--p-primary-color);
    box-shadow: 0 1px 2px rgba(0, 0, 0, 0.08);
}

.requests-empty {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 0.4rem;
    padding: 3rem 1.5rem;
    border: 1px dashed var(--req-border-strong);
    border-radius: var(--req-radius);
    background: var(--req-surface);
    text-align: center;
}

.requests-empty-icon {
    display: grid;
    place-items: center;
    width: 3rem;
    height: 3rem;
    margin-bottom: 0.35rem;
    border-radius: var(--req-radius);
    background: color-mix(in srgb, var(--p-primary-color) 11%, transparent);
    color: var(--p-primary-color);
}

.requests-empty-icon i {
    font-size: 1.25rem;
}

.requests-empty strong {
    font-size: 1rem;
}

.requests-empty > span {
    max-width: 26rem;
    color: var(--req-muted);
    font-size: 0.85rem;
    line-height: 1.45;
}

.requests-empty-actions {
    display: flex;
    justify-content: center;
    gap: 0.5rem;
    flex-wrap: wrap;
    margin-top: 0.65rem;
}

@media (max-width: 900px) {
    .requests-toolbar-actions {
        width: 100%;
        justify-content: flex-end;
    }

    .requests-search {
        flex: 1 1 100%;
        order: 1;
        width: auto;
        max-width: none;
    }

    .view-switch,
    .requests-filter-wrap,
    .requests-toolbar-actions > .requests-icon-btn,
    .requests-create {
        order: 2;
    }
}

@media (prefers-reduced-motion: reduce) {
    .requests-filters-expand-enter-active,
    .requests-filters-expand-leave-active,
    .view-switch::before {
        transition: none;
    }
}

@media (max-width: 767px) {
    .content {
        height: auto;
        min-height: 100%;
    }

    .content-wrap {
        height: auto;
        padding-bottom: 5.5rem;
    }

    .requests-layout {
        --req-gap: 0.85rem;
        gap: var(--req-gap);
    }

    .requests-status-filter {
        flex-wrap: nowrap;
        overflow-x: auto;
        padding-right: 1.25rem;
        -webkit-overflow-scrolling: touch;
        overscroll-behavior-x: contain;
        scroll-snap-type: x proximity;
        mask-image: linear-gradient(to right, #000 calc(100% - 1.25rem), transparent);
        -webkit-mask-image: linear-gradient(to right, #000 calc(100% - 1.25rem), transparent);
    }

    .requests-status-filter .status-chip {
        flex: 0 0 auto;
        scroll-snap-align: start;
    }

    .requests-toolbar {
        position: relative;
    }

    .requests-heading {
        max-width: calc(100% - 3.25rem);
    }

    .requests-toolbar-actions {
        flex-wrap: nowrap;
        align-items: center;
        gap: 0.45rem;
    }

    .requests-search {
        flex: 1 1 auto;
        order: 1;
        width: auto;
        min-width: 0;
        max-width: none;
    }

    .view-switch {
        display: none;
    }

    .requests-filter-wrap {
        order: 2;
    }

    .requests-toolbar-actions > .requests-icon-btn {
        order: 3;
    }

    .requests-title {
        font-size: 1.35rem;
    }

    .requests-create {
        position: absolute;
        top: 0;
        right: 0;
        order: 0;
        width: 2.55rem;
        padding: 0;
    }

    .requests-create :deep(.p-button-label) {
        display: none;
    }

    .requests-filters-grid {
        grid-template-columns: 1fr;
        gap: 0.95rem;
    }

    .filter-chip-row--services {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
    }

    .filter-chip-row--services .filter-chip {
        justify-content: center;
        white-space: normal;
        text-align: center;
        line-height: 1.2;
    }

    .filter-chip-row--services .filter-chip--all {
        justify-self: start;
        padding-inline: 0.9rem;
    }

    .requests-footer {
        justify-content: center;
        gap: 0.75rem;
    }

    .requests-range {
        width: 100%;
        text-align: center;
    }

    .requests-page-size {
        display: none;
    }

    .requests-card-list {
        grid-template-columns: 1fr;
    }

    .request-card {
        padding: 1.1rem 0.9rem;
    }

    .request-row {
        grid-template-columns: minmax(0, 1fr);
        gap: 0.25rem;
        padding: 0.8rem 0.9rem;
    }

    .request-row-main {
        display: contents;
    }

    .request-row-title {
        display: -webkit-box;
        overflow: hidden;
        white-space: normal;
        -webkit-box-orient: vertical;
        -webkit-line-clamp: 2;
    }

    .request-row-desc {
        display: -webkit-box;
        overflow: hidden;
        white-space: normal;
        -webkit-box-orient: vertical;
        -webkit-line-clamp: 2;
    }

    .request-row-chevron {
        display: none;
    }

    .request-row-executor {
        display: none;
    }

    .requests-empty {
        padding: 2.25rem 1rem;
    }
}

@media (prefers-reduced-motion: reduce) {
    .requests-progress::after,
    .request-card.is-new,
    .request-row.is-new {
        animation: none;
    }

    .request-card,
    .request-card-chevron,
    .status-chip,
    .view-switch-btn,
    .pager-btn {
        transition: none;
    }
}

/* Admin-specific additions */
@media (min-width: 768px) {
    .requests-filters-grid {
        grid-template-columns: minmax(9rem, 0.7fr) minmax(10rem, 1.3fr) minmax(16rem, 2fr);
    }

    .filter-field--wide {
        grid-column: auto;
    }
}

.filter-user-control {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    min-width: 0;
}

.filter-user-control :deep(.p-autocomplete) {
    flex: 1;
    min-width: 0;
    width: 100%;
}

.filter-user-control :deep(.p-autocomplete-input) {
    width: 100%;
}

.requests-filters :deep(.p-autocomplete) {
    width: 100%;
}

.request-meta-person {
    max-width: min(18rem, 100%);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
}

.request-row-person {
    display: inline-flex;
    align-items: center;
    gap: 0.3rem;
    min-width: 0;
    max-width: 16rem;
    overflow: hidden;
    color: var(--req-muted);
    font-size: 0.78rem;
    text-overflow: ellipsis;
    white-space: nowrap;
}

.request-row-person i {
    flex: 0 0 auto;
    font-size: 0.68rem;
}

.request-row-meta .request-row-person {
    flex: 0 1 auto;
}
</style>

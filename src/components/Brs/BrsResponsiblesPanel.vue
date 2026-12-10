<template>
    <section class="brs-panel">
        <div class="brs-panel-head">
            <div class="brs-panel-copy">
                <h2>Ответственные</h2>
                <p>Назначьте сотрудников, которые будут видеть заявки выбранной категории.</p>
            </div>
            <Tag :value="`${assignedCount} с ответственным`" severity="secondary" />
        </div>

        <div class="brs-note">
            <i class="pi pi-users"></i>
            <div>
                <strong>Как это работает</strong>
                <p>Ответственный получает доступ к заявкам категории. Можно назначить нескольких сотрудников.</p>
            </div>
        </div>

        <div v-if="loading" class="brs-skeleton-list" aria-label="Загрузка ответственных">
            <Skeleton v-for="index in 5" :key="index" height="4.25rem" border-radius="14px" />
        </div>

        <div v-else-if="error" class="brs-state brs-state--error">
            <span class="brs-state-icon"><i class="pi pi-exclamation-triangle"></i></span>
            <strong>Категории не загрузились</strong>
            <p>{{ errorDetail || 'Проверьте соединение и попробуйте снова.' }}</p>
            <Button label="Повторить" icon="pi pi-refresh" outlined @click="$emit('retry')" />
        </div>

        <div v-else-if="!nodes.length" class="brs-state">
            <span class="brs-state-icon"><i class="pi pi-users"></i></span>
            <strong>Сначала создайте категории</strong>
            <p>Ответственных можно назначать только существующим категориям.</p>
        </div>

        <div v-else class="brs-tree" role="tree">
            <BrsResponsibleNode
                v-for="node in nodes"
                :key="node.key"
                :node="node"
                :expanded-keys="expandedKeys"
                :failed-keys="failedKeys"
                :can-update="canUpdate"
                :manager-options="managerOptions"
                :search-query="responsibleQuery"
                :options-loading="responsibleLoading"
                :options-count="responsibleCount"
                :options-page="responsiblePage"
                :options-total-pages="responsibleTotalPages"
                @toggle="$emit('toggle', $event)"
                @filter="onResponsibleFilter"
                @change="onResponsibleChange"
                @hide="onResponsibleHide"
                @load-more="loadMoreResponsibles"
            />
        </div>

        <p class="brs-panel-hint">
            <i class="pi pi-info-circle"></i>
            После назначения не забудьте сохранить изменения в шапке.
        </p>
    </section>
</template>

<script setup>
import { computed, onUnmounted, ref } from 'vue';
import { useToast } from 'primevue/usetoast';
import { getApiErrorMessage } from '@/utils/apiErrors.js';
import { searchBrsUsers } from '@/api/brs.js';
import { collectCategoryNodes, managerOptionFromUser } from '@/utils/brsTree.js';

const RESPONSIBLE_MIN_QUERY = 3;
const RESPONSIBLE_PAGE_SIZE = 30;

const props = defineProps({
    nodes: { type: Array, default: () => [] },
    expandedKeys: { type: Object, default: () => ({}) },
    failedKeys: { type: Set, default: () => new Set() },
    loading: { type: Boolean, default: false },
    error: { type: Boolean, default: false },
    errorDetail: { type: String, default: '' },
    canUpdate: { type: Boolean, default: false },
});

defineEmits(['toggle', 'retry']);

const toast = useToast();
const responsibleOptions = ref([]);
const responsibleQuery = ref('');
const responsibleLoading = ref(false);
const responsiblePage = ref(0);
const responsibleTotalPages = ref(0);
const responsibleCount = ref(0);
let responsibleRequestId = 0;
let searchTimer = null;

const assignedCount = computed(() => (
    collectCategoryNodes(props.nodes).filter((node) => node.data.responsibleIds?.length).length
));

const managerOptions = computed(() => {
    const byId = new Map();

    collectCategoryNodes(props.nodes).forEach((node) => {
        (node.data.managers || []).forEach((manager) => byId.set(manager.id, manager));
    });

    responsibleOptions.value.forEach((manager) => byId.set(manager.id, manager));
    return [...byId.values()];
});

const fetchResponsibles = async ({ append = false } = {}) => {
    if (responsibleQuery.value.length < RESPONSIBLE_MIN_QUERY) return;

    const requestId = ++responsibleRequestId;
    const page = append ? responsiblePage.value + 1 : 1;

    responsibleLoading.value = true;

    try {
        const response = await searchBrsUsers(responsibleQuery.value, page, RESPONSIBLE_PAGE_SIZE);

        if (requestId !== responsibleRequestId) return;

        const fetched = (response.data?.entities || []).map(managerOptionFromUser);

        responsibleOptions.value = append ? mergeOptions(responsibleOptions.value, fetched) : fetched;
        responsiblePage.value = Number(response.data?.page) || page;
        responsibleTotalPages.value = Number(response.data?.countPages) || 0;
        responsibleCount.value = Number(response.data?.countEntities) || 0;
    } catch (requestError) {
        if (requestId !== responsibleRequestId) return;

        if (!append) {
            responsibleOptions.value = [];
            responsibleTotalPages.value = 0;
            responsibleCount.value = 0;
        }

        toast.add({
            severity: 'error',
            summary: 'Не удалось найти пользователей',
            detail: getApiErrorMessage(requestError),
            life: 4000,
        });
    } finally {
        if (requestId === responsibleRequestId) responsibleLoading.value = false;
    }
};

const scheduleSearch = () => {
    if (searchTimer) clearTimeout(searchTimer);
    searchTimer = setTimeout(() => fetchResponsibles({ append: false }), 300);
};

const onResponsibleFilter = (event) => {
    responsibleQuery.value = String(event?.value ?? '').trim();
    responsiblePage.value = 0;
    responsibleTotalPages.value = 0;

    if (responsibleQuery.value.length < RESPONSIBLE_MIN_QUERY) {
        if (searchTimer) clearTimeout(searchTimer);
        responsibleRequestId += 1;
        responsibleOptions.value = [];
        responsibleCount.value = 0;
        responsibleLoading.value = false;
        return;
    }

    scheduleSearch();
};

const loadMoreResponsibles = () => {
    if (responsibleLoading.value) return;
    if (responsibleQuery.value.length < RESPONSIBLE_MIN_QUERY) return;
    if (responsiblePage.value >= responsibleTotalPages.value) return;

    fetchResponsibles({ append: true });
};

const onResponsibleChange = (node) => {
    if (!node?.data) return;

    const byId = new Map((node.data.managers || []).map((manager) => [manager.id, manager]));
    managerOptions.value.forEach((manager) => byId.set(manager.id, manager));
    node.data.managers = (node.data.responsibleIds || [])
        .map((id) => byId.get(id))
        .filter(Boolean);
};

const onResponsibleHide = () => {
    if (searchTimer) clearTimeout(searchTimer);
    responsibleRequestId += 1;
    responsibleQuery.value = '';
    responsibleOptions.value = [];
    responsiblePage.value = 0;
    responsibleTotalPages.value = 0;
    responsibleCount.value = 0;
    responsibleLoading.value = false;
};

onUnmounted(() => {
    if (searchTimer) clearTimeout(searchTimer);
    responsibleRequestId += 1;
});

const mergeOptions = (existing, fetched) => {
    const byId = new Map(existing.map((item) => [item.id, item]));
    fetched.forEach((item) => byId.set(item.id, item));
    return [...byId.values()];
};
</script>

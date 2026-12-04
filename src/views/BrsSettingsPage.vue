<template>
    <main class="brs-settings-page">
        <section v-if="loading" class="brs-settings-shell brs-settings-state">
            <ProgressSpinner style="width: 2.5rem; height: 2.5rem;" />
            <h4>Загрузка настроек БРС…</h4>
        </section>

        <section v-else-if="error" class="brs-settings-shell brs-settings-state">
            <i class="pi pi-exclamation-triangle"></i>
            <h4>Не удалось загрузить настройки БРС</h4>
            <p>{{ errorDetail || 'Попробуйте позже.' }}</p>
            <Button label="Повторить" icon="pi pi-refresh" outlined @click="loadRoots" />
        </section>

        <section v-else class="brs-settings-shell">
            <header class="brs-settings-header">
                <div class="brs-settings-copy">
                    <Tag rounded severity="info">Администрирование</Tag>
                    <h2>Настройка БРС</h2>
                    <p>Категории, подкатегории, ответственные и подключение внешних систем.</p>
                </div>
                <Button
                    v-if="canUpdateCategory"
                    label="Сохранить изменения"
                    icon="pi pi-save"
                    :loading="saving"
                    :disabled="loading"
                    @click="saveSettings"
                />
            </header>

            <nav class="brs-tabs" role="tablist" aria-label="Настройки БРС">
                <button
                    v-for="tab in tabs"
                    :key="tab.value"
                    type="button"
                    role="tab"
                    class="brs-tab"
                    :class="{ 'brs-tab-active': activeTab === tab.value }"
                    :aria-selected="activeTab === tab.value"
                    @click="activeTab = tab.value"
                >
                    <i :class="tab.icon"></i>
                    <span>{{ tab.label }}</span>
                </button>
            </nav>

            <section v-if="activeTab === 'categories'" class="brs-panel">
                <div class="brs-panel-head">
                    <div>
                        <h3>Настройка категорий</h3>
                        <p>Иерархия направлений БРС. У каждой категории свои баллы и статус.</p>
                    </div>
                    <div class="brs-panel-actions">
                        <Tag :value="`Загружено: ${loadedCategoriesCount}`" severity="contrast" />
                        <Button
                            v-if="canCreateCategory"
                            label="Добавить группу"
                            icon="pi pi-folder-plus"
                            size="small"
                            @click="openCategoryDialog(null, true)"
                        />
                    </div>
                </div>

                <TreeTable
                    :value="rootNodes"
                    dataKey="key"
                    lazy
                    :loading="treeLoading || loading"
                    :expandedKeys="expandedKeys"
                    scrollable
                    scrollHeight="60vh"
                    class="brs-tree-table"
                    @node-expand="onNodeExpand"
                    @node-collapse="onNodeCollapse"
                >
                    <Column header="Категория" expander>
                        <template #body="{ node }">
                            <div class="brs-tree-name">
                                <div class="brs-category-icon brs-category-icon-sm">
                                    <i :class="node.data.isGroup ? 'pi pi-folder' : 'pi pi-tag'"></i>
                                </div>
                                <div class="brs-tree-name-fields">
                                    <InputText
                                        v-model="node.data.name"
                                        class="brs-name-input"
                                        :disabled="!canUpdateCategory"
                                    />
                                    <div class="brs-tree-meta">
                                        <span v-if="node.data.createdAt">
                                            Создана {{ formatCategoryDate(node.data.createdAt) }}
                                        </span>
                                        <span v-if="node.loaded && node.children?.length">
                                            {{ childCategoryLabel(node.children.length) }}
                                        </span>
                                    </div>
                                </div>
                            </div>
                        </template>
                    </Column>

                    <Column header="Баллы" style="width: 9rem">
                        <template #body="{ node }">
                            <InputNumber
                                v-if="!node.data.isGroup"
                                v-model="node.data.score"
                                :min="0"
                                :max="1000"
                                :useGrouping="false"
                                :disabled="!canUpdateCategory"
                                class="brs-number"
                                inputClass="brs-number-input"
                            />
                            <span v-else class="brs-empty-value">—</span>
                        </template>
                    </Column>

                    <Column header="Срок жизни, мес." style="width: 11rem">
                        <template #body="{ node }">
                            <InputNumber
                                v-if="!node.data.isGroup"
                                v-model="node.data.scoreLifeTime"
                                :min="0"
                                :useGrouping="false"
                                :disabled="!canUpdateCategory"
                                class="brs-number"
                                inputClass="brs-number-input"
                            />
                            <span v-else class="brs-empty-value">—</span>
                        </template>
                    </Column>

                    <Column header="Статус" style="width: 12rem">
                        <template #body="{ node }">
                            <div class="brs-tree-status">
                                <Tag
                                    :value="node.data.isActive ? 'Активна' : 'Отключена'"
                                    :severity="node.data.isActive ? 'success' : 'secondary'"
                                />
                                <ToggleSwitch v-model="node.data.isActive" :disabled="!canUpdateCategory" />
                            </div>
                        </template>
                    </Column>

                    <Column header="Действия" style="width: 9rem">
                        <template #body="{ node }">
                            <div v-if="canCreateCategory && node.data.isGroup" class="brs-tree-actions">
                                <Button
                                    icon="pi pi-folder"
                                    severity="secondary"
                                    text
                                    rounded
                                    size="small"
                                    title="Добавить группу"
                                    @click="openCategoryDialog(node.data, true)"
                                />
                                <Button
                                    icon="pi pi-tag"
                                    severity="secondary"
                                    text
                                    rounded
                                    size="small"
                                    title="Добавить категорию"
                                    @click="openCategoryDialog(node.data, false)"
                                />
                            </div>
                        </template>
                    </Column>
                </TreeTable>
            </section>

            <section v-else-if="activeTab === 'responsibles'" class="brs-panel">
                <div class="brs-panel-head">
                    <div>
                        <h3>Настройка ответственных по категориям</h3>
                        <p>Сотрудники, которые проверяют и подтверждают достижения студентов.</p>
                    </div>
                    <Tag :value="`Назначений: ${responsibleAssignmentsCount}`" severity="contrast" />
                </div>

                <div class="brs-hint">
                    <i class="pi pi-info-circle"></i>
                    <span>
                        Ответственные назначаются отдельно для каждой категории и подкатегории.
                        Введите минимум 3 символа — подгружаем по 10 пользователей.
                    </span>
                </div>

                <TreeTable
                    :value="rootNodes"
                    dataKey="key"
                    lazy
                    :loading="treeLoading || loading"
                    :expandedKeys="expandedKeys"
                    scrollable
                    scrollHeight="58vh"
                    class="brs-tree-table brs-responsibles-table"
                    @node-expand="onNodeExpand"
                    @node-collapse="onNodeCollapse"
                >
                    <Column header="Категория" expander>
                        <template #body="{ node }">
                            <div class="brs-tree-name">
                                <div class="brs-category-icon brs-category-icon-sm">
                                    <i :class="node.data.isGroup ? 'pi pi-folder' : 'pi pi-tag'"></i>
                                </div>
                                <div class="brs-tree-name-fields">
                                    <strong class="brs-responsible-name">{{ node.data.name }}</strong>
                                    <div class="brs-tree-meta">
                                        <Tag
                                            :value="`${node.data.responsibleIds.length}`"
                                            severity="secondary"
                                            rounded
                                        />
                                    </div>
                                </div>
                            </div>
                        </template>
                    </Column>

                    <Column header="Ответственные" style="width: 70%">
                        <template #body="{ node }">
                            <MultiSelect
                                v-model="node.data.responsibleIds"
                                :options="managerOptions"
                                optionLabel="fullName"
                                optionValue="id"
                                filter
                                reset-filter-on-hide
                                display="chip"
                                placeholder="Ответственные не назначены"
                                class="w-100 brs-responsibles-select"
                                :disabled="!canUpdateCategory"
                                @filter="onResponsibleFilter"
                                @change="onResponsibleChange(node)"
                                @hide="onResponsibleHide"
                            >
                                <template #footer>
                                    <div class="brs-responsibles-footer">
                                        <span
                                            v-if="responsibleQuery.length < RESPONSIBLE_MIN_QUERY"
                                            class="brs-responsibles-footer-hint"
                                        >
                                            Введите минимум 3 символа
                                        </span>
                                        <template v-else>
                                            <span class="brs-responsibles-footer-count">
                                                Найдено: {{ responsibleCount }} · загружено: {{ responsibleOptions.length }}
                                            </span>
                                            <Button
                                                v-if="responsiblePage < responsibleTotalPages"
                                                label="Загрузить ещё"
                                                icon="pi pi-angle-down"
                                                severity="secondary"
                                                text
                                                size="small"
                                                :loading="responsibleLoading"
                                                @click.stop="loadMoreResponsibles"
                                            />
                                        </template>
                                    </div>
                                </template>
                            </MultiSelect>
                        </template>
                    </Column>
                </TreeTable>
            </section>

            <section v-else class="brs-panel">
                <div class="brs-panel-head">
                    <div>
                        <h3>Подключение систем</h3>
                        <p>Клиенты, которые передают достижения студентов в БРС.</p>
                    </div>
                    <div class="brs-panel-actions">
                        <Tag
                            :value="`${activeClientsCount} из ${clients.length} активно`"
                            severity="contrast"
                        />
                        <Button
                            v-if="canCreateClient"
                            label="Добавить систему"
                            icon="pi pi-plus"
                            size="small"
                            @click="openClientDialog()"
                        />
                    </div>
                </div>

                <div v-if="clientsLoading" class="brs-settings-state brs-settings-state-inline">
                    <ProgressSpinner style="width: 2rem; height: 2rem;" />
                    <span>Загрузка систем…</span>
                </div>

                <div v-else-if="!clients.length" class="brs-settings-state brs-settings-state-inline">
                    <i class="pi pi-inbox"></i>
                    <span>Системы пока не подключены.</span>
                </div>

                <div v-else class="brs-integration-grid">
                    <article
                        v-for="client in clients"
                        :key="client.id"
                        class="brs-integration-card"
                    >
                        <div class="brs-integration-head">
                            <div class="brs-category-icon">
                                <i class="pi pi-server"></i>
                            </div>
                            <div class="brs-integration-copy">
                                <h4>{{ client.name }}</h4>
                                <div class="brs-client-key">
                                    <span class="brs-client-key-label">Ключ доступа</span>
                                    <code class="brs-client-key-value">{{ client.key }}</code>
                                    <Button
                                        icon="pi pi-copy"
                                        severity="secondary"
                                        text
                                        rounded
                                        size="small"
                                        title="Скопировать ключ"
                                        @click="copyClientKey(client)"
                                    />
                                </div>
                            </div>
                            <Tag
                                :value="client.isActive ? 'Активна' : 'Отключена'"
                                :severity="client.isActive ? 'success' : 'secondary'"
                            />
                        </div>

                        <div class="brs-integration-footer">
                            <label class="brs-client-toggle">
                                <span>Использовать данные системы</span>
                                <ToggleSwitch
                                    :modelValue="client.isActive"
                                    :disabled="!canUpdateClient"
                                    @update:modelValue="(value) => toggleClientActive(client, value)"
                                />
                            </label>
                            <div class="brs-client-actions">
                                <Button
                                    v-if="canUpdateClient"
                                    icon="pi pi-pencil"
                                    severity="secondary"
                                    text
                                    rounded
                                    size="small"
                                    title="Редактировать систему"
                                    @click="openClientDialog(client)"
                                />
                                <Button
                                    v-if="canDeleteClient"
                                    icon="pi pi-trash"
                                    severity="danger"
                                    text
                                    rounded
                                    size="small"
                                    title="Удалить систему"
                                    @click="openDeleteClientDialog(client)"
                                />
                            </div>
                        </div>
                    </article>
                </div>
            </section>
        </section>

        <Dialog
            v-model:visible="categoryDialog.visible"
            modal
            :header="categoryDialogTitle"
            :style="{ width: '32rem', maxWidth: 'calc(100vw - 2rem)' }"
        >
            <div class="brs-dialog-form">
                <div class="brs-dialog-field">
                    <label for="brs-category-name">Название</label>
                    <InputText
                        id="brs-category-name"
                        v-model="categoryDialog.name"
                        class="w-100"
                        autofocus
                        @keydown.enter="submitCategoryDialog"
                    />
                </div>

                <div v-if="!categoryDialog.isGroup" class="brs-dialog-field">
                    <label for="brs-category-score">Баллы</label>
                    <InputNumber
                        id="brs-category-score"
                        v-model="categoryDialog.score"
                        :min="0"
                        :max="1000"
                        :useGrouping="false"
                        class="w-100"
                        inputClass="brs-number-input"
                    />
                </div>

                <div v-if="!categoryDialog.isGroup" class="brs-dialog-field">
                    <label for="brs-category-lifetime">Срок жизни баллов, мес.</label>
                    <InputNumber
                        id="brs-category-lifetime"
                        v-model="categoryDialog.scoreLifeTime"
                        :min="0"
                        :useGrouping="false"
                        class="w-100"
                        inputClass="brs-number-input"
                    />
                </div>

                <p v-if="categoryDialog.isGroup" class="brs-dialog-note">
                    Группа не имеет баллов и срока жизни.
                </p>

                <div class="brs-dialog-toggle">
                    <div>
                        <span>Категория активна</span>
                        <small>Отключённая категория не участвует в расчёте БРС.</small>
                    </div>
                    <ToggleSwitch v-model="categoryDialog.isActive" />
                </div>

                <p v-if="categoryDialog.parentId" class="brs-dialog-note">
                    Будет добавлена в «{{ categoryDialogParentName }}».
                </p>
            </div>

            <template #footer>
                <Button
                    label="Отмена"
                    severity="secondary"
                    text
                    @click="categoryDialog.visible = false"
                />
                <Button
                    label="Добавить"
                    icon="pi pi-plus"
                    severity="success"
                    :loading="savingCategory"
                    :disabled="!canCreateCategory"
                    @click="submitCategoryDialog"
                />
            </template>
        </Dialog>

        <Dialog
            v-model:visible="clientDialog.visible"
            modal
            :header="clientDialog.id ? 'Редактирование системы' : 'Новая система'"
            :style="{ width: '32rem', maxWidth: 'calc(100vw - 2rem)' }"
        >
            <div class="brs-dialog-form">
                <div class="brs-dialog-field">
                    <label for="brs-client-name">Название</label>
                    <InputText
                        id="brs-client-name"
                        v-model="clientDialog.name"
                        class="w-100"
                        autofocus
                        @keydown.enter="submitClientDialog"
                    />
                </div>

                <div class="brs-dialog-field">
                    <label for="brs-client-key">Ключ доступа</label>
                    <InputText
                        id="brs-client-key"
                        v-model="clientDialog.key"
                        class="w-100"
                        @keydown.enter="submitClientDialog"
                    />
                </div>

                <div class="brs-dialog-toggle">
                    <div>
                        <span>Система активна</span>
                        <small>Отключённая система не передаёт данные в БРС.</small>
                    </div>
                    <ToggleSwitch v-model="clientDialog.isActive" />
                </div>
            </div>

            <template #footer>
                <Button
                    label="Отмена"
                    severity="secondary"
                    text
                    @click="clientDialog.visible = false"
                />
                <Button
                    :label="clientDialog.id ? 'Сохранить' : 'Добавить'"
                    :icon="clientDialog.id ? 'pi pi-check' : 'pi pi-plus'"
                    severity="success"
                    :loading="savingClient"
                    @click="submitClientDialog"
                />
            </template>
        </Dialog>

        <Dialog
            v-model:visible="deleteClientDialog.visible"
            modal
            header="Удаление системы"
            :style="{ width: '30rem', maxWidth: 'calc(100vw - 2rem)' }"
        >
            <div class="brs-delete-copy">
                <p>Удалить систему «{{ deleteClientDialog.client?.name }}»?</p>
                <p class="brs-delete-note">Действие нельзя отменить.</p>
            </div>

            <template #footer>
                <Button
                    label="Отмена"
                    severity="secondary"
                    text
                    @click="deleteClientDialog.visible = false"
                />
                <Button
                    label="Удалить"
                    icon="pi pi-trash"
                    severity="danger"
                    :loading="deletingClient"
                    @click="confirmDeleteClient"
                />
            </template>
        </Dialog>
    </main>
</template>

<script setup>
import { computed, onMounted, reactive, ref, watch } from 'vue';
import { debounce } from 'lodash';
import { useToast } from 'primevue/usetoast';
import { usePermissionStore } from '@/stores/permissions.js';
import { formatDateRuShort } from '@/utils/date.js';
import { getApiErrorMessage } from '@/utils/apiErrors.js';
import {
    getBrsCategories,
    createBrsCategory,
    updateBrsCategory,
    updateBrsCategoryManagers,
    getBrsClients,
    createBrsClient,
    updateBrsClient,
    deleteBrsClient,
    searchBrsUsers,
} from '@/api/brs.js';
import {
    createCategoryNode,
    findCategoryNode,
    collectCategoryNodes,
    managerOptionFromUser,
    snapshotCategory,
    snapshotClient,
    toClientModel,
} from '@/utils/brsTree.js';

const toast = useToast();
const permissionStore = usePermissionStore();

const hasPermission = (resource, action) => permissionStore.hasPermission(resource, action);
const canReadCategories = computed(() => hasPermission('Brs_Category_Manage', 'Read'));
const canCreateCategory = computed(() => hasPermission('Brs_Category_Manage', 'Create'));
const canUpdateCategory = computed(() => hasPermission('Brs_Category_Manage', 'Update'));
const canReadClients = computed(() => hasPermission('Brs_Client_Manage', 'Read'));
const canCreateClient = computed(() => hasPermission('Brs_Client_Manage', 'Create'));
const canUpdateClient = computed(() => hasPermission('Brs_Client_Manage', 'Update'));
const canDeleteClient = computed(() => hasPermission('Brs_Client_Manage', 'Delete'));

const allTabs = [
    { value: 'categories', label: 'Настройка категорий', icon: 'pi pi-tags', visible: canReadCategories },
    { value: 'responsibles', label: 'Настройка ответственных по категориям', icon: 'pi pi-users', visible: canReadCategories },
    { value: 'integrations', label: 'Подключение систем', icon: 'pi pi-link', visible: canReadClients },
];
const tabs = computed(() => allTabs.filter((tab) => tab.visible.value));
const activeTab = ref('');

watch(tabs, (value) => {
    if (!value.length) return;
    if (!value.some((tab) => tab.value === activeTab.value)) {
        activeTab.value = value[0].value;
    }
}, { immediate: true });

const rootNodes = ref([]);
const expandedKeys = ref({});
const loading = ref(false);
const treeLoading = ref(false);
const error = ref(false);
const errorDetail = ref('');
const saving = ref(false);
const savingCategory = ref(false);
const clients = ref([]);
const clientsLoading = ref(false);
const savingClient = ref(false);
const deletingClient = ref(false);
const RESPONSIBLE_PAGE_SIZE = 10;
const RESPONSIBLE_MIN_QUERY = 3;
const responsibleOptions = ref([]);
const responsibleLoading = ref(false);
const responsiblePage = ref(0);
const responsibleTotalPages = ref(0);
const responsibleCount = ref(0);
const responsibleQuery = ref('');
const categorySnapshots = new Map();
const clientSnapshots = new Map();

const loadedNodes = computed(() => collectCategoryNodes(rootNodes.value));
const loadedCategoriesCount = computed(() => loadedNodes.value.length);
const responsibleAssignmentsCount = computed(() => (
    loadedNodes.value.reduce((total, node) => total + (node.data.responsibleIds?.length || 0), 0)
));
const activeClientsCount = computed(() => clients.value.filter((client) => client.isActive).length);

const managerOptions = computed(() => {
    const map = new Map();

    loadedNodes.value.forEach((node) => {
        (node.data.managers || []).forEach((manager) => {
            if (manager?.id) {
                map.set(manager.id, managerOptionFromUser(manager));
            }
        });
    });

    responsibleOptions.value.forEach((option) => {
        if (option?.id) map.set(option.id, option);
    });

    return [...map.values()]
        .sort((left, right) => left.fullName.localeCompare(right.fullName, 'ru-RU'));
});

const fetchResponsibles = async ({ append = false } = {}) => {
    const query = responsibleQuery.value.trim();

    if (query.length < RESPONSIBLE_MIN_QUERY) {
        responsibleOptions.value = [];
        responsiblePage.value = 0;
        responsibleTotalPages.value = 0;
        responsibleCount.value = 0;
        responsibleLoading.value = false;
        return;
    }

    const nextPage = append ? responsiblePage.value + 1 : 1;
    responsibleLoading.value = true;

    try {
        const response = await searchBrsUsers(query, nextPage, RESPONSIBLE_PAGE_SIZE);
        const entities = Array.isArray(response.data?.entities) ? response.data.entities : [];
        const options = entities.map(managerOptionFromUser);

        responsibleOptions.value = append
            ? [...responsibleOptions.value, ...options]
            : options;
        responsiblePage.value = Number(response.data?.page) || nextPage;
        responsibleTotalPages.value = Number(response.data?.countPages) || 0;
        responsibleCount.value = Number(response.data?.countEntities) || 0;
    } catch (requestError) {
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
        responsibleLoading.value = false;
    }
};

const debouncedResponsibleSearch = debounce(() => fetchResponsibles({ append: false }), 300);

const onResponsibleFilter = (event) => {
    responsibleQuery.value = String(event?.value ?? '').trim();
    responsiblePage.value = 0;
    responsibleTotalPages.value = 0;

    if (responsibleQuery.value.length < RESPONSIBLE_MIN_QUERY) {
        debouncedResponsibleSearch.cancel();
        responsibleOptions.value = [];
        responsibleCount.value = 0;
        responsibleLoading.value = false;
        return;
    }

    debouncedResponsibleSearch();
};

const loadMoreResponsibles = () => {
    if (responsibleLoading.value) return;
    if (responsibleQuery.value.length < RESPONSIBLE_MIN_QUERY) return;
    if (responsiblePage.value >= responsibleTotalPages.value) return;

    fetchResponsibles({ append: true });
};

const onResponsibleChange = (node) => {
    if (!node?.data) return;

    const byId = new Map(managerOptions.value.map((option) => [option.id, option]));

    node.data.managers = (node.data.responsibleIds || [])
        .map((id) => byId.get(id))
        .filter(Boolean);
};

const onResponsibleHide = () => {
    debouncedResponsibleSearch.cancel();
    responsibleQuery.value = '';
    responsibleOptions.value = [];
    responsiblePage.value = 0;
    responsibleTotalPages.value = 0;
    responsibleCount.value = 0;
    responsibleLoading.value = false;
};

const loadRoots = async () => {
    loading.value = true;
    error.value = false;
    errorDetail.value = '';

    try {
        const response = await getBrsCategories({ page: 1, pageSize: 1000, isRoot: true });
        rootNodes.value = (response.data?.categories || []).map((category) => createCategoryNode(category));
        categorySnapshots.clear();
        rootNodes.value.forEach((node) => categorySnapshots.set(node.data.id, snapshotCategory(node.data)));
        expandedKeys.value = {};
    } catch (requestError) {
        error.value = true;
        errorDetail.value = getApiErrorMessage(requestError);
        toast.add({
            severity: 'error',
            summary: 'Не удалось загрузить категории',
            detail: errorDetail.value,
            life: 4000,
        });
    } finally {
        loading.value = false;
    }
};

const loadClients = async () => {
    clientsLoading.value = true;

    try {
        const response = await getBrsClients({ page: 1, pageSize: 1000 });
        clients.value = (response.data?.clients || []).map((client) => toClientModel(client));
        clientSnapshots.clear();
        clients.value.forEach((client) => clientSnapshots.set(client.id, snapshotClient(client)));
    } catch (requestError) {
        toast.add({
            severity: 'error',
            summary: 'Не удалось загрузить системы',
            detail: getApiErrorMessage(requestError),
            life: 4000,
        });
    } finally {
        clientsLoading.value = false;
    }
};

onMounted(() => {
    if (canReadCategories.value) loadRoots();
    if (canReadClients.value) loadClients();
});

const onNodeExpand = async (node) => {
    if (!node || !node.data?.isGroup) return;

    expandedKeys.value = { ...expandedKeys.value, [node.key]: true };
    if (node.loaded || node.leaf) return;

    treeLoading.value = true;

    try {
        const response = await getBrsCategories({ page: 1, pageSize: 1000, parentId: node.key });
        const children = (response.data?.categories || []).map((category) => createCategoryNode(category, node.key));
        node.children = children;
        node.loaded = true;
        node.leaf = false;
        rootNodes.value = [...rootNodes.value];
        children.forEach((child) => categorySnapshots.set(child.data.id, snapshotCategory(child.data)));
    } catch (requestError) {
        node.loaded = false;
        node.leaf = false;
        toast.add({
            severity: 'error',
            summary: 'Не удалось загрузить подкатегории',
            detail: getApiErrorMessage(requestError),
            life: 4000,
        });
    } finally {
        treeLoading.value = false;
    }
};

const onNodeCollapse = (node) => {
    if (!node) return;

    const next = { ...expandedKeys.value };
    delete next[node.key];
    expandedKeys.value = next;
};

const formatCategoryDate = (value) => formatDateRuShort(value, '');

const pluralize = (count, one, few, many) => {
    const mod10 = count % 10;
    const mod100 = count % 100;

    if (mod10 === 1 && mod100 !== 11) return one;
    if (mod10 >= 2 && mod10 <= 4 && (mod100 < 10 || mod100 >= 20)) return few;
    return many;
};

const childCategoryLabel = (count) => (
    `${count} ${pluralize(count, 'подкатегория', 'подкатегории', 'подкатегорий')}`
);

const categoryDialog = reactive({
    visible: false,
    parentId: null,
    isGroup: false,
    name: '',
    score: 100,
    scoreLifeTime: 12,
    isActive: true,
});

const clientDialog = reactive({
    visible: false,
    id: null,
    name: '',
    key: '',
    isActive: true,
});

const deleteClientDialog = reactive({
    visible: false,
    client: null,
});

const categoryDialogParentName = computed(() => (
    findCategoryNode(rootNodes.value, categoryDialog.parentId)?.data?.name || ''
));

const categoryDialogTitle = computed(() => {
    if (categoryDialog.isGroup) {
        return categoryDialog.parentId ? 'Новая подгруппа' : 'Новая группа';
    }

    return 'Новая категория';
});

const getSiblings = (parentId) => {
    if (!parentId) return rootNodes.value;
    return findCategoryNode(rootNodes.value, parentId)?.children || [];
};

const isValidScore = (value) => (
    value !== null
    && value !== undefined
    && value !== ''
    && Number.isFinite(Number(value))
    && Number(value) >= 0
    && Number(value) <= 1000
);

const isValidScoreLifeTime = (value) => (
    value === null
    || value === undefined
    || value === ''
    || (Number.isInteger(Number(value)) && Number(value) >= 0)
);

const hasSiblingWithName = (name, parentId, ignoredId = null) => {
    const normalizedName = name.toLocaleLowerCase('ru-RU');

    return getSiblings(parentId).some((node) => (
        node.data.id !== ignoredId
        && (node.data.name || '').trim().toLocaleLowerCase('ru-RU') === normalizedName
    ));
};

const openCategoryDialog = (parent = null, isGroup = false) => {
    categoryDialog.visible = true;
    categoryDialog.parentId = parent?.id ?? null;
    categoryDialog.isGroup = Boolean(isGroup);
    categoryDialog.name = '';
    categoryDialog.score = categoryDialog.isGroup ? null : 100;
    categoryDialog.scoreLifeTime = categoryDialog.isGroup ? null : 12;
    categoryDialog.isActive = true;
};

const submitCategoryDialog = async () => {
    if (!canCreateCategory.value) return;

    const name = categoryDialog.name.trim();

    if (!name) {
        toast.add({ severity: 'warn', summary: 'Проверьте название', detail: 'Название категории не может быть пустым.', life: 3500 });
        return;
    }

    if (hasSiblingWithName(name, categoryDialog.parentId)) {
        toast.add({ severity: 'warn', summary: 'Проверьте название', detail: 'Категория с таким названием уже существует на этом уровне.', life: 4000 });
        return;
    }

    if (!categoryDialog.isGroup && !isValidScore(categoryDialog.score)) {
        toast.add({ severity: 'warn', summary: 'Проверьте баллы', detail: 'Баллы должны быть числом от 0 до 1000.', life: 4000 });
        return;
    }

    if (!categoryDialog.isGroup && !isValidScoreLifeTime(categoryDialog.scoreLifeTime)) {
        toast.add({ severity: 'warn', summary: 'Проверьте срок жизни', detail: 'Срок жизни баллов должен быть целым неотрицательным числом.', life: 4000 });
        return;
    }

    savingCategory.value = true;

    try {
        const payload = {
            name,
            parentCategoryId: categoryDialog.parentId,
            isGroup: categoryDialog.isGroup,
            isActive: categoryDialog.isActive,
        };

        if (!categoryDialog.isGroup) {
            payload.score = Number(categoryDialog.score);
            payload.scoreLifeTime = categoryDialog.scoreLifeTime === null || categoryDialog.scoreLifeTime === ''
                ? null
                : Number(categoryDialog.scoreLifeTime);
        }

        const response = await createBrsCategory(payload);

        const node = createCategoryNode(response.data, categoryDialog.parentId);

        if (categoryDialog.parentId) {
            const parentNode = findCategoryNode(rootNodes.value, categoryDialog.parentId);

            if (parentNode) {
                parentNode.loaded = false;
                await onNodeExpand(parentNode);
            }
        } else {
            rootNodes.value.push(node);
            categorySnapshots.set(node.data.id, snapshotCategory(node.data));
        }

        categoryDialog.visible = false;
        toast.add({
            severity: 'success',
            summary: categoryDialog.isGroup ? 'Группа создана' : 'Категория создана',
            life: 3000,
        });
    } catch (requestError) {
        toast.add({
            severity: 'error',
            summary: categoryDialog.isGroup ? 'Не удалось создать группу' : 'Не удалось создать категорию',
            detail: getApiErrorMessage(requestError),
            life: 4000,
        });
    } finally {
        savingCategory.value = false;
    }
};

const validateCategories = () => {
    const namesByParent = new Map();

    for (const node of loadedNodes.value) {
        const data = node.data;
        const name = String(data.name ?? '').trim();

        if (!name) {
            return data.isGroup
                ? 'Название группы не может быть пустым.'
                : 'Название категории не может быть пустым.';
        }

        if (!data.isGroup && !isValidScore(data.score)) {
            return `Для категории «${name}» укажите баллы от 0 до 1000.`;
        }

        if (!data.isGroup && !isValidScoreLifeTime(data.scoreLifeTime)) {
            return `Для категории «${name}» укажите срок жизни баллов целым неотрицательным числом.`;
        }

        const parentKey = data.parentId ?? '__root__';
        const siblingNames = namesByParent.get(parentKey) || new Set();
        const normalizedName = name.toLocaleLowerCase('ru-RU');

        if (siblingNames.has(normalizedName)) {
            return `Название «${name}» повторяется на одном уровне.`;
        }

        siblingNames.add(normalizedName);
        namesByParent.set(parentKey, siblingNames);
    }

    return null;
};

const isSameIdSet = (left = [], right = []) => {
    const leftSet = new Set(left);
    const rightSet = new Set(right);

    if (leftSet.size !== rightSet.size) return false;

    for (const id of leftSet) {
        if (!rightSet.has(id)) return false;
    }

    return true;
};

const saveSettings = async () => {
    if (!canUpdateCategory.value) return;

    const validationError = validateCategories();

    if (validationError) {
        toast.add({
            severity: 'warn',
            summary: 'Проверьте настройки',
            detail: validationError,
            life: 4500,
        });
        return;
    }

    saving.value = true;

    try {
        const requests = [];

        for (const node of loadedNodes.value) {
            const data = node.data;
            const snapshot = categorySnapshots.get(data.id);
            if (!snapshot) continue;

            const payload = {};

            if (data.name !== snapshot.name) payload.name = data.name;
            if (Boolean(data.isActive) !== Boolean(snapshot.isActive)) payload.isActive = data.isActive;

            if (!data.isGroup) {
                if (Number(data.score ?? 0) !== Number(snapshot.score ?? 0)) payload.score = data.score;
                if (Number(data.scoreLifeTime ?? 0) !== Number(snapshot.scoreLifeTime ?? 0)) payload.scoreLifeTime = data.scoreLifeTime;
            }

            if (Object.keys(payload).length) {
                requests.push(updateBrsCategory(data.id, payload));
            }

            if (!isSameIdSet(data.responsibleIds, snapshot.responsibleIds)) {
                requests.push(updateBrsCategoryManagers(data.id, data.responsibleIds || []));
            }
        }

        await Promise.all(requests);
        loadedNodes.value.forEach((node) => categorySnapshots.set(node.data.id, snapshotCategory(node.data)));

        toast.add({ severity: 'success', summary: 'Настройки БРС сохранены', life: 3000 });
    } catch (requestError) {
        toast.add({ severity: 'error', summary: 'Не удалось сохранить настройки', detail: getApiErrorMessage(requestError), life: 4000 });
    } finally {
        saving.value = false;
    }
};

const findClientByName = (name, ignoredId = null) => {
    const normalized = name.trim().toLocaleLowerCase('ru-RU');

    return clients.value.find((client) => (
        client.id !== ignoredId && client.name.trim().toLocaleLowerCase('ru-RU') === normalized
    )) || null;
};

const findClientByKey = (key, ignoredId = null) => (
    clients.value.find((client) => (
        client.id !== ignoredId && client.key.trim() === key.trim()
    )) || null
);

const openClientDialog = (client = null) => {
    clientDialog.visible = true;
    clientDialog.id = client?.id ?? null;
    clientDialog.name = client?.name ?? '';
    clientDialog.key = client?.key ?? '';
    clientDialog.isActive = client?.isActive ?? true;
};

const submitClientDialog = async () => {
    const editing = Boolean(clientDialog.id);

    if (editing && !canUpdateClient.value) return;
    if (!editing && !canCreateClient.value) return;

    const name = clientDialog.name.trim();
    const key = clientDialog.key.trim();

    if (!name) {
        toast.add({ severity: 'warn', summary: 'Проверьте название', detail: 'Название системы не может быть пустым.', life: 3500 });
        return;
    }

    if (!key) {
        toast.add({ severity: 'warn', summary: 'Проверьте ключ', detail: 'Ключ доступа не может быть пустым.', life: 3500 });
        return;
    }

    if (findClientByName(name, clientDialog.id)) {
        toast.add({ severity: 'warn', summary: 'Проверьте название', detail: 'Система с таким названием уже существует.', life: 4000 });
        return;
    }

    if (findClientByKey(key, clientDialog.id)) {
        toast.add({ severity: 'warn', summary: 'Проверьте ключ', detail: 'Система с таким ключом доступа уже существует.', life: 4000 });
        return;
    }

    savingClient.value = true;

    try {
        if (editing) {
            const response = await updateBrsClient(clientDialog.id, {
                id: clientDialog.id,
                name,
                key,
                isActive: clientDialog.isActive,
            });
            const updated = toClientModel(response.data);
            const index = clients.value.findIndex((client) => client.id === updated.id);

            if (index >= 0) {
                clients.value[index] = updated;
            }

            clientSnapshots.set(updated.id, snapshotClient(updated));
        } else {
            const response = await createBrsClient({
                name,
                key,
                isActive: clientDialog.isActive,
            });
            const created = toClientModel(response.data);
            clients.value.push(created);
            clientSnapshots.set(created.id, snapshotClient(created));
        }

        clientDialog.visible = false;
        toast.add({ severity: 'success', summary: editing ? 'Система сохранена' : 'Система добавлена', life: 3000 });
    } catch (requestError) {
        toast.add({ severity: 'error', summary: 'Не удалось сохранить систему', detail: getApiErrorMessage(requestError), life: 4000 });
    } finally {
        savingClient.value = false;
    }
};

const toggleClientActive = async (client, value) => {
    if (!canUpdateClient.value) return;

    const previous = client.isActive;
    client.isActive = value;

    try {
        const response = await updateBrsClient(client.id, {
            id: client.id,
            name: client.name,
            key: client.key,
            isActive: value,
        });
        Object.assign(client, toClientModel(response.data));
        clientSnapshots.set(client.id, snapshotClient(client));
    } catch (requestError) {
        client.isActive = previous;
        toast.add({ severity: 'error', summary: 'Не удалось изменить систему', detail: getApiErrorMessage(requestError), life: 4000 });
    }
};

const copyClientKey = async (client) => {
    try {
        await navigator.clipboard.writeText(client.key);
        toast.add({ severity: 'success', summary: 'Ключ скопирован', detail: client.name, life: 2000 });
    } catch {
        toast.add({ severity: 'error', summary: 'Не удалось скопировать', detail: 'Буфер обмена недоступен.', life: 2500 });
    }
};

const openDeleteClientDialog = (client) => {
    deleteClientDialog.client = client;
    deleteClientDialog.visible = true;
};

const confirmDeleteClient = async () => {
    if (!canDeleteClient.value || !deleteClientDialog.client) return;

    deletingClient.value = true;

    try {
        await deleteBrsClient(deleteClientDialog.client.id);
        clients.value = clients.value.filter((client) => client.id !== deleteClientDialog.client.id);
        clientSnapshots.delete(deleteClientDialog.client.id);
        deleteClientDialog.visible = false;
        deleteClientDialog.client = null;
        toast.add({ severity: 'success', summary: 'Система удалена', life: 3000 });
    } catch (requestError) {
        toast.add({ severity: 'error', summary: 'Не удалось удалить систему', detail: getApiErrorMessage(requestError), life: 4000 });
    } finally {
        deletingClient.value = false;
    }
};
</script>

<style scoped>
.brs-settings-page {
    --brs-border: rgba(var(--p-blue-500-rgb), 0.14);
    min-height: 100%;
    padding: 10px;
}

.brs-settings-shell {
    display: flex;
    flex-direction: column;
    gap: 1.25rem;
    min-height: 100%;
    padding: 1.25rem;
    border: 1px solid var(--brs-border);
    border-radius: 20px;
    background:
        radial-gradient(1000px 220px at 0% 0%, rgba(var(--p-blue-500-rgb), 0.08), transparent 60%),
        linear-gradient(180deg, var(--p-bg-color-2) 0%, var(--p-bg-color-1) 100%);
    box-shadow: 0 16px 36px rgba(15, 23, 42, 0.06);
}

.brs-settings-state {
    align-items: center;
    justify-content: center;
    gap: 0.6rem;
    text-align: center;
    color: var(--p-grey-1);
    min-height: 40vh;
}

.brs-settings-state i {
    font-size: 1.8rem;
    color: var(--p-primary-color);
}

.brs-settings-state h4,
.brs-settings-state p {
    margin: 0;
}

.brs-settings-state-inline {
    min-height: 12rem;
}

.brs-settings-header {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 1rem;
    flex-wrap: wrap;
}

.brs-settings-copy h2 {
    margin: 0.75rem 0 0;
}

.brs-settings-copy p {
    margin: 0.4rem 0 0;
    max-width: 62ch;
    color: var(--p-text-muted-color, var(--p-grey-1));
}

.brs-tabs {
    display: flex;
    gap: 0.5rem;
    flex-wrap: wrap;
}

.brs-tab {
    display: inline-flex;
    align-items: center;
    gap: 0.45rem;
    min-height: 2.55rem;
    padding: 0.55rem 0.9rem;
    border: 1px solid var(--p-grey-4);
    border-radius: 999px;
    color: var(--p-text-muted-color, var(--p-grey-1));
    background: var(--p-bg-color-1);
    cursor: pointer;
    font-size: 0.82rem;
    font-weight: 700;
    text-align: left;
    transition: border-color 0.2s ease, background 0.2s ease, color 0.2s ease;
}

.brs-tab i {
    font-size: 0.9rem;
}

.brs-tab:hover,
.brs-tab-active {
    border-color: color-mix(in srgb, var(--p-primary-color) 55%, transparent);
    color: var(--p-primary-color);
    background: color-mix(in srgb, var(--p-primary-color) 13%, transparent);
}

.brs-panel {
    display: flex;
    flex-direction: column;
    gap: 1rem;
}

.brs-panel-head {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 1rem;
    flex-wrap: wrap;
}

.brs-panel-head h3 {
    margin: 0;
    font-size: 1.15rem;
    font-weight: 850;
    letter-spacing: -0.02em;
}

.brs-panel-head p {
    margin: 0.3rem 0 0;
    color: var(--p-text-muted-color, var(--p-grey-1));
}

.brs-panel-actions {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    flex-wrap: wrap;
}

.brs-hint {
    display: flex;
    align-items: flex-start;
    gap: 0.6rem;
    padding: 0.8rem 1rem;
    border: 1px dashed color-mix(in srgb, var(--p-primary-color) 32%, var(--p-grey-4));
    border-radius: 14px;
    color: var(--p-text-muted-color, var(--p-grey-1));
    background: color-mix(in srgb, var(--p-primary-color) 6%, transparent);
    font-size: 0.82rem;
    line-height: 1.45;
}

.brs-hint i {
    margin-top: 0.1rem;
    color: var(--p-primary-color);
}

.brs-tree-table {
    width: 100%;
    border-radius: 16px;
    overflow: hidden;
}

.brs-tree-table :deep(.p-treetable-table) {
    min-width: 760px;
}

.brs-tree-table :deep(.p-treetable-thead > tr > th) {
    padding: 0.7rem 0.75rem;
    background: color-mix(in srgb, var(--p-primary-color) 5%, var(--p-bg-color-2));
    color: var(--p-text-muted-color, var(--p-grey-1));
    font-size: 0.7rem;
    font-weight: 800;
    letter-spacing: 0.05em;
    text-transform: uppercase;
}

.brs-tree-table :deep(.p-treetable-tbody > tr > td) {
    padding: 0.65rem 0.75rem;
    vertical-align: middle;
}

.brs-tree-table :deep(.p-treetable-tbody > tr:focus) {
    outline: none;
}

.brs-responsibles-table :deep(.p-treetable-table) {
    min-width: 880px;
}

.brs-tree-name {
    display: flex;
    align-items: center;
    gap: 0.7rem;
    min-width: 0;
}

.brs-tree-name-fields {
    display: flex;
    flex: 1;
    flex-direction: column;
    gap: 0.2rem;
    min-width: 0;
}

.brs-name-input {
    width: 100%;
    min-width: 10rem;
    font-weight: 650;
}

.brs-tree-meta {
    display: flex;
    align-items: center;
    gap: 0.35rem 0.7rem;
    flex-wrap: wrap;
    min-height: 1rem;
    color: var(--p-text-muted-color, var(--p-grey-1));
    font-size: 0.68rem;
}

.brs-category-icon {
    display: grid;
    width: 2.7rem;
    height: 2.7rem;
    flex: 0 0 auto;
    place-items: center;
    border-radius: 13px;
    color: var(--p-primary-color);
    background: color-mix(in srgb, var(--p-primary-color) 13%, transparent);
}

.brs-category-icon-sm {
    width: 2.2rem;
    height: 2.2rem;
    border-radius: 11px;
}

.brs-category-icon i {
    font-size: 1.05rem;
}

.brs-number {
    width: 100%;
}

.brs-empty-value {
    display: inline-flex;
    align-items: center;
    min-height: 2.5rem;
    color: var(--p-text-muted-color, var(--p-grey-1));
    font-weight: 700;
}

.brs-number :deep(.p-inputnumber-input) {
    width: 100%;
}

.brs-tree-status {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    flex-wrap: wrap;
}

.brs-tree-actions {
    display: flex;
    align-items: center;
    gap: 0.15rem;
}

.brs-responsible-name {
    overflow: hidden;
    color: var(--p-text-color);
    font-size: 0.9rem;
    font-weight: 750;
    text-overflow: ellipsis;
    white-space: nowrap;
}

.brs-responsibles-footer {
    display: flex;
    flex-direction: column;
    gap: 0.4rem;
    padding: 0.5rem 0.75rem;
}

.brs-responsibles-footer-hint,
.brs-responsibles-footer-count {
    color: var(--p-text-muted-color, var(--p-grey-1));
    font-size: 0.78rem;
}

.brs-responsibles-footer :deep(.p-button) {
    width: 100%;
    justify-content: center;
}

.brs-client-key {
    display: flex;
    align-items: center;
    gap: 0.35rem;
    min-width: 0;
    margin-top: 0.35rem;
}

.brs-client-key-label {
    color: var(--p-text-muted-color, var(--p-grey-1));
    font-size: 0.68rem;
    font-weight: 700;
    letter-spacing: 0.04em;
    text-transform: uppercase;
    white-space: nowrap;
}

.brs-client-key-value {
    overflow: hidden;
    min-width: 0;
    padding: 0.15rem 0.45rem;
    border-radius: 7px;
    color: var(--p-text-color);
    background: color-mix(in srgb, var(--p-primary-color) 8%, transparent);
    font-family: var(--p-font-family, monospace);
    font-size: 0.76rem;
    text-overflow: ellipsis;
    white-space: nowrap;
}

.brs-client-toggle {
    display: inline-flex;
    align-items: center;
    gap: 0.6rem;
}

.brs-client-actions {
    display: inline-flex;
    align-items: center;
    gap: 0.15rem;
}

.brs-integration-grid {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 0.75rem;
}

.brs-integration-card {
    display: flex;
    flex-direction: column;
    gap: 0.85rem;
    padding: 1rem;
    border: 1px solid color-mix(in srgb, var(--p-primary-color) 18%, var(--p-grey-4));
    border-radius: 16px;
    background:
        linear-gradient(135deg, color-mix(in srgb, var(--p-primary-color) 6%, transparent), transparent 55%),
        var(--p-bg-color-1);
}

.brs-integration-head {
    display: grid;
    grid-template-columns: auto minmax(0, 1fr) auto;
    gap: 0.75rem;
    align-items: start;
}

.brs-integration-copy {
    min-width: 0;
}

.brs-integration-copy h4 {
    margin: 0.1rem 0 0;
    color: var(--p-text-color);
    font-size: 0.96rem;
    font-weight: 800;
    letter-spacing: -0.015em;
}

.brs-integration-copy p {
    margin: 0.25rem 0 0;
    color: var(--p-text-muted-color, var(--p-grey-1));
    font-size: 0.8rem;
    line-height: 1.4;
}

.brs-integration-footer {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 0.75rem;
    flex-wrap: wrap;
    padding-top: 0.75rem;
    border-top: 1px solid color-mix(in srgb, var(--p-primary-color) 12%, var(--p-grey-4));
    color: var(--p-text-muted-color, var(--p-grey-1));
    font-size: 0.8rem;
    font-weight: 650;
}

.brs-dialog-form {
    display: flex;
    flex-direction: column;
    gap: 1rem;
}

.brs-dialog-field {
    display: flex;
    flex-direction: column;
    gap: 0.4rem;
}

.brs-dialog-field label,
.brs-dialog-toggle span {
    color: var(--p-text-color);
    font-size: 0.78rem;
    font-weight: 750;
}

.brs-dialog-toggle {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 1rem;
    padding: 0.8rem 0.9rem;
    border: 1px solid color-mix(in srgb, var(--p-primary-color) 16%, var(--p-grey-4));
    border-radius: 12px;
}

.brs-dialog-toggle div {
    display: flex;
    flex-direction: column;
    gap: 0.25rem;
}

.brs-dialog-toggle small,
.brs-dialog-note,
.brs-delete-note {
    color: var(--p-text-muted-color, var(--p-grey-1));
    font-size: 0.76rem;
    line-height: 1.4;
}

.brs-dialog-note,
.brs-delete-note {
    margin: 0;
}

.brs-delete-copy {
    display: flex;
    flex-direction: column;
    gap: 0.65rem;
}

.brs-delete-copy p {
    margin: 0;
}

@media (max-width: 900px) {
    .brs-integration-grid {
        grid-template-columns: minmax(0, 1fr);
    }
}

@media (max-width: 760px) {
    .brs-settings-page {
        padding: 0.65rem;
    }

    .brs-settings-shell {
        padding: 1rem;
    }

    .brs-panel-head {
        align-items: stretch;
    }

    .brs-panel-actions {
        width: 100%;
    }

    .brs-panel-actions :deep(.p-button) {
        flex: 1;
    }

    .brs-tree-table :deep(.p-treetable-table) {
        min-width: 640px;
    }

    .brs-responsibles-table :deep(.p-treetable-table) {
        min-width: 760px;
    }

    .brs-integration-head {
        grid-template-columns: auto minmax(0, 1fr);
    }

    .brs-integration-head > :last-child {
        grid-column: 1 / -1;
        justify-self: start;
    }
}
</style>

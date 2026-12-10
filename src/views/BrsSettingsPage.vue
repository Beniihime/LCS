<template>
    <main class="brs-settings-page">
        <section class="brs-settings-shell">
            <header class="brs-settings-header">
                <div class="brs-settings-copy">
                    <span class="brs-eyebrow"><i class="pi pi-sliders-h"></i> Администрирование</span>
                    <h1>Настройка БРС</h1>
                    <p>Категории, ответственные и интеграции в одном месте.</p>
                </div>

                <div class="brs-settings-actions">
                    <Tag
                        v-if="showSave && dirtyCount"
                        :value="`${dirtyCount} несохранённых`"
                        severity="warn"
                        rounded
                    />
                    <Button
                        v-if="showSave && dirtyCount"
                        label="Сбросить"
                        icon="pi pi-undo"
                        severity="secondary"
                        text
                        :disabled="saving"
                        @click="handleResetAll"
                    />
                    <Button
                        v-if="showSave"
                        label="Сохранить"
                        icon="pi pi-save"
                        :loading="saving"
                        :disabled="!dirtyCount || saving"
                        @click="handleSave"
                    />
                </div>
            </header>

            <div class="brs-settings-layout">
                <nav class="brs-settings-nav" role="tablist" aria-label="Настройки БРС">
                    <button
                        v-for="tab in tabs"
                        :key="tab.value"
                        type="button"
                        role="tab"
                        class="brs-nav-item"
                        :class="{ 'brs-nav-item--active': activeTab === tab.value }"
                        :aria-selected="activeTab === tab.value"
                        @click="activeTab = tab.value"
                    >
                        <span class="brs-nav-icon"><i :class="tab.icon"></i></span>
                        <span class="brs-nav-copy">
                            <strong>{{ tab.label }}</strong>
                            <small>{{ tab.hint }}</small>
                        </span>
                        <span v-if="tab.dirty" class="brs-nav-dirty" aria-label="Есть несохранённые изменения"></span>
                        <span v-if="tab.count !== null" class="brs-nav-count">{{ tab.count }}</span>
                    </button>
                </nav>

                <div class="brs-settings-content" role="tabpanel">
                    <BrsCategoryPanel
                        v-if="activeTab === 'categories'"
                        :nodes="rootNodes"
                        :loaded-count="loadedCategoriesCount"
                        :expanded-keys="expandedKeys"
                        :dirty-keys="dirtyKeys"
                        :loading="categoriesLoading"
                        :error="categoriesError"
                        :error-detail="categoriesErrorDetail"
                        :can-update="canUpdateCategory"
                        :can-create="canCreateCategory"
                        :failed-keys="failedKeys"
                        @toggle="toggleNode"
                        @expand-all="expandAll"
                        @collapse-all="collapseAll"
                        @create="openCategoryDialog"
                        @reset="resetNode"
                        @bulk-action="handleBulkAction"
                        @retry="loadRoots"
                    />

                    <BrsResponsiblesPanel
                        v-else-if="activeTab === 'responsibles'"
                        :nodes="rootNodes"
                        :expanded-keys="expandedKeys"
                        :loading="categoriesLoading"
                        :error="categoriesError"
                        :error-detail="categoriesErrorDetail"
                        :can-update="canUpdateCategory"
                        :failed-keys="failedKeys"
                        @toggle="toggleNode"
                        @retry="loadRoots"
                    />

                    <BrsIntegrationsPanel
                        v-else-if="activeTab === 'integrations'"
                        :clients="clients"
                        :loading="clientsLoading"
                        :error="clientsError"
                        :error-detail="clientsErrorDetail"
                        :active-count="activeClientsCount"
                        :updating-ids="updatingIds"
                        :can-create="canCreateClient"
                        :can-update="canUpdateClient"
                        :can-delete="canDeleteClient"
                        @create="openClientDialog(null)"
                        @edit="openClientDialog"
                        @delete="openDeleteDialog"
                        @toggle="toggleClientActive"
                        @copy="copyClientKey"
                        @retry="loadClients"
                    />

                    <section v-else class="brs-panel brs-state">
                        <span class="brs-state-icon"><i class="pi pi-lock"></i></span>
                        <strong>Нет доступных разделов</strong>
                        <p>Обратитесь к администратору, чтобы получить доступ к настройкам БРС.</p>
                    </section>
                </div>
            </div>
        </section>

        <BrsCategoryDialog
            v-model:visible="categoryDialog.visible"
            :parent-id="categoryDialog.parentId"
            :parent-name="categoryDialog.parentName"
            :is-group="categoryDialog.isGroup"
            :saving="categoryCreating"
            :error-message="categoryDialog.error"
            :validate="validateNewCategory"
            @submit="submitCategory"
        />

        <BrsClientDialogs
            :client-visible="clientDialog.visible"
            :client="clientDialog"
            :clients="clients"
            :client-saving="clientSaving"
            :delete-visible="deleteDialog.visible"
            :delete-client="deleteDialog.client"
            :deleting="deletingClient"
            @update:client-visible="clientDialog.visible = $event"
            @update:delete-visible="deleteDialog.visible = $event"
            @submit="submitClient"
            @delete="confirmDelete"
        />
    </main>
</template>

<script setup>
import { computed, onBeforeUnmount, onMounted, reactive, ref, watch, watchEffect } from 'vue';
import { onBeforeRouteLeave } from 'vue-router';
import { useConfirm } from 'primevue/useconfirm';
import { useToast } from 'primevue/usetoast';
import { usePermissionStore } from '@/stores/permissions.js';
import { USE_MOCK_DATA } from '@/config/mockRuntime.js';
import { getApiErrorMessage } from '@/utils/apiErrors.js';
import { useBrsCategories } from '@/composables/useBrsCategories.js';
import { useBrsClients } from '@/composables/useBrsClients.js';
import BrsCategoryPanel from '@/components/Brs/BrsCategoryPanel.vue';
import BrsResponsiblesPanel from '@/components/Brs/BrsResponsiblesPanel.vue';
import BrsIntegrationsPanel from '@/components/Brs/BrsIntegrationsPanel.vue';
import BrsCategoryDialog from '@/components/Brs/BrsCategoryDialog.vue';
import BrsClientDialogs from '@/components/Brs/BrsClientDialogs.vue';
import '@/components/Brs/brsSettings.css';

const toast = useToast();
const confirm = useConfirm();
const permissionStore = usePermissionStore();

const hasPermission = (resource, action) => (
    USE_MOCK_DATA || permissionStore.hasPermission(resource, action)
);
const canReadCategories = computed(() => hasPermission('Brs_Category_Manage', 'Read'));
const canCreateCategory = computed(() => hasPermission('Brs_Category_Manage', 'Create'));
const canUpdateCategory = computed(() => hasPermission('Brs_Category_Manage', 'Update'));
const canReadClients = computed(() => hasPermission('Brs_Client_Manage', 'Read'));
const canCreateClient = computed(() => hasPermission('Brs_Client_Manage', 'Create'));
const canUpdateClient = computed(() => hasPermission('Brs_Client_Manage', 'Update'));
const canDeleteClient = computed(() => hasPermission('Brs_Client_Manage', 'Delete'));

const {
    rootNodes,
    expandedKeys,
    loading: categoriesLoading,
    error: categoriesError,
    errorDetail: categoriesErrorDetail,
    saving: categorySaving,
    loadedNodes,
    loadedCategoriesCount,
    dirtyCount,
    dirtyKeys,
    loadRoots,
    expandNode,
    expandAll,
    collapseAll,
    toggleNode,
    resetNode,
    resetAll,
    validateCategories,
    validateNewCategory,
    createCategory,
    saveSettings,
} = useBrsCategories();

const {
    clients,
    loading: clientsLoading,
    error: clientsError,
    errorDetail: clientsErrorDetail,
    saving: clientSaving,
    deleting: deletingClient,
    updatingIds,
    clientDialog,
    deleteDialog,
    activeClientsCount,
    canCreate: clientCanCreate,
    canUpdate: clientCanUpdate,
    canDelete: clientCanDelete,
    loadClients,
    openClientDialog,
    submitClient,
    toggleClientActive,
    copyClientKey,
    openDeleteDialog,
    confirmDelete,
} = useBrsClients();

watchEffect(() => {
    clientCanCreate.value = canCreateClient.value;
    clientCanUpdate.value = canUpdateClient.value;
    clientCanDelete.value = canDeleteClient.value;
});

const categoryDialog = reactive({
    visible: false,
    parentId: null,
    parentName: '',
    isGroup: true,
    error: '',
});
const categoryCreating = ref(false);
const failedKeys = ref(new Set());

const activeTab = ref('');
const responsibleAssignmentsCount = computed(() => (
    loadedNodes.value.reduce((total, node) => total + (node.data.responsibleIds?.length || 0), 0)
));

const tabs = computed(() => {
    const result = [];

    if (canReadCategories.value) {
        result.push({
            value: 'categories',
            label: 'Категории',
            hint: 'Баллы и сроки',
            icon: 'pi pi-tags',
            count: loadedCategoriesCount.value,
            dirty: dirtyCount.value > 0,
        });
        result.push({
            value: 'responsibles',
            label: 'Ответственные',
            hint: 'Доступ к заявкам',
            icon: 'pi pi-users',
            count: responsibleAssignmentsCount.value,
            dirty: dirtyCount.value > 0,
        });
    }

    if (canReadClients.value) {
        result.push({
            value: 'integrations',
            label: 'Интеграции',
            hint: 'Ключи доступа',
            icon: 'pi pi-link',
            count: clients.value.length,
        });
    }

    return result;
});

const showSave = computed(() => (
    activeTab.value !== 'integrations' && canUpdateCategory.value
));

watch(tabs, (value) => {
    if (!value.length) {
        activeTab.value = '';
        return;
    }

    if (!value.some((tab) => tab.value === activeTab.value)) {
        activeTab.value = value[0].value;
    }
}, { immediate: true });

const openCategoryDialog = async (parent = null, isGroup = true) => {
    if (parent?.data?.isGroup && !parent.loaded) {
        await expandNode(parent);
    }

    categoryDialog.parentId = parent?.data?.id ?? null;
    categoryDialog.parentName = parent?.data?.name ?? '';
    categoryDialog.isGroup = isGroup;
    categoryDialog.error = '';
    categoryDialog.visible = true;
};

const submitCategory = async (payload) => {
    categoryDialog.error = '';
    categoryCreating.value = true;

    try {
        await createCategory(payload);
        categoryDialog.visible = false;
        toast.add({
            severity: 'success',
            summary: payload.isGroup ? 'Группа создана' : 'Категория создана',
            life: 3000,
        });
    } catch (requestError) {
        categoryDialog.error = getApiErrorMessage(requestError);
    } finally {
        categoryCreating.value = false;
    }
};

const handleBulkAction = ({ action, keys }) => {
    const selected = new Set(keys);
    const affected = loadedNodes.value.filter((node) => (
        selected.has(node.key) && !node.data.isGroup
    ));

    if (!affected.length) return;

    affected.forEach((node) => {
        if (action === 'reset') {
            resetNode(node);
            return;
        }

        node.data.isActive = action === 'activate';
    });

    const messages = {
        activate: 'Категории активированы',
        deactivate: 'Категории выключены',
        reset: 'Изменения выбранных категорий сброшены',
    };

    toast.add({
        severity: 'success',
        summary: messages[action] || 'Готово',
        detail: `Затронуто категорий: ${affected.length}`,
        life: 3000,
    });
};

const handleSave = async () => {
    const validationError = validateCategories();

    if (validationError) {
        toast.add({ severity: 'warn', summary: 'Проверьте данные', detail: validationError, life: 4000 });
        return;
    }

    failedKeys.value = new Set();
    const { saved, failed } = await saveSettings();

    if (failed.length) {
        failedKeys.value = new Set(failed.map(({ node }) => node.key));

        const failedNames = failed
            .map(({ node }) => node.data?.name || 'Без названия')
            .slice(0, 4)
            .join(', ');

        toast.add({
            severity: 'error',
            summary: `Сохранено ${saved}, ошибок ${failed.length}`,
            detail: `${failedNames}${failed.length > 4 ? '…' : ''}. ${getApiErrorMessage(failed[0].error)}`,
            life: 7000,
        });
        return;
    }

    toast.add({
        severity: 'success',
        summary: saved ? `Сохранено изменений: ${saved}` : 'Нет изменений для сохранения',
        life: 3000,
    });
};

const handleResetAll = () => {
    if (!dirtyCount.value) {
        toast.add({ severity: 'info', summary: 'Нет изменений для сброса', life: 2500 });
        return;
    }

    confirm.require({
        header: 'Сбросить все изменения?',
        message: `Несохранённых изменений: ${dirtyCount.value}. Вернуть исходные значения?`,
        icon: 'pi pi-exclamation-triangle',
        rejectProps: {
            label: 'Отмена',
            severity: 'secondary',
            outlined: true,
        },
        acceptProps: {
            label: 'Сбросить',
            severity: 'warn',
        },
        accept: () => {
            resetAll();
            failedKeys.value = new Set();
            toast.add({ severity: 'info', summary: 'Изменения сброшены', life: 2500 });
        },
    });
};

const confirmLeave = () => new Promise((resolve) => {
    confirm.require({
        header: 'Есть несохранённые изменения',
        message: `Изменений: ${dirtyCount.value}. Если уйти сейчас, они пропадут.`,
        icon: 'pi pi-exclamation-triangle',
        rejectProps: {
            label: 'Остаться',
            severity: 'secondary',
            outlined: true,
        },
        acceptProps: {
            label: 'Уйти без сохранения',
            severity: 'danger',
        },
        accept: () => resolve(true),
        reject: () => resolve(false),
    });
});

const handleBeforeUnload = (event) => {
    if (!dirtyCount.value) return;

    event.preventDefault();
    event.returnValue = '';
};

onBeforeRouteLeave(() => {
    if (!dirtyCount.value) return true;
    return confirmLeave();
});

onMounted(() => {
    window.addEventListener('beforeunload', handleBeforeUnload);

    if (canReadCategories.value) loadRoots();
    if (canReadClients.value) loadClients();
});

onBeforeUnmount(() => {
    window.removeEventListener('beforeunload', handleBeforeUnload);
});
</script>

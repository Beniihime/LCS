<template>
    <section class="admin-panel">
        <div class="admin-panel-head">
            <div><h3>Серии опросов</h3><p>Серии экземпляров из шаблонов.</p></div>
            <div class="admin-panel-actions">
                <Button v-if="canCreate" label="Создать серию" icon="pi pi-plus" @click="openCreate" />
                <Button label="Обновить" icon="pi pi-refresh" outlined severity="secondary" :loading="loading" @click="loadSeries" />
            </div>
        </div>

        <div v-if="loading" class="admin-surveys-grid">
            <article
                v-for="index in 6"
                :key="`series-skeleton-${index}`"
                class="admin-survey-card admin-survey-card--skeleton"
            >
                <div class="admin-survey-card-head">
                    <Skeleton shape="circle" size="2.6rem" />
                    <Skeleton width="5rem" height="1.4rem" />
                </div>
                <div class="admin-survey-card-body">
                    <Skeleton width="82%" height="1rem" />
                    <Skeleton width="100%" height="0.75rem" />
                    <Skeleton width="65%" height="0.75rem" />
                </div>
                <Skeleton width="100%" height="2.2rem" />
            </article>
        </div>

        <div v-else-if="!series.length" class="admin-empty">
            <i class="pi pi-inbox"></i>
            <h4>Серии не найдены</h4>
            <p>Создайте первую серию опросов.</p>
        </div>

        <div v-else class="admin-surveys-grid">
            <article
                v-for="item in series"
                :key="item.id"
                class="admin-survey-card"
                @click="showDetails(item)"
            >
                <div class="admin-survey-card-head">
                    <span class="admin-survey-card-icon"><i class="pi pi-sitemap"></i></span>
                    <Tag :value="statusLabel(item.status)" :severity="statusSeverity(item.status)" />
                </div>

                <div class="admin-survey-card-body">
                    <h4 :title="item.title">{{ item.title || 'Без названия' }}</h4>
                </div>

                <div class="admin-survey-card-meta">
                    <span><i class="pi pi-copy"></i>{{ templateTitle(item.templateId) }}</span>
                    <span><i class="pi pi-list"></i>Экземпляров: {{ item.surveys?.length || 0 }}</span>
                </div>

                <div class="admin-survey-card-actions" @click.stop>
                    <Button icon="pi pi-eye" text rounded aria-label="Просмотр" @click="showDetails(item)" />
                    <Button
                        v-if="canUpdate && ['draft', 'closed'].includes(item.status)"
                        icon="pi pi-play"
                        text
                        rounded
                        severity="success"
                        aria-label="Активировать"
                        @click="publish(item)"
                    />
                    <Button
                        v-if="canUpdate && item.status === 'active'"
                        icon="pi pi-stop"
                        text
                        rounded
                        severity="warn"
                        aria-label="Закрыть"
                        @click="close(item)"
                    />
                    <Button
                        v-if="canUpdate && item.status === 'closed'"
                        icon="pi pi-box"
                        text
                        rounded
                        severity="secondary"
                        aria-label="В архив"
                        @click="archive(item)"
                    />
                    <Button v-if="canUpdate" icon="pi pi-pencil" text rounded aria-label="Изменить" @click="openEdit(item)" />
                </div>
            </article>
        </div>

        <Dialog v-model:visible="createVisible" header="Новая серия" modal :draggable="false" class="survey-admin-dialog" :style="{ width: '100%', maxWidth: '820px' }">
            <div class="admin-form">
                <div class="admin-field">
                    <label>Название серии</label>
                    <InputText v-model="createForm.title" class="w-full" />
                </div>
                <div class="admin-field">
                    <label>Шаблон серии</label>
                    <Select v-model="createForm.templateId" :options="templateOptions" optionLabel="label" optionValue="value" filter editable showClear placeholder="Выберите шаблон" class="w-full" />
                </div>
                <div class="admin-checkbox-row">
                    <Checkbox v-model="createForm.isMandatory" binary inputId="series-mandatory" />
                    <label for="series-mandatory">Опросы обязательные</label>
                </div>
                <div v-if="createForm.isMandatory" class="admin-form-grid">
                    <div class="admin-field">
                        <label>Льготных дней</label>
                        <InputNumber v-model="createForm.graceDays" :min="0" :useGrouping="false" class="w-full" />
                    </div>
                    <div class="admin-field">
                        <label>Льготных входов</label>
                        <InputNumber v-model="createForm.graceAuthCount" :min="0" :useGrouping="false" class="w-full" />
                    </div>
                </div>
                <div class="admin-field">
                    <label>Сегменты</label>
                    <SurveySegmentsEditor v-model="createForm.segments" />
                </div>
            </div>
            <template #footer>
                <Button label="Отмена" severity="secondary" text @click="createVisible = false" />
                <Button label="Создать" icon="pi pi-check" :loading="saving" @click="createSeries" />
            </template>
        </Dialog>

        <Dialog v-model:visible="editVisible" header="Изменить серию" modal :draggable="false" class="survey-admin-dialog" :style="{ width: '100%', maxWidth: '820px' }">
            <div class="admin-form">
                <div class="admin-field">
                    <label>Название серии</label>
                    <InputText v-model="editForm.title" class="w-full" />
                </div>
                <div class="admin-field">
                    <label>Шаблон серии</label>
                    <Select v-model="editForm.templateId" :options="templateOptions" optionLabel="label" optionValue="value" filter editable showClear placeholder="Выберите шаблон" class="w-full" />
                </div>
            </div>
            <template #footer>
                <Button label="Отмена" severity="secondary" text @click="editVisible = false" />
                <Button label="Сохранить" icon="pi pi-check" :loading="saving" @click="saveEdit" />
            </template>
        </Dialog>

        <Dialog v-model:visible="detailsVisible" header="Экземпляры серии" modal :draggable="false" class="survey-admin-dialog" :style="{ width: '100%', maxWidth: '820px' }">
            <DataTable :value="details?.surveys || []" dataKey="id">
                <Column field="title" header="Опрос" />
                <Column field="status" header="Статус" />
                <Column field="startsAt" header="Начало" />
                <Column field="endsAt" header="Окончание" />
            </DataTable>
        </Dialog>
    </section>
</template>

<script setup>
import { computed, onMounted, reactive, ref, watch } from 'vue';
import { useToast } from 'primevue/usetoast';
import { usePermissionStore } from '@/stores/permissions.js';
import { getApiErrorMessage } from '@/utils/apiErrors.js';
import {
    archiveAdminSeries,
    closeAdminSeries,
    createAdminSeriesFromTemplate,
    getAdminSeries,
    getAdminSeriesById,
    getAdminTemplates,
    publishAdminSeries,
    updateAdminSeries,
} from '@/api/surveysAdmin.js';
import SurveySegmentsEditor from '@/components/SurveysAdmin/SurveySegmentsEditor.vue';

const toast = useToast();
const permissionStore = usePermissionStore();

const series = ref([]);
const templates = ref([]);
const loading = ref(false);
const saving = ref(false);
const createVisible = ref(false);
const editVisible = ref(false);
const detailsVisible = ref(false);
const details = ref(null);
const createForm = reactive({
    title: '',
    templateId: '',
    status: 'draft',
    isMandatory: false,
    graceDays: null,
    graceAuthCount: null,
    segments: [],
});
const editForm = reactive({ id: '', title: '', templateId: '', status: 'draft', surveys: [] });

watch(() => createForm.isMandatory, (isMandatory) => {
    if (!isMandatory) {
        createForm.graceDays = null;
        createForm.graceAuthCount = null;
    }
});

const statusLabels = {
    draft: 'Черновик',
    active: 'Активна',
    closed: 'Закрыта',
    archived: 'Архив',
};

const statusSeverities = {
    draft: 'secondary',
    active: 'success',
    closed: 'warn',
    archived: 'contrast',
};

const statusLabel = (status) => statusLabels[status] || status || '—';
const statusSeverity = (status) => statusSeverities[status] || 'secondary';

const templateOptions = computed(() => templates.value.map((template) => ({
    value: template.id,
    label: template.title || template.id,
})));

const templateTitles = computed(() => new Map(
    templates.value.map((template) => [template.id, template.title || template.id]),
));

const templateTitle = (templateId) => (
    templateId ? (templateTitles.value.get(templateId) || templateId) : '—'
);

const canCreate = computed(() => permissionStore.hasPermission('SurveysTemplates', 'Create'));
const canUpdate = computed(() => permissionStore.hasPermission('SurveysTemplates', 'Update'));

const loadSeries = async () => {
    loading.value = true;
    try {
        const response = await getAdminSeries({ page: 1, pageSize: 100 });
        series.value = Array.isArray(response.data?.series) ? response.data.series : [];
    } catch (error) {
        series.value = [];
        toast.add({ severity: 'error', summary: 'Не удалось загрузить серии', detail: getApiErrorMessage(error), life: 4000 });
    } finally {
        loading.value = false;
    }
};

const loadTemplates = async () => {
    try {
        const response = await getAdminTemplates();
        templates.value = Array.isArray(response.data?.templates) ? response.data.templates : [];
    } catch {
        templates.value = [];
    }
};

const openCreate = () => {
    createForm.title = '';
    createForm.templateId = '';
    createForm.status = 'draft';
    createForm.isMandatory = false;
    createForm.graceDays = null;
    createForm.graceAuthCount = null;
    createForm.segments = [];
    createVisible.value = true;
};

const createSeries = async () => {
    if (!createForm.title.trim()) {
        toast.add({ severity: 'error', summary: 'Укажите название серии', life: 3000 });
        return;
    }

    saving.value = true;
    try {
        await createAdminSeriesFromTemplate({
            series: {
                id: `series-${Date.now()}`,
                title: createForm.title.trim(),
                templateId: String(createForm.templateId || '').trim() || null,
                status: 'draft',
                surveys: [],
            },
            isMandatory: createForm.isMandatory,
            graceDays: createForm.graceDays,
            graceAuthCount: createForm.graceAuthCount,
            segments: JSON.parse(JSON.stringify(createForm.segments)),
        });
        toast.add({ severity: 'success', summary: 'Серия создана', life: 3000 });
        createVisible.value = false;
        await loadSeries();
    } catch (error) {
        toast.add({ severity: 'error', summary: 'Не удалось создать серию', detail: getApiErrorMessage(error), life: 4000 });
    } finally {
        saving.value = false;
    }
};

const showDetails = async (item) => {
    try {
        const response = await getAdminSeriesById(item.id);
        details.value = response.data;
        detailsVisible.value = true;
    } catch (error) {
        toast.add({ severity: 'error', summary: 'Не удалось загрузить серию', detail: getApiErrorMessage(error), life: 4000 });
    }
};

const openEdit = (item) => {
    Object.assign(editForm, {
        id: item.id,
        title: item.title || '',
        templateId: item.templateId || '',
        status: item.status || 'draft',
        surveys: JSON.parse(JSON.stringify(item.surveys || [])),
    });
    editVisible.value = true;
};

const saveEdit = async () => {
    if (!editForm.title.trim()) {
        toast.add({ severity: 'error', summary: 'Укажите название серии', life: 3000 });
        return;
    }

    saving.value = true;
    try {
        await updateAdminSeries({
            id: editForm.id,
            title: editForm.title.trim(),
            templateId: String(editForm.templateId || '').trim() || null,
            status: editForm.status,
            surveys: editForm.surveys,
        });
        toast.add({ severity: 'success', summary: 'Серия сохранена', life: 3000 });
        editVisible.value = false;
        await loadSeries();
    } catch (error) {
        toast.add({ severity: 'error', summary: 'Не удалось сохранить серию', detail: getApiErrorMessage(error), life: 4000 });
    } finally {
        saving.value = false;
    }
};

const publish = async (item) => {
    try {
        await publishAdminSeries(item.id, []);
        toast.add({ severity: 'success', summary: 'Серия опубликована', life: 3000 });
        await loadSeries();
    } catch (error) {
        toast.add({ severity: 'error', summary: 'Не удалось опубликовать', detail: getApiErrorMessage(error), life: 4000 });
    }
};

const close = async (item) => {
    try {
        await closeAdminSeries(item.id, []);
        toast.add({ severity: 'success', summary: 'Серия закрыта', life: 3000 });
        await loadSeries();
    } catch (error) {
        toast.add({ severity: 'error', summary: 'Не удалось закрыть', detail: getApiErrorMessage(error), life: 4000 });
    }
};

const archive = async (item) => {
    try {
        await archiveAdminSeries(item.id);
        toast.add({ severity: 'success', summary: 'Серия архивирована', life: 3000 });
        await loadSeries();
    } catch (error) {
        toast.add({ severity: 'error', summary: 'Не удалось архивировать', detail: getApiErrorMessage(error), life: 4000 });
    }
};

onMounted(() => {
    loadSeries();
    loadTemplates();
});
</script>

<style scoped>
.admin-panel { display: flex; flex-direction: column; gap: 1rem; }
.admin-panel-head { display: flex; align-items: flex-start; justify-content: space-between; gap: 1rem; flex-wrap: wrap; }
.admin-panel-head h3 { margin: 0; }
.admin-panel-head p { margin: 0.35rem 0 0; color: var(--p-grey-1); }
.admin-panel-actions { display: flex; gap: 0.5rem; flex-wrap: wrap; }

.admin-surveys-grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(clamp(260px, 45vw, 340px), 1fr));
    gap: 0.85rem;
}

.admin-survey-card {
    display: flex;
    flex-direction: column;
    gap: 0.75rem;
    padding: 1rem;
    border-radius: 16px;
    border: 1px solid rgba(var(--p-blue-500-rgb), 0.12);
    background: color-mix(in srgb, var(--p-content-background) 94%, var(--p-primary-color) 6%);
    cursor: pointer;
    transition: border-color 0.2s ease, transform 0.2s ease, box-shadow 0.2s ease;
}

.admin-survey-card:hover {
    border-color: rgba(var(--p-blue-500-rgb), 0.28);
    transform: translateY(-2px);
    box-shadow: 0 10px 24px rgba(15, 23, 42, 0.08);
}

.admin-survey-card--skeleton {
    cursor: default;
    pointer-events: none;
}

.admin-survey-card-head {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 0.75rem;
}

.admin-survey-card-icon {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 2.6rem;
    height: 2.6rem;
    flex: 0 0 2.6rem;
    border-radius: 12px;
    color: var(--p-primary-color);
    background: rgba(var(--p-blue-500-rgb), 0.12);
    font-size: 1.15rem;
}

.admin-survey-card-body {
    display: flex;
    flex-direction: column;
    gap: 0.45rem;
    flex: 1;
    min-width: 0;
}

.admin-survey-card-body h4 {
    margin: 0;
    font-size: 1.02rem;
    line-height: 1.3;
    white-space: normal;
    overflow-wrap: anywhere;
}

.admin-survey-card-meta {
    display: flex;
    flex-wrap: wrap;
    gap: 0.4rem 0.9rem;
    color: var(--p-grey-1);
    font-size: 0.78rem;
}

.admin-survey-card-meta span {
    display: inline-flex;
    align-items: center;
    gap: 0.3rem;
}

.admin-survey-card-actions {
    display: flex;
    justify-content: flex-end;
    gap: 0.15rem;
    margin-top: auto;
    padding-top: 0.5rem;
    border-top: 1px dashed var(--p-grey-4);
}

.admin-empty {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 0.5rem;
    padding: 2rem;
    color: var(--p-grey-1);
    text-align: center;
}

.admin-empty i {
    font-size: 1.8rem;
    color: var(--p-primary-color);
}

@media (max-width: 700px) {
    .admin-surveys-grid {
        grid-template-columns: 1fr;
    }
}
</style>


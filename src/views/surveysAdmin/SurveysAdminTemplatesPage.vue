<template>
    <section class="admin-panel">
        <div class="admin-panel-head">
            <div><h3>Шаблоны опросов</h3><p>Шаблоны и создание опросов по ним.</p></div>
            <div class="admin-panel-actions">
                <Button v-if="canCreate" label="Создать шаблон" icon="pi pi-plus" @click="openDialog()" />
                <Button label="Обновить" icon="pi pi-refresh" outlined severity="secondary" :loading="loading" @click="loadTemplates" />
            </div>
        </div>

        <div v-if="loading" class="admin-surveys-grid">
            <article
                v-for="index in 6"
                :key="`template-skeleton-${index}`"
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

        <div v-else-if="!templates.length" class="admin-empty">
            <i class="pi pi-inbox"></i>
            <h4>Шаблоны не найдены</h4>
            <p>Создайте первый шаблон опроса.</p>
        </div>

        <div v-else class="admin-surveys-grid">
            <article
                v-for="template in templates"
                :key="template.id"
                class="admin-survey-card"
                @click="openDialog(template)"
            >
                <div class="admin-survey-card-head">
                    <span class="admin-survey-card-icon"><i class="pi pi-copy"></i></span>
                    <Tag :value="`${template.questions?.length || 0} вопр.`" severity="secondary" />
                </div>

                <div class="admin-survey-card-body">
                    <h4 :title="template.title">{{ template.title || 'Без названия' }}</h4>
                    <p v-if="template.description">{{ template.description }}</p>
                </div>

                <div class="admin-survey-card-meta">
                    <span><i class="pi pi-list"></i>Вопросов: {{ template.questions?.length || 0 }}</span>
                </div>

                <div class="admin-survey-card-actions" @click.stop>
                    <Button v-if="canUpdate" icon="pi pi-pencil" text rounded aria-label="Изменить" @click="openDialog(template)" />
                    <Button v-if="canCreate" icon="pi pi-file-plus" text rounded severity="success" aria-label="Создать опрос" @click="createSurvey(template)" />
                    <Button v-if="canDelete" icon="pi pi-trash" text rounded severity="danger" aria-label="Удалить" @click="remove(template)" />
                </div>
            </article>
        </div>

        <Dialog v-model:visible="dialogVisible" :header="editingId ? 'Изменить шаблон' : 'Новый шаблон'" modal :draggable="false" class="survey-admin-dialog" :style="{ width: '100%', maxWidth: '760px' }">
            <div class="admin-form">
                <div class="admin-field">
                    <label>Название</label>
                    <InputText v-model="form.title" class="w-full" />
                </div>
                <div class="admin-field">
                    <label>Описание</label>
                    <Textarea v-model="form.description" rows="3" autoResize class="w-full" />
                </div>
                <div class="admin-field">
                    <label>Вопросы</label>
                    <SurveyQuestionsEditor v-model="form.questions" />
                </div>
            </div>
            <template #footer>
                <Button label="Отмена" severity="secondary" text @click="dialogVisible = false" />
                <Button label="Сохранить" icon="pi pi-check" :loading="saving" :disabled="Boolean(editingId) && !canUpdate" @click="save" />
            </template>
        </Dialog>
    </section>
</template>

<script setup>
import { computed, onMounted, reactive, ref } from 'vue';
import { useRouter } from 'vue-router';
import { useToast } from 'primevue/usetoast';
import { useConfirm } from 'primevue/useconfirm';
import { usePermissionStore } from '@/stores/permissions.js';
import { getApiErrorMessage } from '@/utils/apiErrors.js';
import {
    createAdminSurveyFromTemplate,
    deleteAdminTemplate,
    getAdminTemplates,
    upsertAdminTemplate,
} from '@/api/surveysAdmin.js';
import SurveyQuestionsEditor from '@/components/SurveysAdmin/SurveyQuestionsEditor.vue';

const router = useRouter();
const toast = useToast();
const confirm = useConfirm();
const permissionStore = usePermissionStore();

const templates = ref([]);
const loading = ref(false);
const saving = ref(false);
const dialogVisible = ref(false);
const editingId = ref('');
const form = reactive({ title: '', description: '', questions: [] });

const canCreate = computed(() => permissionStore.hasPermission('SurveysTemplates', 'Create'));
const canUpdate = computed(() => permissionStore.hasPermission('SurveysTemplates', 'Update'));
const canDelete = computed(() => permissionStore.hasPermission('SurveysTemplates', 'Delete'));

const loadTemplates = async () => {
    loading.value = true;
    try {
        const response = await getAdminTemplates();
        templates.value = Array.isArray(response.data?.templates) ? response.data.templates : [];
    } catch (error) {
        templates.value = [];
        toast.add({ severity: 'error', summary: 'Не удалось загрузить шаблоны', detail: getApiErrorMessage(error), life: 4000 });
    } finally {
        loading.value = false;
    }
};

const openDialog = (template = null) => {
    editingId.value = template?.id || '';
    form.title = template?.title || '';
    form.description = template?.description || '';
    form.questions = JSON.parse(JSON.stringify(template?.questions || []));
    dialogVisible.value = true;
};

const save = async () => {
    const questions = JSON.parse(JSON.stringify(form.questions || []));

    saving.value = true;
    try {
        await upsertAdminTemplate({
            id: editingId.value,
            title: form.title,
            description: form.description || null,
            questions,
        });
        toast.add({ severity: 'success', summary: 'Шаблон сохранён', life: 3000 });
        dialogVisible.value = false;
        await loadTemplates();
    } catch (error) {
        toast.add({ severity: 'error', summary: 'Не удалось сохранить шаблон', detail: getApiErrorMessage(error), life: 4000 });
    } finally {
        saving.value = false;
    }
};

const createSurvey = async (template) => {
    try {
        const response = await createAdminSurveyFromTemplate(template.id, { overrides: null });
        toast.add({ severity: 'success', summary: 'Опрос создан по шаблону', life: 3000 });
        if (response.data?.id) {
            router.push(`/surveys/admin/surveys/${encodeURIComponent(response.data.id)}`);
        }
    } catch (error) {
        toast.add({ severity: 'error', summary: 'Не удалось создать опрос', detail: getApiErrorMessage(error), life: 4000 });
    }
};

const remove = (template) => {
    confirm.require({
        message: `Удалить шаблон «${template.title}»?`,
        header: 'Удаление шаблона',
        icon: 'pi pi-exclamation-triangle',
        acceptProps: { label: 'Удалить', severity: 'danger' },
        rejectProps: { label: 'Отмена', severity: 'secondary', outlined: true },
        accept: async () => {
            try {
                await deleteAdminTemplate(template.id);
                toast.add({ severity: 'success', summary: 'Шаблон удалён', life: 3000 });
                await loadTemplates();
            } catch (error) {
                toast.add({ severity: 'error', summary: 'Не удалось удалить', detail: getApiErrorMessage(error), life: 4000 });
            }
        },
    });
};

onMounted(loadTemplates);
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

.admin-survey-card-body p {
    display: -webkit-box;
    -webkit-line-clamp: 2;
    -webkit-box-orient: vertical;
    overflow: hidden;
    margin: 0;
    color: var(--p-grey-1);
    font-size: 0.82rem;
    line-height: 1.4;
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


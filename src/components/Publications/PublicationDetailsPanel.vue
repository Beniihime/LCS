<template>
    <div v-if="loading" class="pub-modal-state">
        <Skeleton height="4.5rem" borderRadius="18px" />
        <Skeleton height="12rem" borderRadius="18px" />
        <Skeleton height="10rem" borderRadius="18px" />
    </div>

    <div v-else-if="error" class="pub-state">
        <i class="pi pi-exclamation-circle"></i>
        <strong>Не удалось открыть публикацию</strong>
        <span>{{ error }}</span>
        <Button label="Повторить" icon="pi pi-refresh" outlined @click="loadPublication" />
    </div>

    <div v-else-if="publication" class="pub-detail">
        <header class="pub-header">
            <div class="pub-copy">
                <span class="pub-eyebrow">
                    <i class="pi pi-book"></i> Публикация №{{ publication.number }}
                </span>
                <h1>{{ publication.title }}</h1>
                <div class="pub-row pub-detail-meta">
                    <Tag
                        :value="getPublicationStatementMeta(publication.statement).label"
                        :severity="getPublicationStatementMeta(publication.statement).severity"
                        rounded
                    />
                    <span class="pub-muted">
                        Создана {{ formatDate(publication.createdAt) }} ·
                        обновлена {{ formatDate(publication.updatedAt) }}
                    </span>
                </div>
            </div>

            <div class="pub-actions">
                <Button
                    v-for="target in transitions"
                    :key="target"
                    :label="getTransitionButtonLabel(publication.statement, target)"
                    :severity="transitionSeverity(target)"
                    :outlined="target !== PublicationStatement.Sended"
                    :loading="updatingStatement"
                    @click="changeStatement(target)"
                />
                <Button
                    v-if="canEdit"
                    label="Редактировать"
                    icon="pi pi-pencil"
                    severity="secondary"
                    @click="editVisible = true"
                />
            </div>
        </header>

        <div class="pub-detail-grid">
            <div class="pub-stack">
                <section class="pub-panel">
                    <div class="pub-section-head">
                        <h2>Основные сведения</h2>
                    </div>

                    <dl class="pub-kv">
                        <dt>Номер</dt>
                        <dd>{{ publication.number }}</dd>
                        <dt>Количество страниц</dt>
                        <dd>{{ publication.numberOfPages }}</dd>
                        <dt>Месяц</dt>
                        <dd>{{ getMonthLabel(publication.month) }}</dd>
                        <dt>Опубликована</dt>
                        <dd>{{ formatDate(publication.publishedAt) }}</dd>
                        <dt>Внешняя ссылка</dt>
                        <dd>
                            <a
                                v-if="publication.externalLink"
                                :href="publication.externalLink"
                                target="_blank"
                                rel="noopener noreferrer"
                                class="pub-link"
                            >
                                {{ publication.externalLink }}
                            </a>
                            <span v-else class="pub-muted">Не указана</span>
                        </dd>
                    </dl>

                    <div v-if="publication.rejections?.length" class="pub-divider"></div>
                    <div v-if="publication.rejections?.length">
                        <div class="pub-section-head">
                            <h2>Замечания</h2>
                        </div>
                        <div
                            v-for="rejection in publication.rejections"
                            :key="rejection.id"
                            class="pub-subcard pub-rejection"
                        >
                            <div class="pub-rejection-text">{{ rejection.comment }}</div>
                            <div class="pub-rejection-date">{{ formatDateTime(rejection.createdAt) }}</div>
                        </div>
                    </div>
                </section>

                <section class="pub-panel">
                    <PublicationAuthorsEditor
                        :publication="publication"
                        :editable="canEdit"
                        @changed="handleChanged"
                    />
                </section>

                <section class="pub-panel">
                    <PublicationSubjectsEditor
                        :publication="publication"
                        :editable="canEdit"
                        @changed="handleChanged"
                    />
                </section>
            </div>

            <div class="pub-stack">
                <section class="pub-panel">
                    <PublicationFormatsEditor
                        :publication="publication"
                        :can-create="canCreateFormats"
                        :can-update="canUpdateFormats"
                        @changed="handleChanged"
                    />
                </section>

                <section class="pub-panel">
                    <PublicationTargetDirectionsEditor
                        :publication="publication"
                        :editable="canEdit"
                        @changed="handleChanged"
                    />
                </section>

                <section class="pub-panel">
                    <div class="pub-section-head">
                        <h2>Файлы</h2>
                    </div>

                    <div v-if="!publication.files?.length" class="pub-muted">Файлы не прикреплены.</div>
                    <div v-else>
                        <div v-for="file in publication.files" :key="file.id" class="pub-list-item">
                            <div class="pub-list-item-main">
                                <span class="pub-list-item-title">{{ file.title }}</span>
                                <span class="pub-list-item-sub">{{ formatDate(file.createdAt) }}</span>
                            </div>
                        </div>
                    </div>
                </section>
            </div>
        </div>

        <PublicationFormDialog
            v-model:visible="editVisible"
            :publication="publication"
            @saved="handleEdited"
        />
    </div>
</template>

<script setup>
import { computed, ref, watch } from 'vue';
import { useToast } from 'primevue/usetoast';
import Skeleton from 'primevue/skeleton';
import { useConfirm } from 'primevue/useconfirm';
import { getPublication, updatePublicationStatement } from '@/api/publications.js';
import { usePermissionStore } from '@/stores/permissions.js';
import { getCurrentUser } from '@/utils/currentUser.js';
import { getApiErrorMessage } from '@/utils/apiErrors.js';
import {
    canCreatePublicationFormats,
    canUpdatePublication,
    canUpdatePublicationFormats,
    canUpdatePublicationStatementAsHead,
    canUpdatePublicationsAsAdmin,
} from '@/utils/publicationsPermissions.js';
import {
    PublicationStatement,
    getAllowedPublicationTransitions,
    getMonthLabel,
    getPublicationStatementMeta,
    getTransitionButtonLabel,
    isPublicationAuthor,
} from '@/utils/publicationStatements.js';
import PublicationFormDialog from '@/components/Publications/PublicationFormDialog.vue';
import PublicationAuthorsEditor from '@/components/Publications/PublicationAuthorsEditor.vue';
import PublicationSubjectsEditor from '@/components/Publications/PublicationSubjectsEditor.vue';
import PublicationTargetDirectionsEditor from '@/components/Publications/PublicationTargetDirectionsEditor.vue';
import PublicationFormatsEditor from '@/components/Publications/PublicationFormatsEditor.vue';

const props = defineProps({
    publicationId: {
        type: [String, Number],
        required: true,
    },
});

const emit = defineEmits(['changed']);

const toast = useToast();
const confirm = useConfirm();
const permissionStore = usePermissionStore();

const publication = ref(null);
const currentUserId = ref('');
const loading = ref(false);
const error = ref('');
const updatingStatement = ref(false);
const editVisible = ref(false);

const isAuthor = computed(() => isPublicationAuthor(publication.value, currentUserId.value));

const canEdit = computed(() => {
    const statement = Number(publication.value?.statement);
    const isAdminUpdate = canUpdatePublicationsAsAdmin(permissionStore);

    return canUpdatePublication(permissionStore)
        && (isAdminUpdate || (isAuthor.value && statement === PublicationStatement.Draft));
});

const canCreateFormats = computed(() => canCreatePublicationFormats(permissionStore));
const canUpdateFormats = computed(() => canUpdatePublicationFormats(permissionStore));

const transitions = computed(() => getAllowedPublicationTransitions(publication.value, {
    canAuthorUpdate: canUpdatePublication(permissionStore),
    canHeadUpdate: canUpdatePublicationStatementAsHead(permissionStore),
    isAuthor: isAuthor.value,
}));

const transitionSeverity = (target) => {
    if (target === PublicationStatement.ExcludedFromThePackageByTheHeadOfTheDepartment) return 'danger';
    if (target === PublicationStatement.Draft) return 'secondary';
    if (target === PublicationStatement.IncludedInThePackage) return 'success';
    return 'primary';
};

const loadPublication = async () => {
    if (!props.publicationId) return;
    loading.value = true;
    error.value = '';

    try {
        const { data } = await getPublication(props.publicationId);
        publication.value = data;
    } catch (loadError) {
        publication.value = null;
        error.value = getApiErrorMessage(loadError, 'Публикация не найдена или недоступна');
    } finally {
        loading.value = false;
    }
};

const handleChanged = () => {
    loadPublication();
    emit('changed');
};

const changeStatement = (target) => {
    const targetMeta = getPublicationStatementMeta(target);
    confirm.require({
        header: 'Изменить статус публикации?',
        message: `Статус будет изменён на «${targetMeta.label}».`,
        icon: 'pi pi-question-circle',
        rejectProps: { label: 'Отмена', severity: 'secondary', outlined: true },
        acceptProps: { label: 'Изменить' },
        accept: async () => {
            updatingStatement.value = true;
            try {
                const { data } = await updatePublicationStatement(publication.value.id, target);
                publication.value = data;
                emit('changed');
                toast.add({ severity: 'success', summary: 'Статус обновлён', life: 2500 });
            } catch (updateError) {
                toast.add({
                    severity: 'error',
                    summary: 'Не удалось изменить статус',
                    detail: getApiErrorMessage(updateError, 'Проверьте права и текущий статус'),
                    life: 4000,
                });
            } finally {
                updatingStatement.value = false;
            }
        },
    });
};

const handleEdited = () => {
    toast.add({ severity: 'success', summary: 'Публикация обновлена', life: 2500 });
    handleChanged();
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

watch(() => props.publicationId, async (id) => {
    if (!id) return;
    if (!currentUserId.value) {
        try {
            const user = await getCurrentUser();
            currentUserId.value = user?.id || '';
        } catch (userError) {
            console.debug('Не удалось определить текущего пользователя:', userError);
        }
    }
    loadPublication();
}, { immediate: true });
</script>

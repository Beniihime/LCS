<template>
    <div>
        <div class="pub-section-head">
            <h2>Авторы</h2>
            <Button
                v-if="canEdit"
                label="Добавить автора"
                icon="pi pi-plus"
                size="small"
                @click="openAddDialog"
            />
        </div>

        <div v-if="!publication.authors?.length" class="pub-muted">Авторы не указаны.</div>

        <div v-else>
            <div v-for="author in publication.authors" :key="author.id" class="pub-list-item">
                <div class="pub-list-item-main">
                    <span class="pub-list-item-title">{{ getAuthorDisplayName(author) }}</span>
                    <span class="pub-list-item-sub">
                        {{ author.userId ? 'Пользователь ЛКС' : 'Внешний автор' }}
                        <template v-if="author.externalAuthor?.position"> · {{ author.externalAuthor.position }}</template>
                        <template v-if="author.externalAuthor?.contacts"> · {{ author.externalAuthor.contacts }}</template>
                    </span>
                </div>

                <div v-if="canEdit" class="pub-row">
                    <Button
                        v-if="!author.userId"
                        icon="pi pi-pencil"
                        severity="secondary"
                        text
                        rounded
                        size="small"
                        aria-label="Редактировать внешнего автора"
                        @click="openEditDialog(author)"
                    />
                    <Button
                        v-if="author.userId !== currentUserId"
                        icon="pi pi-trash"
                        severity="danger"
                        text
                        rounded
                        size="small"
                        aria-label="Удалить автора"
                        @click="removeAuthor(author)"
                    />
                </div>
            </div>
        </div>

        <Dialog
            class="pub-modal"
            :visible="addVisible"
            modal
            header="Добавить автора"
            :style="{ width: 'min(620px, 94vw)' }"
            :draggable="false"
            @update:visible="addVisible = $event"
        >
            <div class="pub-dialog-form">
                <section>
                    <div class="pub-field-label">Пользователь ЛКС</div>
                    <form class="pub-inline-form" @submit.prevent="searchUsers">
                        <InputText v-model="userQuery" placeholder="Фамилия, имя или отчество" />
                        <Button label="Найти" icon="pi pi-search" type="submit" :loading="searching" />
                    </form>

                    <div v-if="userResults.length">
                        <div v-for="user in userResults" :key="user.id" class="pub-list-item">
                            <div class="pub-list-item-main">
                                <span class="pub-list-item-title">{{ userFullName(user) }}</span>
                            </div>
                            <Button
                                label="Добавить"
                                size="small"
                                outlined
                                :loading="addingId === user.id"
                                @click="addUser(user)"
                            />
                        </div>
                    </div>
                    <div v-else-if="searched && !searching" class="pub-muted">Пользователи не найдены.</div>
                </section>

                <div class="pub-divider"></div>

                <section>
                    <div class="pub-field-label" style="margin-bottom: 0.5rem;">Внешний автор</div>
                    <div class="pub-dialog-form">
                        <div class="pub-dialog-grid">
                            <div class="pub-field">
                                <label for="pub-ext-last">Фамилия *</label>
                                <InputText id="pub-ext-last" v-model="external.lastName" />
                            </div>
                            <div class="pub-field">
                                <label for="pub-ext-first">Имя *</label>
                                <InputText id="pub-ext-first" v-model="external.firstName" />
                            </div>
                            <div class="pub-field">
                                <label for="pub-ext-middle">Отчество</label>
                                <InputText id="pub-ext-middle" v-model="external.middleName" />
                            </div>
                            <div class="pub-field">
                                <label for="pub-ext-position">Должность</label>
                                <InputText id="pub-ext-position" v-model="external.position" />
                            </div>
                        </div>
                        <div class="pub-field">
                            <label for="pub-ext-contacts">Контакты</label>
                            <InputText id="pub-ext-contacts" v-model="external.contacts" placeholder="Email или телефон" />
                        </div>
                        <div class="pub-dialog-actions">
                            <Button
                                label="Добавить внешнего автора"
                                icon="pi pi-plus"
                                :loading="addingExternal"
                                @click="addExternal"
                            />
                        </div>
                    </div>
                </section>
            </div>
        </Dialog>

        <Dialog
            class="pub-modal"
            :visible="editVisible"
            modal
            header="Внешний автор"
            :style="{ width: 'min(480px, 94vw)' }"
            :draggable="false"
            @update:visible="editVisible = $event"
        >
            <div class="pub-dialog-form">
                <div class="pub-field">
                    <label for="pub-edit-contacts">Контакты</label>
                    <InputText id="pub-edit-contacts" v-model="editForm.contacts" />
                </div>
                <div class="pub-field">
                    <label for="pub-edit-position">Должность</label>
                    <InputText id="pub-edit-position" v-model="editForm.position" />
                </div>
                <div class="pub-dialog-actions">
                    <Button label="Отмена" severity="secondary" text @click="editVisible = false" />
                    <Button label="Сохранить" icon="pi pi-check" :loading="savingEdit" @click="saveExternal" />
                </div>
            </div>
        </Dialog>
    </div>
</template>

<script setup>
import { computed, reactive, ref } from 'vue';
import { useConfirm } from 'primevue/useconfirm';
import { useToast } from 'primevue/usetoast';
import {
    addPublicationAuthor,
    deletePublicationAuthor,
    searchPublicationUsers,
    updatePublicationAuthor,
} from '@/api/publications.js';
import { getCurrentUser } from '@/utils/currentUser.js';
import { getApiErrorMessage } from '@/utils/apiErrors.js';
import { getAuthorDisplayName, PublicationStatement } from '@/utils/publicationStatements.js';

const props = defineProps({
    publication: { type: Object, required: true },
    editable: { type: Boolean, default: false },
});

const emit = defineEmits(['changed']);

const confirm = useConfirm();
const toast = useToast();

const currentUser = ref(null);
getCurrentUser().then((user) => {
    currentUser.value = user;
}).catch(() => {
    currentUser.value = null;
});

const currentUserId = computed(() => currentUser.value?.id || '');
const canEdit = computed(() => (
    props.editable && Number(props.publication.statement) === PublicationStatement.Draft
));

const addVisible = ref(false);
const userQuery = ref('');
const userResults = ref([]);
const searching = ref(false);
const searched = ref(false);
const addingId = ref('');
const addingExternal = ref(false);

const external = reactive({
    lastName: '',
    firstName: '',
    middleName: '',
    position: '',
    contacts: '',
});

const editVisible = ref(false);
const editingAuthor = ref(null);
const savingEdit = ref(false);
const editForm = reactive({ contacts: '', position: '' });

const userFullName = (user) => (
    [user.lastName, user.firstName, user.middleName].filter(Boolean).join(' ')
);

const openAddDialog = () => {
    userQuery.value = '';
    userResults.value = [];
    searched.value = false;
    external.lastName = '';
    external.firstName = '';
    external.middleName = '';
    external.position = '';
    external.contacts = '';
    addVisible.value = true;
};

const searchUsers = async () => {
    const query = userQuery.value.trim();
    if (!query) return;

    searching.value = true;
    try {
        const { data } = await searchPublicationUsers(query, 1, 20);
        userResults.value = data.items;
        searched.value = true;
    } catch (error) {
        toast.add({
            severity: 'error',
            summary: 'Ошибка поиска',
            detail: getApiErrorMessage(error, 'Не удалось найти пользователей'),
            life: 3500,
        });
    } finally {
        searching.value = false;
    }
};

const addUser = async (user) => {
    addingId.value = user.id;
    try {
        await addPublicationAuthor(props.publication.id, { userId: user.id });
        toast.add({ severity: 'success', summary: 'Автор добавлен', life: 2500 });
        addVisible.value = false;
        emit('changed');
    } catch (error) {
        toast.add({
            severity: 'error',
            summary: 'Ошибка',
            detail: getApiErrorMessage(error, 'Не удалось добавить автора'),
            life: 3500,
        });
    } finally {
        addingId.value = '';
    }
};

const addExternal = async () => {
    if (!external.lastName.trim() || !external.firstName.trim()) {
        toast.add({
            severity: 'warn',
            summary: 'Проверьте данные',
            detail: 'Для внешнего автора обязательны фамилия и имя',
            life: 3000,
        });
        return;
    }

    addingExternal.value = true;
    try {
        await addPublicationAuthor(props.publication.id, {
            externalAuthor: {
                lastName: external.lastName.trim(),
                firstName: external.firstName.trim(),
                middleName: external.middleName.trim() || null,
                position: external.position.trim() || null,
                contacts: external.contacts.trim() || null,
            },
        });
        toast.add({ severity: 'success', summary: 'Внешний автор добавлен', life: 2500 });
        addVisible.value = false;
        emit('changed');
    } catch (error) {
        toast.add({
            severity: 'error',
            summary: 'Ошибка',
            detail: getApiErrorMessage(error, 'Не удалось добавить автора'),
            life: 3500,
        });
    } finally {
        addingExternal.value = false;
    }
};

const openEditDialog = (author) => {
    editingAuthor.value = author;
    editForm.contacts = author.externalAuthor?.contacts || '';
    editForm.position = author.externalAuthor?.position || '';
    editVisible.value = true;
};

const saveExternal = async () => {
    if (!editingAuthor.value) return;

    savingEdit.value = true;
    try {
        await updatePublicationAuthor(props.publication.id, editingAuthor.value.id, {
            contacts: editForm.contacts.trim() || null,
            position: editForm.position.trim() || null,
        });
        toast.add({ severity: 'success', summary: 'Автор обновлён', life: 2500 });
        editVisible.value = false;
        emit('changed');
    } catch (error) {
        toast.add({
            severity: 'error',
            summary: 'Ошибка',
            detail: getApiErrorMessage(error, 'Не удалось обновить автора'),
            life: 3500,
        });
    } finally {
        savingEdit.value = false;
    }
};

const removeAuthor = (author) => {
    confirm.require({
        header: 'Удалить автора?',
        message: `Автор «${getAuthorDisplayName(author)}» будет удалён из публикации.`,
        icon: 'pi pi-exclamation-triangle',
        rejectProps: { label: 'Отмена', severity: 'secondary', outlined: true },
        acceptProps: { label: 'Удалить', severity: 'danger' },
        accept: async () => {
            try {
                await deletePublicationAuthor(props.publication.id, author.id);
                toast.add({ severity: 'success', summary: 'Автор удалён', life: 2500 });
                emit('changed');
            } catch (error) {
                toast.add({
                    severity: 'error',
                    summary: 'Ошибка',
                    detail: getApiErrorMessage(error, 'Не удалось удалить автора'),
                    life: 3500,
                });
            }
        },
    });
};
</script>

<style scoped>
.pub-dialog-grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
    gap: 0.85rem;
}
</style>

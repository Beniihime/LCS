<template>
    <Dialog
        :visible="clientVisible"
        modal
        :header="client?.id ? 'Редактировать систему' : 'Новая система'"
        :style="{ width: 'min(30rem, calc(100vw - 2rem))' }"
        :draggable="false"
        @update:visible="$emit('update:clientVisible', $event)"
    >
        <p class="brs-dialog-lead">
            Система получит доступ к BRS по ключу. Ключ можно скопировать из карточки.
        </p>

        <div class="brs-form">
            <label class="brs-field">
                <span>Название системы</span>
                <InputText
                    v-model="form.name"
                    autofocus
                    :maxlength="120"
                    placeholder="Например, 1С:Университет"
                    :invalid="Boolean(errors.name)"
                />
                <small v-if="errors.name" class="brs-field-error">{{ errors.name }}</small>
            </label>

            <label class="brs-field">
                <span>Ключ доступа</span>
                <div class="brs-key-field">
                    <Password
                        v-model="form.key"
                        :feedback="false"
                        toggle-mask
                        :maxlength="200"
                        placeholder="Секретный ключ"
                        :invalid="Boolean(errors.key)"
                    />
                    <Button
                        icon="pi pi-refresh"
                        severity="secondary"
                        outlined
                        aria-label="Сгенерировать новый ключ"
                        title="Сгенерировать новый ключ"
                        @click="generateKey"
                    />
                </div>
                <small v-if="errors.key" class="brs-field-error">{{ errors.key }}</small>
                <small v-else class="brs-field-hint">
                    Новый ключ вступит в силу после сохранения.
                </small>
            </label>

            <label class="brs-field brs-field--inline">
                <ToggleSwitch v-model="form.isActive" />
                <span>Система активна</span>
            </label>
        </div>

        <template #footer>
            <Button label="Отмена" severity="secondary" text :disabled="clientSaving" @click="close" />
            <Button
                :label="client?.id ? 'Сохранить' : 'Добавить'"
                icon="pi pi-check"
                :loading="clientSaving"
                @click="submit"
            />
        </template>
    </Dialog>

    <Dialog
        :visible="deleteVisible"
        modal
        header="Удалить систему?"
        :style="{ width: 'min(28rem, calc(100vw - 2rem))' }"
        :draggable="false"
        @update:visible="$emit('update:deleteVisible', $event)"
    >
        <p class="brs-dialog-lead">
            Система «{{ deleteClient?.name }}» потеряет доступ к BRS. Действие нельзя отменить.
        </p>

        <template #footer>
            <Button label="Отмена" severity="secondary" text :disabled="deleting" @click="closeDelete" />
            <Button label="Удалить" icon="pi pi-trash" severity="danger" :loading="deleting" @click="$emit('delete')" />
        </template>
    </Dialog>
</template>

<script setup>
import { reactive, watch } from 'vue';

const props = defineProps({
    clientVisible: { type: Boolean, default: false },
    client: { type: Object, default: null },
    clients: { type: Array, default: () => [] },
    clientSaving: { type: Boolean, default: false },
    deleteVisible: { type: Boolean, default: false },
    deleteClient: { type: Object, default: null },
    deleting: { type: Boolean, default: false },
});

const emit = defineEmits(['update:clientVisible', 'update:deleteVisible', 'submit', 'delete']);

const form = reactive({
    id: null,
    name: '',
    key: '',
    isActive: true,
});
const errors = reactive({ name: '', key: '' });

watch(() => props.clientVisible, (visible) => {
    if (!visible) return;

    form.id = props.client?.id ?? null;
    form.name = props.client?.name ?? '';
    form.key = props.client?.key ?? '';
    form.isActive = props.client?.isActive ?? true;
    errors.name = '';
    errors.key = '';
});

const close = () => emit('update:clientVisible', false);
const closeDelete = () => emit('update:deleteVisible', false);

const generateKey = () => {
    const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
    const bytes = crypto.getRandomValues(new Uint8Array(64));

    form.key = Array.from(bytes, (byte) => alphabet[byte % alphabet.length]).join('');
    errors.key = '';
};

const submit = () => {
    const name = form.name.trim();
    const key = form.key.trim();

    errors.name = '';
    errors.key = '';

    if (!name) {
        errors.name = 'Название не может быть пустым.';
    } else if (props.clients.some((client) => (
        client.id !== form.id && client.name.trim().toLocaleLowerCase('ru-RU') === name.toLocaleLowerCase('ru-RU')
    ))) {
        errors.name = 'Система с таким названием уже существует.';
    }

    if (!key) {
        errors.key = 'Ключ не может быть пустым.';
    } else if (props.clients.some((client) => client.id !== form.id && client.key.trim() === key)) {
        errors.key = 'Система с таким ключом уже существует.';
    }

    if (errors.name || errors.key) return;

    emit('submit', {
        id: form.id,
        name,
        key,
        isActive: form.isActive,
    });
};
</script>

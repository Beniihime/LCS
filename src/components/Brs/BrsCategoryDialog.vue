<template>
    <Dialog
        :visible="visible"
        modal
        :header="title"
        :style="{ width: 'min(30rem, calc(100vw - 2rem))' }"
        :draggable="false"
        @update:visible="$emit('update:visible', $event)"
    >
        <p class="brs-dialog-lead">
            {{ isGroup
                ? 'Группа объединяет категории внутри одного раздела.'
                : `Категория внутри «${parentName || 'выбранной группы'}».` }}
        </p>

        <div class="brs-form">
            <label class="brs-field">
                <span>Название</span>
                <InputText
                    v-model="form.name"
                    autofocus
                    :maxlength="120"
                    placeholder="Например, Учебная работа"
                    :invalid="Boolean(error)"
                />
            </label>

            <template v-if="!isGroup">
                <div class="brs-form-row">
                    <label class="brs-field">
                        <span>Баллы</span>
                        <InputNumber
                            v-model="form.score"
                            :min="0"
                            :max="1000"
                            :use-grouping="false"
                            input-class="brs-number-input"
                        />
                    </label>
                    <label class="brs-field">
                        <span>Срок жизни, мес.</span>
                        <InputNumber
                            v-model="form.scoreLifeTime"
                            :min="0"
                            :use-grouping="false"
                            input-class="brs-number-input"
                            placeholder="Бессрочно"
                        />
                    </label>
                </div>

                <label class="brs-field brs-field--inline">
                    <ToggleSwitch v-model="form.isActive" />
                    <span>Категория активна</span>
                </label>
            </template>

            <small v-if="error" class="brs-field-error">{{ error }}</small>
            <small v-else-if="errorMessage" class="brs-field-error">{{ errorMessage }}</small>
        </div>

        <template #footer>
            <Button label="Отмена" severity="secondary" text :disabled="saving" @click="close" />
            <Button
                :label="isGroup ? 'Создать группу' : 'Создать категорию'"
                icon="pi pi-check"
                :loading="saving"
                @click="submit"
            />
        </template>
    </Dialog>
</template>

<script setup>
import { computed, reactive, ref, watch } from 'vue';

const props = defineProps({
    visible: { type: Boolean, default: false },
    parentId: { type: String, default: null },
    parentName: { type: String, default: '' },
    isGroup: { type: Boolean, default: true },
    saving: { type: Boolean, default: false },
    errorMessage: { type: String, default: '' },
    validate: { type: Function, default: () => null },
});

const emit = defineEmits(['update:visible', 'submit']);

const form = reactive({
    name: '',
    score: 10,
    scoreLifeTime: 12,
    isActive: true,
});
const error = ref('');

const title = computed(() => (props.isGroup ? 'Новая группа' : 'Новая категория'));

const reset = () => {
    form.name = '';
    form.score = 10;
    form.scoreLifeTime = 12;
    form.isActive = true;
    error.value = '';
};

watch(() => props.visible, (visible) => {
    if (visible) reset();
});

const close = () => {
    emit('update:visible', false);
};

const submit = () => {
    const payload = {
        parentId: props.parentId,
        isGroup: props.isGroup,
        name: form.name.trim(),
        score: form.score,
        scoreLifeTime: props.isGroup ? null : form.scoreLifeTime,
        isActive: form.isActive,
    };

    const validationError = props.validate(payload);
    if (validationError) {
        error.value = validationError;
        return;
    }

    error.value = '';
    emit('submit', payload);
};
</script>

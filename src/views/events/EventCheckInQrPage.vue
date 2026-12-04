<template>
    <main class="event-checkin-page">
        <section class="event-checkin-card">
            <template v-if="loading">
                <ProgressSpinner style="width: 46px; height: 46px" strokeWidth="4" />
                <h1>Отмечаем посещение…</h1>
                <p class="event-checkin-text">Пожалуйста, подождите.</p>
            </template>

            <template v-else-if="success">
                <div class="event-checkin-icon event-checkin-icon--success">
                    <i class="pi pi-check" aria-hidden="true"></i>
                </div>
                <h1>Вы отмечены на мероприятии</h1>
                <p class="event-checkin-text">Посещение успешно подтверждено.</p>
                <Button label="На Главную" icon="pi pi-home" @click="goHome" />
            </template>

            <template v-else>
                <div class="event-checkin-icon event-checkin-icon--error">
                    <i class="pi pi-times" aria-hidden="true"></i>
                </div>
                <h1>Не удалось отметить посещение</h1>
                <p class="event-checkin-text">{{ errorMessage }}</p>
                <div class="event-checkin-actions">
                    <Button
                        label="Повторить"
                        icon="pi pi-refresh"
                        severity="secondary"
                        outlined
                        :loading="loading"
                        @click="checkIn"
                    />
                    <Button label="На Главную" icon="pi pi-home" @click="goHome" />
                </div>
            </template>
        </section>
    </main>
</template>

<script setup>
import { onMounted, ref } from 'vue';

import { useRoute, useRouter } from 'vue-router';

import { checkInQr } from '@/api/events.js';

const route = useRoute();
const router = useRouter();

const loading = ref(true);
const success = ref(false);
const errorMessage = ref('');

const getErrorMessage = (error) => (
    error?.response?.data?.detail
    || error?.response?.data?.title
    || error?.message
    || 'Попробуйте ещё раз или обратитесь к организатору.'
);

const checkIn = async () => {
    const eventId = route.params.eventId;
    const code = route.params.code;

    if (!eventId || !code) {
        loading.value = false;
        success.value = false;
        errorMessage.value = 'Некорректная ссылка для отметки посещения.';
        return;
    }

    loading.value = true;
    success.value = false;
    errorMessage.value = '';

    try {
        await checkInQr(eventId, code);
        success.value = true;
    } catch (error) {
        errorMessage.value = getErrorMessage(error);
    } finally {
        loading.value = false;
    }
};

const goHome = () => router.push('/overview');

onMounted(checkIn);
</script>

<style scoped>
.event-checkin-page {
    display: flex;
    align-items: center;
    justify-content: center;
    min-height: 100vh;
    padding: 1.5rem;
}

.event-checkin-card {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 0.9rem;
    width: min(100%, 460px);
    padding: 2rem 1.75rem;
    border: 1px solid color-mix(in srgb, var(--p-primary-color) 16%, var(--p-grey-4));
    border-radius: 20px;
    background: var(--p-bg-color-1);
    box-shadow: 0 20px 44px rgba(15, 23, 42, 0.1);
    text-align: center;
}

.event-checkin-card h1 {
    margin: 0;
    color: var(--p-text-color);
    font-size: clamp(1.2rem, 1rem + 1vw, 1.6rem);
    font-weight: 800;
    letter-spacing: -0.02em;
}

.event-checkin-text {
    margin: 0;
    color: var(--p-text-muted-color, var(--p-grey-1));
    font-size: 0.95rem;
    line-height: 1.45;
}

.event-checkin-icon {
    display: grid;
    width: 72px;
    height: 72px;
    place-items: center;
    border-radius: 999px;
    color: #fff;
    font-size: 1.8rem;
}

.event-checkin-icon--success {
    background: var(--p-green-500, #22c55e);
}

.event-checkin-icon--error {
    background: var(--p-red-500, #ef4444);
}

.event-checkin-actions {
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    gap: 0.6rem;
}
</style>

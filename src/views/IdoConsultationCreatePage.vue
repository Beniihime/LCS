<template>
    <main :class="['ido-create-page', { 'ido-create-page-public': !isUserAuthenticated }]">
        <section v-if="!isUserAuthenticated" class="ido-public-hero">
            <div class="ido-public-copy">
                <div class="ido-public-copy-glow ido-public-copy-glow-top"></div>
                <div class="ido-public-copy-glow ido-public-copy-glow-bottom"></div>
                <span class="ido-public-badge">Дополнительные консультации</span>
                <h1 class="ido-public-title">Подача заявки</h1>
                <p class="ido-public-description">
                    Заполните данные заказчика, выберите преподавателя и сразу получите готовый документ.
                </p>
                <div class="ido-public-points">
                    <div class="ido-public-point">
                        <i class="pi pi-check-circle"></i>
                        <span>Форма доступна публично</span>
                    </div>
                    <div class="ido-public-point">
                        <i class="pi pi-users"></i>
                        <span>Выбор преподавателя из списка</span>
                    </div>
                    <div class="ido-public-point">
                        <i class="pi pi-file-word"></i>
                        <span>Документ формируется сразу после отправки</span>
                    </div>
                </div>
            </div>
            <div class="ido-public-side">
                <div class="ido-public-card">
                    <div class="ido-public-inline-card">
                        <div class="ido-public-card-title">Что понадобится</div>
                            <ul class="ido-public-list">
                                <li>Данные документа, удостоверяющего личность</li>
                                <li>Контактный телефон</li>
                                <li>Тема и объем консультации</li>
                            </ul>
                    </div>
                    <div class="ido-public-requisites">
                        <div class="ido-public-requisites-glow ido-public-requisites-glow-top"></div>
                        <div class="ido-public-requisites-glow ido-public-requisites-glow-bottom"></div>
                        <div class="ido-public-requisites-head">
                            <div class="ido-public-requisites-heading">
                                <span class="ido-public-requisites-badge">Реквизиты</span>
                            </div>
                        </div>
                        <div class="ido-public-requisites-body">
                            <div class="ido-public-qr-wrap">
                                <div class="ido-public-qr-box" aria-hidden="true">
                                    <QrCodeImage
                                        class="ido-public-qr-code"
                                        :value="PAYMENT_QR_VALUE"
                                        :size="250"
                                        form="rounded"
                                        corners-square-type="extra-rounded"
                                        corners-dot-type="dot"
                                        transparent
                                        gradient-from="var(--ido-text)"
                                        gradient-to="var(--p-primary-color)"
                                    />
                                </div>
                                <span class="ido-public-qr-hint">
                                    <i class="pi pi-camera"></i>
                                    Наведите камеру банка
                                </span>
                            </div>
                            <div class="ido-public-inn-box">
                                <span class="ido-public-inn-label">ИНН</span>
                                <strong class="ido-public-inn-value" aria-label="ИНН 5502029210">
                                    <span v-for="(digit, index) in INN_VALUE" :key="index">{{ digit }}</span>
                                </strong>
                                <span class="ido-public-inn-note">Используйте этот реквизит при оплате</span>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </section>

        <div :class="['ido-form-shell', { 'ido-form-shell-public': !isUserAuthenticated }]">
            <IdoConsultationForm />
        </div>
    </main>
</template>

<script setup>
import QrCodeImage from '@/components/Events/QrCodeImage.vue';
import IdoConsultationForm from '@/components/Ido/IdoConsultationForm.vue';
import { isAuthenticated } from '@/utils/auth.js';

const PAYMENT_QR_VALUE = 'ST00012|Name=УФК ПО ОМСКОЙ ОБЛАСТИ (ФГБОУ ВО "СибАДИ" Л/СЧ 20526У33740)|PersonalAcc=03214643000000015200|BankName=ОТДЕЛЕНИЕ ОМСК БАНКА РОССИИ//УФК по Омской области г Омск|BIC=015209001|CorrespAcc=40102810245370000044|PayeeINN=5502029210|KPP=550101001|CBC=00000000000000000130|OKTMO=52701000|Category=1';
const INN_VALUE = '5502029210';
const isUserAuthenticated = isAuthenticated();
</script>

<style scoped>
.ido-create-page {
    height: 100%;
}

.ido-create-page-public {
    --ido-surface: rgba(255, 255, 255, 0.88);
    --ido-surface-solid: #ffffff;
    --ido-surface-soft: rgba(255, 255, 255, 0.82);
    --ido-surface-strong: rgba(255, 255, 255, 0.96);
    --ido-text: #0f172a;
    --ido-text-soft: #334155;
    --ido-text-muted: #64748b;
    --ido-text-list: #475569;
    --ido-highlight: rgba(255, 255, 255, 0.86);
    --ido-shadow: rgba(15, 23, 42, 0.08);
    --ido-shadow-soft: rgba(15, 23, 42, 0.04);
    --ido-shadow-strong: rgba(15, 23, 42, 0.09);

    min-height: 100%;
    padding: 2rem 1.25rem 2.5rem;
}

.p-dark .ido-create-page-public {
    --ido-surface: rgba(44, 44, 46, 0.88);
    --ido-surface-solid: #2c2c2e;
    --ido-surface-soft: rgba(58, 58, 60, 0.82);
    --ido-surface-strong: rgba(58, 58, 60, 0.96);
    --ido-text: #ffffff;
    --ido-text-soft: #d1d5db;
    --ido-text-muted: #9ca3af;
    --ido-text-list: #c7c7cc;
    --ido-highlight: rgba(255, 255, 255, 0.08);
    --ido-shadow: rgba(0, 0, 0, 0.35);
    --ido-shadow-soft: rgba(0, 0, 0, 0.25);
    --ido-shadow-strong: rgba(0, 0, 0, 0.45);
}

.ido-public-hero {
    max-width: 1180px;
    margin: 0 auto 1.25rem;
    display: grid;
    grid-template-columns: minmax(0, 1.7fr) minmax(280px, 0.9fr);
    gap: 1rem;
    align-items: stretch;
}

.ido-public-copy,
.ido-public-card {
    border-radius: 28px;
    border: 1px solid rgba(var(--p-primary-500-rgb), 0.14);
    background: var(--ido-surface);
    box-shadow: 0 18px 44px var(--ido-shadow);
    backdrop-filter: blur(12px);
}

.ido-public-copy {
    position: relative;
    padding: 2rem;
    overflow: hidden;
}

.ido-public-copy-glow {
    position: absolute;
    border-radius: 999px;
    pointer-events: none;
    filter: blur(10px);
}

.ido-public-copy-glow-top {
    top: -54px;
    right: 42px;
    width: 170px;
    height: 170px;
    background: rgba(var(--p-primary-500-rgb), 0.08);
}

.ido-public-copy-glow-bottom {
    left: -64px;
    bottom: -72px;
    width: 220px;
    height: 220px;
    background: rgba(var(--p-primary-500-rgb), 0.06);
}

.ido-public-badge {
    position: relative;
    z-index: 1;
    display: inline-flex;
    align-items: center;
    min-height: 32px;
    padding: 0.35rem 0.8rem;
    border-radius: 999px;
    background: rgba(var(--p-primary-500-rgb), 0.1);
    color: var(--p-primary-color);
    font-size: 0.82rem;
    font-weight: 700;
    letter-spacing: 0.03em;
}

.ido-public-title {
    position: relative;
    z-index: 1;
    margin: 1rem 0 0;
    font-size: clamp(2rem, 3vw, 3rem);
    line-height: 1.05;
    letter-spacing: -0.04em;
    color: var(--ido-text);
}

.ido-public-description {
    position: relative;
    z-index: 1;
    margin: 1rem 0 0;
    max-width: 58ch;
    font-size: 1.03rem;
    line-height: 1.7;
    color: var(--ido-text-soft);
}

.ido-public-inline-card {
    position: relative;
    z-index: 1;
    padding: 1.15rem 1.2rem;
    border-radius: 24px;
    border: 1px solid rgba(var(--p-primary-500-rgb), 0.14);
    background:
        linear-gradient(145deg, rgba(var(--p-primary-500-rgb), 0.1), var(--ido-surface-solid)),
        var(--ido-surface-solid);
    box-shadow:
        inset 0 1px 0 var(--ido-highlight),
        0 12px 26px var(--ido-shadow-soft);
}

.ido-public-points {
    position: relative;
    z-index: 1;
    display: grid;
    grid-template-columns: repeat(1, minmax(0, 1fr));
    gap: 0.85rem;
    margin-top: 1.5rem;
}

.ido-public-point {
    display: flex;
    align-items: flex-start;
    gap: 0.65rem;
    padding: 1rem 1.05rem;
    border-radius: 20px;
    border: 1px solid rgba(var(--p-primary-500-rgb), 0.08);
    background:
        linear-gradient(180deg, var(--ido-surface-solid), rgba(var(--p-primary-500-rgb), 0.05)),
        var(--ido-surface-solid);
    color: var(--ido-text-soft);
    font-weight: 600;
    box-shadow: 0 10px 22px var(--ido-shadow-soft);
}

.ido-public-point .pi {
    margin-top: 0.15rem;
    color: var(--p-primary-color);
}

.ido-public-side {
    display: flex;
}

.ido-public-card {
    width: 100%;
    padding: 1.5rem;
    display: flex;
    flex-direction: column;
    gap: 1rem;
}

.ido-public-card-title {
    font-size: 1rem;
    font-weight: 700;
    color: var(--ido-text);
}

.ido-public-list {
    margin: 1rem 0 0;
    padding-left: 1.2rem;
    color: var(--ido-text-list);
    line-height: 1.8;
}

.ido-public-requisites {
    position: relative;
    padding: 1rem;
    border-radius: 22px;
    border: 1px solid rgba(var(--p-primary-500-rgb), 0.14);
    background:
        linear-gradient(160deg, rgba(var(--p-primary-500-rgb), 0.16), var(--ido-surface-strong) 42%, rgba(var(--p-primary-500-rgb), 0.05)),
        var(--ido-surface-solid);
    box-shadow:
        inset 0 1px 0 var(--ido-highlight),
        0 18px 36px var(--ido-shadow);
    width: 100%;
    overflow: hidden;
}

.ido-public-requisites-glow {
    position: absolute;
    border-radius: 999px;
    pointer-events: none;
    filter: blur(8px);
}

.ido-public-requisites-glow-top {
    top: -32px;
    right: -18px;
    width: 140px;
    height: 140px;
    background: rgba(var(--p-primary-500-rgb), 0.14);
}

.ido-public-requisites-glow-bottom {
    left: -36px;
    bottom: -54px;
    width: 160px;
    height: 160px;
    background: rgba(var(--p-primary-500-rgb), 0.08);
}

.ido-public-requisites-head {
    position: relative;
    z-index: 1;
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 0.75rem;
    flex-wrap: wrap;
}

.ido-public-requisites-heading {
    display: flex;
    flex-direction: column;
    gap: 0.55rem;
}

.ido-public-requisites-badge {
    display: inline-flex;
    align-items: center;
    min-height: 28px;
    padding: 0.2rem 0.7rem;
    border-radius: 999px;
    background: rgba(var(--p-primary-500-rgb), 0.12);
    color: var(--ido-text);
    font-size: 0.78rem;
    font-weight: 700;
    letter-spacing: 0.04em;
    text-transform: uppercase;
}

.ido-public-requisites-title {
    color: var(--ido-text);
    font-size: 1.15rem;
    font-weight: 800;
    letter-spacing: -0.02em;
}

.ido-public-requisites-caption {
    max-width: 18ch;
    color: var(--ido-text-muted);
    font-size: 0.84rem;
    line-height: 1.45;
    text-align: right;
}

.ido-public-requisites-body {
    position: relative;
    z-index: 1;
    display: grid;
    grid-template-columns: 1fr;
    justify-items: center;
    gap: 1.25rem;
    margin-top: 1.15rem;
}

.ido-public-qr-wrap {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 0.7rem;
    width: min(100%, 250px);
}

.ido-public-qr-box {
    position: relative;
    isolation: isolate;
    width: 100%;
    aspect-ratio: 1;
}

.ido-public-qr-box::before {
    position: absolute;
    z-index: -1;
    inset: -11px;
    border: 1px solid rgba(59, 130, 246, 0.18);
    border-radius: 28px;
    background:
        linear-gradient(145deg, rgba(59, 130, 246, 0.14), rgba(255, 255, 255, 0.04)),
        radial-gradient(circle at 20% 15%, rgba(255, 255, 255, 0.7), transparent 55%);
    box-shadow:
        0 18px 42px rgba(37, 99, 235, 0.16),
        inset 0 1px 0 rgba(255, 255, 255, 0.65);
    content: '';
}

.ido-public-qr-code {
    display: block;
    width: 100%;
    height: 100%;
    color: var(--ido-text);
}

.ido-public-qr-hint {
    display: flex;
    align-items: center;
    gap: 0.4rem;
    color: var(--ido-text-muted);
    font-size: 0.78rem;
    line-height: 1.3;
}

.ido-public-qr-hint i {
    color: var(--p-primary-color);
    font-size: 0.8rem;
}

.ido-public-inn-box {
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
    width: 100%;
    min-width: 0;
}

.ido-public-inn-label {
    color: var(--ido-text-muted);
    font-size: 0.8rem;
    font-weight: 700;
    letter-spacing: 0.06em;
    text-transform: uppercase;
}

.ido-public-inn-value {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    padding: 0;
    color: var(--ido-text);
    font-size: 1.45rem;
    font-weight: 700;
    line-height: 1;
    font-variant-numeric: tabular-nums;
}

.ido-public-inn-value span {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    min-width: 1.05ch;
}

.ido-public-inn-note {
    color: var(--ido-text-muted);
    font-size: 0.88rem;
    line-height: 1.5;
}

.ido-form-shell {
    height: 100%;
}

.ido-form-shell-public {
    max-width: 1180px;
    margin: 0 auto;
    border-radius: 32px;
    border: 1px solid rgba(var(--p-primary-500-rgb), 0.12);
    background: var(--ido-surface-soft);
    box-shadow: 0 22px 60px var(--ido-shadow-strong);
    backdrop-filter: blur(12px);
    overflow: hidden;
}

@media (max-width: 992px) {
    .ido-public-hero {
        grid-template-columns: 1fr;
    }

    .ido-public-points {
        grid-template-columns: 1fr;
    }
}

@media (max-width: 768px) {
    .ido-create-page-public {
        padding: 1rem 0.75rem 1.5rem;
    }

    .ido-public-copy,
    .ido-public-card {
        border-radius: 22px;
    }

    .ido-public-copy {
        padding: 1.4rem;
    }

    .ido-public-requisites-body {
        grid-template-columns: 1fr;
    }

    .ido-public-qr-box {
        max-width: 250px;
        margin: 0 auto;
    }

    .ido-form-shell-public {
        border-radius: 24px;
    }
}
</style>

<template>
    <main class="login-guide-page">
        <div class="login-guide">
            <div class="guide-layout" ref="revealRoot">
                <aside class="guide-toc" aria-label="Содержание">
                    <div class="guide-toc-intro">
                        <span class="guide-kicker">Инструкция · ЛКС СибАДИ</span>
                        <h1>Как войти<br />в систему</h1>
                        <p>
                            Через Систему единого входа — от первого открытия
                            страницы до главного экрана.
                        </p>
                    </div>

                    <a :href="AUTH_URL" class="guide-toc-cta" target="_blank" rel="noopener">
                        Открыть страницу входа
                        <i class="pi pi-arrow-up-right"></i>
                    </a>

                    <nav class="guide-toc-list">
                        <a
                            v-for="chapter in chapters"
                            :key="chapter.id"
                            :href="`#${chapter.id}`"
                            class="guide-toc-link"
                        >
                            <span class="guide-toc-range">{{ chapter.range }}</span>
                            <span class="guide-toc-label">{{ chapter.label }}</span>
                            <span class="guide-toc-count">{{ chapter.steps.length }}</span>
                        </a>
                    </nav>

                    <div class="guide-toc-hint">
                        Не получается войти? Напишите в поддержку
                        <a href="mailto:supportlks@sibadi.org">supportlks@sibadi.org</a>
                    </div>

                    <a :href="AUTH_URL" class="guide-toc-cta guide-toc-cta--compact" target="_blank" rel="noopener">
                        Открыть страницу входа
                        <i class="pi pi-arrow-up-right"></i>
                    </a>
                </aside>

                <div class="guide-content">
                    <div class="guide-content-bar">
                        <span class="guide-bar-label">14 шагов · 2 части</span>
                        <a :href="AUTH_URL" class="guide-bar-link" target="_blank" rel="noopener">
                            Открыть страницу входа
                            <i class="pi pi-arrow-up-right"></i>
                        </a>
                    </div>

                    <section
                        v-for="chapter in chapters"
                        :id="chapter.id"
                        :key="chapter.id"
                        class="guide-chapter"
                    >
                        <div class="guide-chapter-head guide-reveal">
                            <span class="guide-chapter-range">{{ chapter.range }}</span>
                            <h2>{{ chapter.label }}</h2>
                        </div>

                        <ol class="guide-steps">
                            <li
                                v-for="step in chapter.steps"
                                :id="step.id"
                                :key="step.id"
                                class="guide-step guide-reveal"
                            >
                                <div class="guide-step-rail" aria-hidden="true">
                                    <span class="guide-step-dot">{{ step.number }}</span>
                                    <span class="guide-step-line"></span>
                                </div>

                                <article class="guide-step-card">
                                    <h3 class="guide-step-title">{{ step.title }}</h3>

                                    <p class="guide-step-text">
                                        <template v-for="(part, idx) in step.textParts" :key="idx">
                                            <a v-if="part.anchor" :href="`#${part.anchor}`" class="guide-anchor-link">{{ part.text }}</a>
                                            <span v-else-if="part.external" class="guide-url">{{ part.text }}</span>
                                            <template v-else>{{ part.text }}</template>
                                        </template>
                                    </p>

                                    <figure v-if="step.image" class="guide-figure" :class="{ 'guide-figure--wide': step.wide }">
                                        <div class="guide-figure-frame">
                                            <img :src="step.image" :alt="step.caption || step.title" loading="lazy" />
                                        </div>
                                        <figcaption v-if="step.caption">{{ step.caption }}</figcaption>
                                    </figure>

                                    <aside v-if="step.note" class="guide-note">
                                        <span class="guide-note-title">
                                            <i class="pi pi-info-circle"></i>
                                            Примечание
                                        </span>
                                        <p>{{ step.note }}</p>
                                        <figure v-if="step.noteImage" class="guide-figure guide-figure--note">
                                            <div class="guide-figure-frame">
                                                <img :src="step.noteImage" :alt="`${step.title}, примечание`" loading="lazy" />
                                            </div>
                                        </figure>
                                        <p v-if="step.noteAfter">{{ step.noteAfter }}</p>
                                    </aside>
                                </article>
                            </li>
                        </ol>
                    </section>

                    <footer class="guide-footer guide-reveal">
                        <span class="guide-footer-icon" aria-hidden="true">
                            <i class="pi pi-check"></i>
                        </span>
                        <div>
                            <span class="guide-footer-title">Готово — вы в личном кабинете</span>
                            <p>
                                Дальше доступны расписание, мероприятия, справки, опросы и остальные разделы.
                                Если вход не удался, повторите шаги восстановления пароля или напишите в поддержку.
                            </p>
                        </div>
                    </footer>
                </div>
            </div>
        </div>
    </main>
</template>

<script setup>
import { onBeforeUnmount, onMounted, ref } from 'vue';
import step01 from '@/assets/instructions/login-guide/step-01.webp';
import step02 from '@/assets/instructions/login-guide/step-02.webp';
import step03 from '@/assets/instructions/login-guide/step-03.webp';
import step04 from '@/assets/instructions/login-guide/step-04.webp';
import step05 from '@/assets/instructions/login-guide/step-05.webp';
import step06 from '@/assets/instructions/login-guide/step-06.webp';
import step07 from '@/assets/instructions/login-guide/step-07.webp';
import step07Note from '@/assets/instructions/login-guide/step-07-note.webp';
import step09 from '@/assets/instructions/login-guide/step-09.webp';
import step10 from '@/assets/instructions/login-guide/step-10.webp';
import step12 from '@/assets/instructions/login-guide/step-12.webp';
import step13 from '@/assets/instructions/login-guide/step-13.webp';
import step14 from '@/assets/instructions/login-guide/step-14.webp';

const AUTH_URL = 'https://lk.sibadi.org/auth';

const revealRoot = ref(null);
let revealObserver = null;

onBeforeUnmount(() => {
    revealObserver?.disconnect();
    revealObserver = null;
});

onMounted(() => {
    const prefersReducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const targets = Array.from(revealRoot.value?.querySelectorAll('.guide-reveal') ?? []);

    if (prefersReducedMotion || typeof IntersectionObserver === 'undefined') {
        targets.forEach((el) => el.classList.add('is-visible'));
        return;
    }

    revealObserver = new IntersectionObserver(
        (entries) => {
            entries.forEach((entry) => {
                if (!entry.isIntersecting) return;
                entry.target.classList.add('is-visible');
                revealObserver.unobserve(entry.target);
            });
        },
        { rootMargin: '0px 0px -8% 0px', threshold: 0.06 },
    );

    targets.forEach((el, index) => {
        const rect = el.getBoundingClientRect();
        const alreadyInView = rect.top < window.innerHeight && rect.bottom > 0;

        if (alreadyInView) {
            el.style.transitionDelay = `${Math.min(index, 5) * 60}ms`;
            el.classList.add('is-visible');
            return;
        }

        el.style.transitionDelay = '';
        revealObserver.observe(el);
    });
});

onBeforeUnmount(() => {
    revealObserver?.disconnect();
    revealObserver = null;
});

const chapters = [
    {
        id: 'chapter-password',
        range: 'Часть 1',
        label: 'Восстановление пароля',
        steps: [
            {
                id: 'step-1',
                number: 1,
                title: 'Откройте страницу входа',
                textParts: [
                    { text: 'Перейдите на страницу входа: ' },
                    { text: AUTH_URL, external: true },
                    { text: '.' },
                ],
                image: step01,
                caption: 'Страница входа в ЛКС',
                wide: true,
            },
            {
                id: 'step-2',
                number: 2,
                title: 'Выберите «Система единого входа»',
                textParts: [
                    { text: 'Нажмите на кнопку Система единого входа — она обведена красной рамкой.' },
                ],
                image: step02,
                caption: 'Кнопка перехода в СЕИ',
            },
            {
                id: 'step-3',
                number: 3,
                title: 'Запросите восстановление',
                textParts: [
                    { text: 'Если вы впервые используете Систему единого входа, нажмите Восстановить пароль. Если данные для входа уже есть — переходите к ' },
                    { text: 'шагу 12', anchor: 'step-12' },
                    { text: '.' },
                ],
                image: step03,
                caption: 'Ссылка «Восстановить пароль»',
            },
            {
                id: 'step-4',
                number: 4,
                title: 'Укажите свою почту',
                textParts: [
                    { text: 'В поле Email введите адрес, который вы указывали при трудоустройстве и на который приходит расчётный листок.' },
                ],
                image: step04,
                caption: 'Поле Email',
            },
            {
                id: 'step-5',
                number: 5,
                title: 'Отправьте запрос',
                textParts: [
                    { text: 'Нажмите кнопку Отправить запрос.' },
                ],
                image: step05,
                caption: 'Кнопка «Отправить запрос»',
            },
            {
                id: 'step-6',
                number: 6,
                title: 'Проверьте почту',
                textParts: [
                    { text: 'Перейдите в свой почтовый сервис — там будет письмо от СибАДИ с темой «Сброс пароля».' },
                ],
                image: step06,
                caption: 'Письмо в почтовом ящике',
                wide: true,
            },
            {
                id: 'step-7',
                number: 7,
                title: 'Перейдите по ссылке сброса',
                textParts: [
                    { text: 'Откройте письмо и нажмите кнопку Сбросить пароль (если кнопка не работает — скопируйте ссылку под ней).' },
                ],
                image: step07,
                caption: 'Кнопка «Сбросить пароль» в письме',
                wide: true,
                note: 'При переходе почтовый сервис может запросить подтверждение.',
                noteImage: step07Note,
                noteAfter: 'Нажмите Продолжить (название кнопки зависит от сервиса). После этого откроется страница восстановления пароля.',
            },
            {
                id: 'step-8',
                number: 8,
                title: 'Задайте новый пароль',
                textParts: [
                    { text: 'Введите новый пароль и повторите его в поле ниже.' },
                ],
                note: 'Пароль — минимум 8 символов, буквы в верхнем и нижнем регистре и хотя бы одна цифра.',
            },
            {
                id: 'step-9',
                number: 9,
                title: 'Сохраните пароль',
                textParts: [
                    { text: 'Нажмите кнопку Установить пароль.' },
                ],
                image: step09,
                caption: 'Кнопка «Установить пароль»',
            },
            {
                id: 'step-10',
                number: 10,
                title: 'Вернитесь к странице входа',
                textParts: [
                    { text: 'После успешного изменения пароля вернитесь на страницу входа ' },
                    { text: AUTH_URL, external: true },
                    { text: '.' },
                ],
                image: step10,
                caption: 'Пароль обновлён',
                wide: true,
            },
        ],
    },
    {
        id: 'chapter-login',
        range: 'Часть 2',
        label: 'Вход в личный кабинет',
        steps: [
            {
                id: 'step-11',
                number: 11,
                title: 'Снова выберите «Система единого входа»',
                textParts: [
                    { text: 'На странице входа нажмите кнопку Система единого входа.' },
                ],
            },
            {
                id: 'step-12',
                number: 12,
                title: 'Введите почту и пароль',
                textParts: [
                    { text: 'Введите адрес электронной почты и пароль, затем нажмите Войти.' },
                ],
                image: step12,
                caption: 'Форма входа в СЕИ',
            },
            {
                id: 'step-13',
                number: 13,
                title: 'Разрешите доступ',
                textParts: [
                    { text: 'Система единого входа запросит разрешение на доступ к учётной записи. Нажмите Разрешить.' },
                ],
                image: step13,
                caption: 'Кнопка «Разрешить»',
            },
            {
                id: 'step-14',
                number: 14,
                title: 'Вы в личном кабинете',
                textParts: [
                    { text: 'Вас перенаправит на главную страницу Личного кабинета СибАДИ.' },
                ],
                image: step14,
                caption: 'Главная страница ЛКС',
                wide: true,
            },
        ],
    },
];
</script>

<style scoped>
.login-guide-page {
    min-height: 100dvh;
    padding: clamp(1.5rem, 2.6vw, 2.5rem) var(--app-page-padding-x) 4rem;
    background: var(--p-bg-color-2);
}

.login-guide {
    max-width: 1180px;
    margin: 0 auto;
}

/* Head */

.guide-content-bar {
    display: none;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 0.6rem;
    padding-bottom: 0.85rem;
    margin-bottom: 1.75rem;
    border-bottom: 1px solid var(--p-grey-4);
}

.guide-bar-label {
    font-size: 0.78rem;
    font-weight: 650;
    letter-spacing: 0.06em;
    text-transform: uppercase;
    color: var(--p-grey-1);
}

.guide-bar-link {
    display: inline-flex;
    align-items: center;
    gap: 0.3rem;
    font-size: 0.86rem;
    font-weight: 600;
    color: var(--p-blue-500);
    text-decoration: none;
    border-bottom: 1px solid transparent;
    transition: border-color 0.18s ease;
}

.guide-bar-link:hover {
    border-bottom-color: currentColor;
}

.guide-bar-link .pi {
    font-size: 0.72rem;
}

/* Layout */

.guide-layout {
    display: grid;
    grid-template-columns: 268px minmax(0, 1fr);
    gap: clamp(1.5rem, 3vw, 3rem);
    align-items: start;
}

/* TOC */

.guide-toc {
    position: sticky;
    top: 1.5rem;
    display: flex;
    flex-direction: column;
    gap: 1rem;
    padding: 1.35rem 1.1rem 1.15rem;
    border-radius: 20px;
    border: 1px solid var(--p-grey-4);
    background: var(--p-bg-color-1);
}

.guide-toc-intro {
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
}

.guide-kicker {
    font-size: 0.68rem;
    font-weight: 700;
    letter-spacing: 0.13em;
    text-transform: uppercase;
    color: var(--p-blue-500);
}

.guide-toc-intro h1 {
    margin: 0;
    font-size: 1.55rem;
    font-weight: 800;
    letter-spacing: -0.03em;
    line-height: 1.1;
    color: var(--p-text-color);
}

.guide-toc-intro p {
    margin: 0;
    font-size: 0.85rem;
    line-height: 1.55;
    color: var(--p-grey-1);
}

.guide-toc-cta {
    display: inline-flex;
    align-items: center;
    justify-content: space-between;
    gap: 0.5rem;
    padding: 0.62rem 0.85rem;
    border-radius: 11px;
    background: var(--p-primary-color);
    color: var(--p-primary-contrast-color);
    font-size: 0.86rem;
    font-weight: 650;
    text-decoration: none;
    transition: filter 0.18s ease, transform 0.18s ease;
}

.guide-toc-cta:hover {
    filter: brightness(1.07);
}

.guide-toc-cta:active {
    transform: translateY(1px);
}

.guide-toc-cta .pi {
    font-size: 0.72rem;
}

.guide-toc-cta--compact {
    display: none !important;
}

.guide-toc-list {
    display: flex;
    flex-direction: column;
    gap: 0.3rem;
}

.guide-toc-link {
    display: grid;
    grid-template-columns: 1fr auto;
    gap: 0.15rem 0.5rem;
    padding: 0.6rem 0.7rem;
    border-radius: 10px;
    color: var(--p-text-color);
    text-decoration: none;
    transition: background 0.18s ease;
}

.guide-toc-link:hover {
    background: var(--p-bg-color-2);
}

.guide-toc-range {
    grid-column: 1;
    font-size: 0.7rem;
    font-weight: 700;
    letter-spacing: 0.08em;
    text-transform: uppercase;
    color: var(--p-blue-500);
}

.guide-toc-label {
    grid-column: 1;
    font-size: 0.92rem;
    font-weight: 600;
    line-height: 1.3;
}

.guide-toc-count {
    grid-column: 2;
    grid-row: 1 / span 2;
    align-self: center;
    display: grid;
    place-items: center;
    width: 1.65rem;
    height: 1.65rem;
    border-radius: 50%;
    background: var(--p-bg-color-2);
    font-size: 0.75rem;
    font-weight: 700;
    color: var(--p-grey-1);
}

.guide-toc-hint {
    padding-top: 0.85rem;
    border-top: 1px solid var(--p-grey-4);
    font-size: 0.8rem;
    line-height: 1.55;
    color: var(--p-grey-1);
}

.guide-toc-hint a {
    color: var(--p-blue-500);
    font-weight: 600;
    text-decoration: none;
}

/* Reveal */

.guide-reveal {
    opacity: 0;
    transform: translateY(18px);
    transition:
        opacity 0.55s cubic-bezier(0.22, 1, 0.36, 1),
        transform 0.55s cubic-bezier(0.22, 1, 0.36, 1);
}

.guide-reveal.is-visible {
    opacity: 1;
    transform: none;
}

/* Chapter */

.guide-chapter + .guide-chapter {
    margin-top: 2.75rem;
}

.guide-chapter-head {
    display: flex;
    align-items: baseline;
    gap: 0.75rem;
    margin-bottom: 1.35rem;
    padding-bottom: 0.75rem;
    border-bottom: 1px solid var(--p-grey-4);
}

.guide-chapter-range {
    font-size: 0.74rem;
    font-weight: 700;
    letter-spacing: 0.1em;
    text-transform: uppercase;
    color: var(--p-grey-1);
}

.guide-chapter-head h2 {
    margin: 0;
    font-size: 1.3rem;
    font-weight: 750;
    letter-spacing: -0.01em;
    color: var(--p-text-color);
}

/* Steps */

.guide-steps {
    list-style: none;
    margin: 0;
    padding: 0;
}

.guide-step {
    display: grid;
    grid-template-columns: 2.5rem minmax(0, 1fr);
    gap: 1.1rem;
    scroll-margin-top: 1.5rem;
}

.guide-step-rail {
    display: flex;
    flex-direction: column;
    align-items: center;
    padding-top: 0.15rem;
}

.guide-step-dot {
    display: grid;
    place-items: center;
    width: 2.5rem;
    height: 2.5rem;
    flex: none;
    border-radius: 50%;
    background: var(--p-bg-color-1);
    border: 1px solid color-mix(in srgb, var(--p-blue-500) 34%, transparent);
    color: var(--p-blue-500);
    font-size: 0.9rem;
    font-weight: 700;
    font-variant-numeric: tabular-nums;
    box-shadow: 0 0 0 4px color-mix(in srgb, var(--p-blue-500) 8%, transparent);
}

.guide-step-line {
    flex: 1;
    width: 1px;
    min-height: 1.5rem;
    margin: 0.45rem 0;
    background: linear-gradient(var(--p-grey-4), transparent);
}

.guide-step:last-child .guide-step-line {
    display: none;
}

.guide-step-card {
    min-width: 0;
    padding-bottom: 2.25rem;
}

.guide-step-title {
    margin: 0 0 0.4rem;
    font-size: 1.1rem;
    font-weight: 700;
    letter-spacing: -0.01em;
    line-height: 1.4;
    color: var(--p-text-color);
}

.guide-step-text {
    margin: 0;
    max-width: 62ch;
    font-size: 0.97rem;
    line-height: 1.7;
    color: var(--p-grey-1);
}

.guide-anchor-link,
.guide-step-text a {
    color: var(--p-blue-500);
    font-weight: 600;
    text-decoration: none;
    border-bottom: 1px dashed var(--p-blue-500);
    border-bottom-color: var(--p-blue-200);
}

.guide-url {
    padding: 0.1rem 0.45rem;
    border-radius: 6px;
    background: var(--p-bg-color-2);
    border: 1px solid var(--p-grey-4);
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    font-size: 0.88em;
    color: var(--p-text-color);
    word-break: break-all;
}

/* Figures */

.guide-figure {
    margin: 1rem 0 0;
}

.guide-figure-frame {
    padding: clamp(0.5rem, 1.4vw, 0.9rem);
    border-radius: 16px;
    border: 1px solid var(--p-grey-4);
    background:
        linear-gradient(180deg, var(--p-bg-color-2), color-mix(in srgb, var(--p-bg-color-2) 55%, var(--p-bg-color-1)));
}

.guide-figure img {
    display: block;
    width: 100%;
    max-height: 620px;
    object-fit: contain;
    border-radius: 10px;
    box-shadow: 0 8px 26px rgba(15, 23, 42, 0.1);
    background: #fff;
}

.guide-figure--wide img {
    max-height: 440px;
}

.guide-figure figcaption {
    margin-top: 0.55rem;
    padding-left: 0.15rem;
    font-size: 0.82rem;
    color: var(--p-grey-1);
}

.guide-figure--note {
    margin-top: 0.85rem;
}

.guide-figure--note img {
    max-height: 340px;
}

/* Note */

.guide-note {
    margin-top: 1rem;
    padding: 0.95rem 1.05rem;
    border-radius: 14px;
    border: 1px solid color-mix(in srgb, var(--p-blue-500) 22%, var(--p-grey-4));
    background: color-mix(in srgb, var(--p-blue-500) 5%, var(--p-bg-color-1));
}

.guide-note-title {
    display: inline-flex;
    align-items: center;
    gap: 0.4rem;
    margin-bottom: 0.35rem;
    font-size: 0.74rem;
    font-weight: 700;
    letter-spacing: 0.09em;
    text-transform: uppercase;
    color: var(--p-blue-500);
}

.guide-note p {
    margin: 0.3rem 0 0;
    font-size: 0.93rem;
    line-height: 1.65;
    color: var(--p-text-color);
}

/* Footer */

.guide-footer {
    display: flex;
    gap: 0.95rem;
    margin-top: 1rem;
    padding: 1.4rem 1.5rem;
    border-radius: 18px;
    border: 1px solid var(--p-grey-4);
    background: var(--p-bg-color-1);
}

.guide-footer-icon {
    display: grid;
    place-items: center;
    width: 2.5rem;
    height: 2.5rem;
    flex: none;
    border-radius: 50%;
    background: color-mix(in srgb, #1a9e55 14%, transparent);
    color: #1a9e55;
}

.guide-footer-title {
    display: block;
    margin-bottom: 0.3rem;
    font-size: 1.05rem;
    font-weight: 700;
    color: var(--p-text-color);
}

.guide-footer p {
    margin: 0;
    font-size: 0.93rem;
    line-height: 1.65;
    color: var(--p-grey-1);
}

/* Responsive */

@media (max-width: 960px) {
    .guide-layout {
        grid-template-columns: minmax(0, 1fr);
    }

    .guide-toc {
        position: static;
    }

    .guide-toc-list {
        flex-direction: row;
        flex-wrap: wrap;
    }

    .guide-toc-link {
        flex: 1 1 12rem;
    }

    .guide-toc-hint {
        display: none;
    }

    .guide-toc-cta {
        display: none;
    }

    .guide-toc-cta--compact {
        display: inline-flex !important;
        margin-top: 0.25rem;
    }

    .guide-content-bar {
        display: none;
    }
}

@media (max-width: 640px) {
    .guide-step {
        grid-template-columns: 2rem minmax(0, 1fr);
        gap: 0.8rem;
    }

    .guide-step-dot {
        width: 2rem;
        height: 2rem;
        font-size: 0.8rem;
        box-shadow: none;
    }

    .guide-chapter-head {
        flex-direction: column;
        align-items: flex-start;
        gap: 0.2rem;
    }

    .guide-figure img {
        max-height: 420px;
    }

    .guide-toc-intro h1 {
        font-size: 1.35rem;
    }
}

@media (prefers-reduced-motion: reduce) {
    .guide-reveal {
        opacity: 1;
        transform: none;
        transition: none;
    }
}
</style>

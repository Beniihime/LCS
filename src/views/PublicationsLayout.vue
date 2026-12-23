<template>
    <main class="pub-page">
        <div class="pub-shell">
            <header class="pub-header">
                <div class="pub-copy">
                    <span class="pub-eyebrow"><i class="pi" :class="header.icon"></i> Издания</span>
                    <h1>{{ header.title }}</h1>
                    <p>{{ header.description }}</p>
                </div>

                <div id="pub-header-actions" class="pub-actions"></div>
            </header>

            <nav class="pub-nav" aria-label="Разделы изданий">
                <RouterLink
                    to="/publications"
                    class="pub-nav-link"
                    :class="{ 'pub-nav-link--active': route.name === 'Publications' }"
                >
                    <i class="pi pi-list"></i> Публикации
                </RouterLink>
                <RouterLink
                    to="/publications/packages"
                    class="pub-nav-link"
                    :class="{ 'pub-nav-link--active': route.name === 'PublicationsPackages' }"
                >
                    <i class="pi pi-box"></i> Пакеты
                </RouterLink>
                <RouterLink
                    v-if="canReadInstitutes"
                    to="/publications/institutes"
                    class="pub-nav-link"
                    :class="{ 'pub-nav-link--active': route.name === 'PublicationsInstitutes' }"
                >
                    <i class="pi pi-building"></i> Институты
                </RouterLink>
                <RouterLink
                    v-if="canReadDepartments"
                    to="/publications/academic-departments"
                    class="pub-nav-link"
                    :class="{ 'pub-nav-link--active': route.name === 'PublicationsAcademicDepartments' }"
                >
                    <i class="pi pi-sitemap"></i> Кафедры
                </RouterLink>
                <RouterLink
                    v-if="canReadReview"
                    to="/publications/review-departments"
                    class="pub-nav-link"
                    :class="{ 'pub-nav-link--active': route.name === 'PublicationsReviewDepartments' }"
                >
                    <i class="pi pi-check-square"></i> Проверяющие кафедры
                </RouterLink>
            </nav>

            <section class="pub-panel">
                <RouterView />
            </section>
        </div>
    </main>
</template>

<script setup>
import { computed } from 'vue';
import { RouterLink, RouterView, useRoute } from 'vue-router';
import { usePermissionStore } from '@/stores/permissions.js';
import {
    canReadAcademicDepartments,
    canReadInstitutes as canReadInstitutesPermission,
    canReadReviewDepartments,
} from '@/utils/publicationsPermissions.js';
import '@/components/Publications/publications.css';

const HEADERS = {
    Publications: {
        icon: 'pi-book',
        title: 'Публикации',
        description: 'Научные и учебные издания университета, их статусы и пакеты.',
    },
    PublicationsPackages: {
        icon: 'pi-box',
        title: 'Пакеты изданий',
        description: 'Пакеты институтов, проверки и итоговые статусы подписания.',
    },
    PublicationsInstitutes: {
        icon: 'pi-building',
        title: 'Институты',
        description: 'Структура институтов: кафедры, пакеты, проверяющие подразделения и сотрудники.',
    },
    PublicationsAcademicDepartments: {
        icon: 'pi-sitemap',
        title: 'Кафедры',
        description: 'Кафедры, их пакеты публикаций и прикреплённые файлы.',
    },
    PublicationsReviewDepartments: {
        icon: 'pi-check-square',
        title: 'Проверяющие кафедры',
        description: 'Подразделения, которые проверяют пакеты публикаций, и их сотрудники.',
    },
};

const route = useRoute();
const permissionStore = usePermissionStore();

const header = computed(() => HEADERS[route.name] || HEADERS.Publications);
const canReadInstitutes = computed(() => canReadInstitutesPermission(permissionStore));
const canReadDepartments = computed(() => canReadAcademicDepartments(permissionStore));
const canReadReview = computed(() => canReadReviewDepartments(permissionStore));
</script>

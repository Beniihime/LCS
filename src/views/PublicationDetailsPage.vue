<template>
    <main class="pub-page">
        <div class="pub-shell">
            <div class="pub-row">
                <RouterLink to="/publications" class="pub-nav-link">
                    <i class="pi pi-arrow-left"></i> Все публикации
                </RouterLink>
            </div>

            <PublicationDetailsPanel :publication-id="route.params.id" />
        </div>
    </main>
</template>

<script setup>
import { useRoute } from 'vue-router';
import PublicationDetailsPanel from '@/components/Publications/PublicationDetailsPanel.vue';
import '@/components/Publications/publications.css';

const route = useRoute();
</script>

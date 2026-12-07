<template>
    <main class="pf-page">
        <section class="pf-shell">
            <header class="pf-header">
                <div class="pf-copy">
                    <Tag rounded severity="info">Портфолио</Tag>
                    <h2>Статистика</h2>
                    <p>Счета и баланс баллов по направлениям. Отображаются только ваши счета и операции.</p>
                </div>
            </header>

            <PortfolioAccountsSection />
        </section>
    </main>
</template>

<script setup>
import Tag from 'primevue/tag';
import PortfolioAccountsSection from '@/components/Portfolio/PortfolioAccountsSection.vue';
</script>

<style scoped src="./portfolioPage.css"></style>

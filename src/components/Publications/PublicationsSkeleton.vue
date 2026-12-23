<template>
    <div
        v-if="variant === 'rows'"
        class="pub-row-list pub-skeleton-list"
        aria-busy="true"
        aria-label="Загрузка публикаций"
    >
        <article
            v-for="item in 5"
            :key="`pub-row-skeleton-${item}`"
            class="pub-row-card pub-row-card--skeleton"
        >
            <div class="pub-row-main">
                <div class="pub-row-top">
                    <Skeleton width="4.2rem" height="0.78rem" borderRadius="6px" />
                    <Skeleton width="5.6rem" height="0.78rem" borderRadius="6px" />
                </div>
                <Skeleton :width="item % 2 ? '76%' : '62%'" height="1.05rem" borderRadius="7px" />
                <div class="pub-row-meta">
                    <Skeleton width="10.5rem" height="0.78rem" borderRadius="6px" />
                    <Skeleton width="4.4rem" height="0.78rem" borderRadius="6px" />
                    <Skeleton width="4.2rem" height="0.78rem" borderRadius="6px" />
                </div>
                <div class="pub-chip-list">
                    <Skeleton width="5.2rem" height="1.45rem" borderRadius="7px" />
                    <Skeleton width="6rem" height="1.45rem" borderRadius="7px" />
                </div>
            </div>

            <div class="pub-row-status">
                <Skeleton width="7.4rem" height="1.6rem" borderRadius="999px" />
            </div>

            <Skeleton width="0.75rem" height="0.75rem" borderRadius="4px" />
        </article>

        <div class="pub-pagination pub-pagination--skeleton">
            <Skeleton width="14rem" height="0.8rem" borderRadius="6px" />
            <div class="pub-pagination-actions">
                <Skeleton width="2rem" height="2rem" borderRadius="8px" />
                <Skeleton width="2rem" height="2rem" borderRadius="8px" />
            </div>
        </div>
    </div>

    <div
        v-else-if="variant === 'packages'"
        class="pub-card-list pub-skeleton-list"
        aria-busy="true"
        aria-label="Загрузка пакетов"
    >
        <article
            v-for="item in 4"
            :key="`pub-package-skeleton-${item}`"
            class="pub-card pub-card--clickable pub-entity-card pub-card--skeleton"
        >
            <span class="pub-entity-icon" aria-hidden="true">
                <Skeleton shape="circle" size="1.15rem" />
            </span>

            <div class="pub-entity-body">
                <div class="pub-card-head">
                    <Skeleton :width="item % 2 ? '42%' : '34%'" height="1.05rem" borderRadius="7px" />
                    <Skeleton width="8.2rem" height="1.6rem" borderRadius="999px" />
                </div>

                <div class="pub-meta">
                    <Skeleton width="5.2rem" height="0.78rem" borderRadius="6px" />
                    <Skeleton width="7.4rem" height="0.78rem" borderRadius="6px" />
                    <Skeleton width="7.8rem" height="0.78rem" borderRadius="6px" />
                    <Skeleton width="7rem" height="0.78rem" borderRadius="6px" />
                </div>

                <div class="pub-chip-list">
                    <Skeleton width="10.5rem" height="1.45rem" borderRadius="7px" />
                    <Skeleton width="6.4rem" height="1.45rem" borderRadius="7px" />
                </div>
            </div>

            <Skeleton width="0.75rem" height="0.75rem" borderRadius="4px" />
        </article>

        <div class="pub-pagination pub-pagination--skeleton">
            <Skeleton width="14rem" height="0.8rem" borderRadius="6px" />
            <div class="pub-pagination-actions">
                <Skeleton width="2rem" height="2rem" borderRadius="8px" />
                <Skeleton width="2rem" height="2rem" borderRadius="8px" />
            </div>
        </div>
    </div>

    <div
        v-else
        class="pub-card-list pub-skeleton-list"
        aria-busy="true"
        aria-label="Загрузка подразделений"
    >
        <article
            v-for="item in 4"
            :key="`pub-entity-skeleton-${item}`"
            class="pub-card pub-card--clickable pub-entity-card pub-card--skeleton"
        >
            <span class="pub-entity-icon" aria-hidden="true">
                <Skeleton shape="circle" size="1.15rem" />
            </span>

            <div class="pub-entity-body">
                <div class="pub-card-head">
                    <Skeleton :width="item % 2 ? '38%' : '30%'" height="1.05rem" borderRadius="7px" />
                    <div class="pub-chip-list">
                        <Skeleton width="5.4rem" height="1.45rem" borderRadius="7px" />
                        <Skeleton width="5.8rem" height="1.45rem" borderRadius="7px" />
                        <Skeleton width="7.2rem" height="1.45rem" borderRadius="7px" />
                    </div>
                </div>

                <div class="pub-meta">
                    <Skeleton width="8.4rem" height="0.78rem" borderRadius="6px" />
                </div>

                <Skeleton width="15rem" height="0.78rem" borderRadius="6px" />
            </div>

            <Skeleton width="0.75rem" height="0.75rem" borderRadius="4px" />
        </article>

        <div class="pub-pagination pub-pagination--skeleton">
            <Skeleton width="14rem" height="0.8rem" borderRadius="6px" />
            <div class="pub-pagination-actions">
                <Skeleton width="2rem" height="2rem" borderRadius="8px" />
                <Skeleton width="2rem" height="2rem" borderRadius="8px" />
            </div>
        </div>
    </div>
</template>

<script setup>
defineProps({
    variant: {
        type: String,
        default: 'entities',
    },
});
</script>

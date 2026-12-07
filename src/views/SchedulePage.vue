<template>
    <div class="schedule-container">
        <header class="schedule-hero">
            <div class="schedule-hero-copy">
                <h2 class="title">Расписание занятий</h2>
                <p>Выберите, чьё расписание хотите посмотреть, и найдите нужную запись.</p>
            </div>
            <div class="schedule-hero-art" aria-hidden="true">
                <span class="schedule-hero-art-glow"></span>
                <i class="pi pi-calendar"></i>
            </div>
        </header>

        <section class="schedule-picker">
            <section v-if="years.length" class="year-selection">
                <div class="schedule-section-heading">
                    <span>Учебный год</span>
                    <small>Выберите период</small>
                </div>
                <div class="year-options" ref="yearOptionsRef">
                    <button
                        v-for="year in years"
                        :key="year"
                        type="button"
                        @click="selectYear(year)"
                        :class="{'active': selectedYear === year}"
                    >
                        {{ year }}
                    </button>
                </div>
            </section>

            <section class="category-selection">
                <div class="schedule-section-heading">
                    <span>Что ищем?</span>
                    <small>Выберите раздел</small>
                </div>
                <div class="category-options">
                    <button
                        v-for="category in categories"
                        :key="category.id"
                        type="button"
                        @click="selectCategory(category)"
                        :class="{'active': selectedCategory === category.id}"
                    >
                        <span class="category-option-icon"><i :class="category.icon"></i></span>
                        <span class="category-option-copy">
                            <span>{{ category.name }}</span>
                            <small>{{ category.description }}</small>
                        </span>
                        <span class="category-option-check"><i class="pi pi-check"></i></span>
                    </button>
                </div>
            </section>

            <div class="schedule-search-section">
                <label for="search">Поиск в разделе «{{ selectedCategoryMeta.name }}»</label>
                <div class="schedule-search-row">
                    <IconField class="searchBar">
                        <InputIcon class="pi pi-search" />
                        <InputText id="search" name="search" placeholder="Начните вводить название" class="search" v-model="searchQuery" />
                    </IconField>
                    <div v-if="selectedCategory === 1 || hasActiveFilters" class="schedule-filters">
                        <template v-if="selectedCategory === 1">
                            <Select
                                v-model="selectedFaculty"
                                :options="facultyOptions"
                                placeholder="Все факультеты"
                                aria-label="Фильтр по факультету"
                                showClear
                            />
                            <Select
                                v-model="selectedCourse"
                                :options="courseOptions"
                                placeholder="Все курсы"
                                aria-label="Фильтр по курсу"
                                showClear
                            />
                        </template>
                        <Button
                            v-if="hasActiveFilters"
                            label="Сбросить"
                            icon="pi pi-filter-slash"
                            text
                            size="small"
                            @click="resetFilters"
                        />
                    </div>
                </div>
            </div>
        </section>

        <div class="schedule position-relative">
            <Transition name="content-fade" mode="out-in">
                <div key="schedule-content" class="schedule-visible" v-if="loading === false">
                    <div v-if="computedFilteredSchedule.length" class="schedule-results-heading">
                        <span>{{ selectedCategoryMeta.name }}</span>
                        <small>{{ computedFilteredSchedule.length }} {{ scheduleItemsLabel }}</small>
                    </div>
                    <div class="schedule-grid">
                        <div
                            v-for="item in paginatedSchedule"
                            :key="item.id"
                            class="schedule-card"
                            role="button"
                            tabindex="0"
                            @click="goToSchedule(item)"
                            @keydown.enter="goToSchedule(item)"
                            @keydown.space.prevent="goToSchedule(item)"
                        >
                            <span class="schedule-card-icon">
                                <span v-if="selectedCategory === 3">{{ teacherInitials(item.name) }}</span>
                                <i v-else :class="selectedCategory === 2 ? 'pi pi-building' : 'pi pi-users'"></i>
                            </span>
                            <div class="card-content">
                                <h4 class="card-title">{{ item.name }}</h4>
                                <div class="schedule-card-meta">
                                    <template v-if="selectedCategory === 1">
                                        <Tag class="card-subtitle" :severity="severityFacul(item.facul)">{{ item.facul }}</Tag>
                                        <span class="schedule-card-detail"><i class="pi pi-book"></i>{{ item.kurs }} курс</span>
                                    </template>
                                    <template v-else-if="selectedCategory === 2">
                                        <span class="schedule-card-detail"><i class="pi pi-map-marker"></i>Аудитория</span>
                                    </template>
                                    <template v-else>
                                        <span class="schedule-card-detail"><i class="pi pi-briefcase"></i>{{ item.kaf || 'Преподаватель' }}</span>
                                    </template>
                                </div>
                            </div>
                            <span class="schedule-card-open"><i class="pi pi-arrow-right"></i></span>
                        </div>
                    </div>

                    <div v-if="!paginatedSchedule.length" class="schedule-empty-state">
                        <i class="pi pi-calendar-times"></i>
                        <strong>Расписание пока не найдено</strong>
                        <span>Попробуйте выбрать другой учебный год или раздел.</span>
                    </div>

                    <Paginator
                        v-if="computedFilteredSchedule.length > rowsPerPage"
                        :rows="rowsPerPage" 
                        :totalRecords="computedFilteredSchedule.length"
                        :rowsPerPageOptions="[5, 10, 15]"
                        @page="onPageChange"
                        @update:rows="onRowsPerPageOptions"
                        class="paginatorSchedule"
                    />
                </div>

                <Skeleton key="schedule-skeleton" v-else class="position-absolute" style="top: 20px;" width="100%" height="40vh" borderRadius="12px"></Skeleton>
            </Transition>
        </div>

    </div>
</template>

<script setup>
import { ref, onMounted, watch, computed, nextTick } from "vue";
import axios from "axios";
import { useRouter } from 'vue-router';
import { useGroupsStore } from '@/stores/groups';
import {
    buildSchedulePath,
    categoryToScheduleType,
    getLastScheduleSelection,
    getSavedScheduleCategory,
    saveScheduleSelection,
    saveSelectedScheduleCategory,
    scheduleTypeToCategory
} from '@/utils/scheduleStorage.js';


const filteredSchedule = ref([]);
const years = ref([]);
const selectedYear = ref("");
const selectedCategory = ref(1);
const searchQuery = ref("");
const selectedFaculty = ref("");
const selectedCourse = ref("");
const lastSelection = ref(getLastScheduleSelection());

const loading = ref(false);
const router = useRouter();

const currentPage = ref(0);
const rowsPerPage = ref(10); // Количество карточек на странице (по умолчанию)
const yearOptionsRef = ref(null);

// Прокрутка ленты учебных годов к выбранному году (акцент на текущем)
const scrollSelectedYearIntoView = () => {
    nextTick(() => {
        const container = yearOptionsRef.value;
        if (!container) return;
        const active = container.querySelector('button.active');
        if (active) active.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' });
    });
};

const groupsStore = useGroupsStore();

const paginatedSchedule = computed(() => {
    const start = currentPage.value * rowsPerPage.value;
    const end = start + rowsPerPage.value;
    return computedFilteredSchedule.value.slice(start, end);
});

// Функция для получения ключа хранилища по категории
const getSearchKey = (categoryId) => `searchQuery_category_${categoryId}`;

// Обновление значения `searchQuery` в `localStorage`
watch(searchQuery, (newQuery) => {
    localStorage.setItem(getSearchKey(selectedCategory.value), newQuery);
    currentPage.value = 0;
});

watch([selectedFaculty, selectedCourse], () => {
    currentPage.value = 0;
});

const uniqueSorted = (values) => [...new Set(values.filter(Boolean))].sort((a, b) => (
    typeof a === 'number' && typeof b === 'number'
        ? a - b
        : String(a).localeCompare(String(b), 'ru')
));

const facultyOptions = computed(() => uniqueSorted(filteredSchedule.value.map((item) => item.facul)));
const courseOptions = computed(() => uniqueSorted(filteredSchedule.value.map((item) => item.kurs)));

const hasActiveFilters = computed(() => Boolean(
    searchQuery.value.trim()
    || selectedFaculty.value
    || selectedCourse.value
));

// Фильтрация списка по введенному запросу и выбранным фильтрам
const computedFilteredSchedule = computed(() => {
    let items = filteredSchedule.value;

    if (selectedCategory.value === 1) {
        if (selectedFaculty.value) {
            items = items.filter((item) => item.facul === selectedFaculty.value);
        }
        if (selectedCourse.value) {
            items = items.filter((item) => Number(item.kurs) === Number(selectedCourse.value));
        }
    }

    if (!searchQuery.value.trim()) {
        return items;
    }

    const query = searchQuery.value.toLowerCase();
    return items.filter(item =>
        item.name.toLowerCase().includes(query)
        || (item.facul && item.facul.toLowerCase().includes(query))
        || (item.kaf && item.kaf.toLowerCase().includes(query))
    );
});

const resetFilters = () => {
    searchQuery.value = '';
    selectedFaculty.value = '';
    selectedCourse.value = '';
    currentPage.value = 0;
};

const lastSelectionPath = computed(() => (
    lastSelection.value?.id && !String(lastSelection.value.id).startsWith('mock-')
        ? buildSchedulePath(lastSelection.value.type, lastSelection.value.id)
        : ''
));

// Обработчик paginator
const onRowsPerPageOptions = (newRows) => {
    rowsPerPage.value = newRows;
    currentPage.value = 0;
}

const onPageChange = (event) => {
    currentPage.value = event.page;
};

const goToSchedule = (item) => {
    const type = categoryToScheduleType(selectedCategory.value);
    saveScheduleSelection({ type, id: item.id, name: item.name, setAsLast: true });
    lastSelection.value = { type, id: item.id, name: item.name };

    if (selectedCategory.value === 1) router.push({ path: `/schedule/group/${item.id}` });
    else if (selectedCategory.value === 2) router.push({ path: `/schedule/room/${item.id}` });
    else if (selectedCategory.value === 3) router.push({ path: `/schedule/teacher/${item.id}` });
}

const fetchYears = async () => {
    try {
        const response = await axios.get('https://umu.sibadi.org/api/Rasp/ListYears');
        years.value = response.data.data.years;
        
        if (years.value.length > 0) {
            selectedYear.value = years.value[years.value.length - 1];
        }
    } catch (error) {
        console.debug('Ошибка при получении годов: ', error);
    }
};

// Универсальная функция для загрузки данных
const fetchSchedule = async (url) => {
    if (!selectedYear.value) return; // Проверяем, установлен ли год

    try {
        loading.value = true;
        const response = await axios.get(url, {
            params: { year: selectedYear.value }
        });
        filteredSchedule.value = response.data.data;
        if(url.match("raspGrouplist").length > 0) {
            groupsStore.setGroups(response.data.data);
        }
    } catch (error) {
        console.error('Ошибка при загрузке расписания: ', error);
    } finally {
        loading.value = false;
    }
};

// Функции для разных категорий
const fetchScheduleGroup = () => fetchSchedule('https://umu.sibadi.org/api/raspGrouplist');
const fetchScheduleAudit = () => fetchSchedule('https://umu.sibadi.org/api/raspAudlist');
const fetchScheduleTeacher = () => fetchSchedule('https://umu.sibadi.org/api/raspTeacherlist');

const categories = [
    {
        "id": 1,
        "icon": "pi pi-users",
        "name": "По группам",
        "description": "Группа",
        "command": fetchScheduleGroup,
    },
    {
        "id": 2,
        "icon": "pi pi-building",
        "name": "По аудиториям",
        "description": "Аудитория",
        "command": fetchScheduleAudit,
    },
    {
        "id": 3,
        "icon": "pi pi-user",
        "name": "По преподавателям" ,
        "description": "Преподаватель",
        "command": fetchScheduleTeacher,
    },
];

const selectedCategoryMeta = computed(() => (
    categories.find((category) => category.id === selectedCategory.value) || categories[0]
));
const teacherInitials = (name = '') => name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase();
const scheduleItemsLabel = computed(() => {
    const count = computedFilteredSchedule.value.length;
    if (count % 10 === 1 && count % 100 !== 11) return 'запись';
    if ([2, 3, 4].includes(count % 10) && ![12, 13, 14].includes(count % 100)) return 'записи';
    return 'записей';
});

const severityFacul = computed(() => (facul) => {
    const map = {
        "АДПГС": "danger",
        "ИСЭиУ": "warn",
        "ИСУ": "warn",
        "АТНиСТ": "info",
        "ЗФ": "success",
        "ИМА": "primary"
    };
    return map[facul] || "secondary";
});

const selectCategory = (category) => {
    selectedCategory.value = category.id;
    searchQuery.value = localStorage.getItem(getSearchKey(selectedCategory.value)) || "";
    selectedFaculty.value = '';
    selectedCourse.value = '';
    currentPage.value = 0;
    category.command();
};

const selectYear = (year) => {
    selectedYear.value = year;
    selectedFaculty.value = '';
    selectedCourse.value = '';
    currentPage.value = 0;
    scrollSelectedYearIntoView();
};

// Следим за изменением года и загружаем данные
watch(selectedYear, () => {
    if (loading.value) return; // Не перезапускаем загрузку, если она уже идет
    const currentCategory = categories.find(cat => cat.id === selectedCategory.value);
    if (currentCategory && currentCategory.command) {
        currentCategory.command();
    }
});

watch(selectedCategory, (newCategory) => {
    saveSelectedScheduleCategory(newCategory);
})

// При появлении списка годов прокручиваем ленту к выбранному (текущему) году
watch(years, () => {
    if (years.value.length) scrollSelectedYearIntoView();
});

onMounted(() => {
    const savedCategory = getSavedScheduleCategory();
    const lastSelection = getLastScheduleSelection();

    if (savedCategory) selectedCategory.value = savedCategory;
    else if (lastSelection?.id) selectedCategory.value = scheduleTypeToCategory(lastSelection.type);

    searchQuery.value = localStorage.getItem(getSearchKey(selectedCategory.value)) || "";
    
    fetchYears().then(() => {
        const currentCategory = categories.find(cat => cat.id === selectedCategory.value);
        if (currentCategory && currentCategory.command) {
            currentCategory.command();
        }
    });
});

</script>

<style scoped>
.schedule-container {
    min-height: 100%;
    color: var(--p-text-color);
    padding: 10px 2rem;
    border-radius: 10px;
    transition: all 0.5s;
}
.year-selection {
    padding: 20px;
    background: var(--p-grey-7);
    margin: 0;
    border-radius: 12px;
    transition: all 0.5s;
}
.category-selection {
    margin: 30px 0 0;
    background: var(--p-grey-7);
    padding: 20px;
    border-radius: 12px;
    transition: all 0.5s;
}
.year-selection button, .category-selection button {
    background: var(--p-grey-6);
    color: var(--p-text-color);
    width: 100%;
    padding: 10px 20px;
    border: none;
    cursor: pointer;
    border-radius: 12px;
    transition: all 0.5s;
}
.year-selection button:hover, .category-selection button:hover {
    background: var(--p-blue-500-low-op);
    color: rgb(var(--p-color-icon-menu));
}

.year-selection button.active, .category-selection button.active {
    background: var(--p-blue-500-low-op);
    color: rgb(var(--p-color-icon-menu));
    }

.searchBar {
    margin: 30px 0 0;
}
.search {
    border-radius: 12px;
    transition: all 0.5s;
    width: 100%; 
}

/* Сетка карточек */
.schedule-grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(clamp(240px, 45vw, 300px), 1fr));
    gap: 15px;
    margin-top: 30px;
}

.schedule-empty-state {
    display: flex;
    min-height: 12rem;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 0.65rem;
    margin-top: 1.5rem;
    padding: 1.5rem;
    border: 1px dashed rgba(var(--p-blue-500-rgb), 0.22);
    border-radius: 18px;
    color: var(--p-text-muted-color, var(--p-grey-2));
    text-align: center;
}

.schedule-empty-state i {
    color: var(--p-primary-color);
    font-size: 1.5rem;
}

.schedule-empty-state strong {
    color: var(--p-text-color);
}

.schedule-card {
    position: relative;
    background: var(--p-grey-7);
    border-radius: 12px;
    padding: 15px;
    transition: all 0.5s;
}

.schedule-card:hover {
    background: var(--p-blue-500-low-op);
    color: rgb(var(--p-color-icon-menu));
    cursor: pointer;
}
.teacher-icon {
    position: absolute;
    top: 15px;
    right: 15px;
    font-size: 2rem;
    color: var(--p-blue-500);
    margin-bottom: 10px;
}
.teacher-name {
    font-size: 1.2rem;
    font-weight: bold;
    width: 70%;
}
.room-icon {
    position: absolute;
    top: 15px;
    right: 15px;
    font-size: 2rem;
    color: var(--p-blue-500);
    margin-bottom: 10px;
}

.room-title {
    font-size: 1.2rem;
    font-weight: bold;
}
.room-info {
    font-size: 0.9rem;
    margin: 5px 0;
}

.card-title {
    font-size: 1.2rem;
    font-weight: bold;
    margin-bottom: 10px;
}

.card-subtitle {
    position: absolute;
    top: 15px;
    right: 15px;

    font-size: 0.9rem;
}

.card-info {
    font-size: 0.9rem;
    margin: 5px 0;
}

.category-selection  .pi {
    font-size: 1.5rem;
}

.category-selection .pi.pi-check {
    font-size: 1rem;
}

:deep(.p-paginator) {
    margin-top: 30px !important;
}

@media (max-width: 640px) {
    .schedule-container {
        padding: 0.75rem;
    }

    .header .title {
        margin: 0 0 1rem;
        font-size: 1.45rem;
    }

    .year-selection,
    .category-selection {
        padding: 0.75rem;
    }

    .category-selection {
        margin-top: 1rem;
    }

    .category-selection button {
        padding: 0.8rem 0.75rem;
    }

    .searchBar,
    .schedule-grid {
        margin-top: 1rem;
    }

    .schedule-grid {
        grid-template-columns: 1fr;
    }
}

/* Mobile-first schedule layout overrides */
.schedule-container {
    padding: 1.25rem clamp(1rem, 3vw, 2rem) calc(1.5rem + var(--app-mobile-bottom-offset));
}
.schedule-hero { padding: 0.35rem 0 1.2rem; }
.schedule-eyebrow {
    display: inline-flex;
    margin-bottom: 0.4rem;
    color: var(--p-primary-color);
    font-size: 0.72rem;
    font-weight: 800;
    letter-spacing: 0.08em;
    text-transform: uppercase;
}
.schedule-hero .title {
    margin: 0;
    font-size: clamp(1.55rem, 4vw, 2rem);
    font-weight: 800;
    letter-spacing: -0.04em;
}
.schedule-hero p {
    max-width: 42rem;
    margin: 0.4rem 0 0;
    color: var(--p-text-muted-color, var(--p-grey-2));
    line-height: 1.45;
}
.schedule-resume {
    display: inline-flex;
    align-items: center;
    gap: 0.7rem;
    max-width: 100%;
    margin-bottom: 0.85rem;
    padding: 0.55rem 0.8rem 0.55rem 0.6rem;
    border: 1px solid color-mix(in srgb, var(--p-primary-color) 24%, var(--p-grey-4));
    border-radius: 0.9rem;
    background: color-mix(in srgb, var(--p-primary-color) 7%, var(--p-bg-color-1));
    color: var(--p-text-color);
    text-decoration: none;
    transition: border-color 0.2s ease, background 0.2s ease, transform 0.2s ease;
}
.schedule-resume:hover {
    border-color: color-mix(in srgb, var(--p-primary-color) 55%, transparent);
    background: color-mix(in srgb, var(--p-primary-color) 12%, var(--p-bg-color-1));
    transform: translateY(-1px);
}
.schedule-resume-icon {
    display: grid;
    width: 2rem;
    height: 2rem;
    flex: 0 0 auto;
    place-items: center;
    border-radius: 0.65rem;
    color: var(--p-primary-color);
    background: color-mix(in srgb, var(--p-primary-color) 13%, transparent);
}
.schedule-resume-copy {
    display: flex;
    min-width: 0;
    flex-direction: column;
    gap: 0.05rem;
}
.schedule-resume-copy small {
    color: var(--p-text-muted-color, var(--p-grey-2));
    font-size: 0.68rem;
    font-weight: 700;
    letter-spacing: 0.05em;
    text-transform: uppercase;
}
.schedule-resume-copy strong {
    overflow: hidden;
    font-size: 0.9rem;
    text-overflow: ellipsis;
    white-space: nowrap;
}
.schedule-resume-arrow {
    margin-left: 0.25rem;
    color: var(--p-primary-color);
    font-size: 0.8rem;
}
.schedule-filters {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 0.55rem;
    margin-top: 0.7rem;
}
.schedule-filters :deep(.p-select) {
    min-width: 12rem;
}
.schedule-filters :deep(.p-select-label) {
    padding-block: 0.55rem;
}
.year-selection,
.category-selection {
    padding: 1rem;
    border: 1px solid color-mix(in srgb, var(--p-primary-color) 13%, var(--p-grey-4));
    border-radius: 1rem;
}
.year-selection {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 1rem;
    background: color-mix(in srgb, var(--p-primary-color) 4%, var(--p-bg-color-1));
}
.category-selection { margin-top: 1rem; background: var(--p-bg-color-1); }
.schedule-section-heading { display: flex; flex-direction: column; gap: 0.18rem; }
.schedule-section-heading span { font-size: 0.96rem; font-weight: 750; }
.schedule-section-heading small { color: var(--p-text-muted-color, var(--p-grey-2)); font-size: 0.76rem; }
.year-options { display: flex; gap: 0.5rem; overflow-x: auto; scrollbar-width: none; }
.year-options::-webkit-scrollbar { display: none; }
.year-options button {
    min-width: 6.8rem;
    padding: 0.62rem 0.78rem;
    border: 1px solid var(--p-grey-4);
    border-radius: 0.75rem;
    color: var(--p-text-color);
    background: var(--p-bg-color-1);
    cursor: pointer;
    font-weight: 700;
    transition: border-color 0.2s ease, background 0.2s ease, color 0.2s ease;
}
.year-options button:hover,
.year-options button.active {
    border-color: color-mix(in srgb, var(--p-primary-color) 55%, transparent);
    color: var(--p-primary-color);
    background: color-mix(in srgb, var(--p-primary-color) 13%, transparent);
}
.category-options {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 0.75rem;
    margin-top: 0.85rem;
}
.category-options button {
    display: grid;
    grid-template-columns: auto minmax(0, 1fr);
    align-items: center;
    gap: 0.45rem 0.65rem;
    min-height: 5.1rem;
    padding: 0.85rem;
    border: 1px solid var(--p-grey-4);
    border-radius: 0.9rem;
    color: var(--p-text-color);
    background: color-mix(in srgb, var(--p-primary-color) 3%, var(--p-bg-color-1));
    cursor: pointer;
    text-align: left;
    transition: border-color 0.2s ease, background 0.2s ease, transform 0.2s ease;
}
.category-options button > i {
    display: grid;
    width: 2rem;
    height: 2rem;
    grid-row: span 2;
    place-items: center;
    border-radius: 0.65rem;
    color: var(--p-primary-color);
    background: color-mix(in srgb, var(--p-primary-color) 12%, transparent);
    font-size: 1rem;
}
.category-options button > span { min-width: 0; font-weight: 750; }
.category-options button > small { color: var(--p-text-muted-color, var(--p-grey-2)); font-size: 0.72rem; }
.category-options button:hover,
.category-options button.active {
    border-color: color-mix(in srgb, var(--p-primary-color) 52%, transparent);
    background: color-mix(in srgb, var(--p-primary-color) 12%, var(--p-bg-color-1));
}
.category-options button:hover { transform: translateY(-1px); }
.schedule-search-section { margin-top: 1rem; }
.schedule-search-section > label { display: block; margin-bottom: 0.45rem; font-size: 0.84rem; font-weight: 700; }
.searchBar { width: 100%; margin-top: 0; }
.search { width: 100%; border-radius: 0.85rem; }
.schedule-results-heading {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 1rem;
    margin-top: 1.2rem;
}
.schedule-results-heading > span { font-size: 1rem; font-weight: 800; }
.schedule-results-heading > small {
    padding: 0.32rem 0.55rem;
    border-radius: 999px;
    color: var(--p-primary-color);
    background: color-mix(in srgb, var(--p-primary-color) 10%, transparent);
    font-size: 0.72rem;
    font-weight: 700;
}
.schedule-grid { gap: 0.75rem; margin-top: 0.75rem; }
.schedule-card {
    min-height: 6.75rem;
    padding: 1rem 2.9rem 1rem 1rem;
    border: 1px solid var(--p-grey-4);
    border-radius: 1rem;
    background: var(--p-bg-color-1);
    box-shadow: 0 8px 18px rgba(15, 23, 42, 0.04);
    cursor: pointer;
    transition: border-color 0.2s ease, background 0.2s ease, transform 0.2s ease, box-shadow 0.2s ease;
}
.schedule-card:hover {
    border-color: color-mix(in srgb, var(--p-primary-color) 48%, transparent);
    background: color-mix(in srgb, var(--p-primary-color) 7%, var(--p-bg-color-1));
    box-shadow: 0 12px 24px rgba(15, 23, 42, 0.08);
    transform: translateY(-2px);
}
.schedule-card:focus-visible { outline: 2px solid var(--p-primary-color); outline-offset: 2px; }
.schedule-card-arrow { position: absolute; top: 50%; right: 1rem; color: var(--p-primary-color); font-size: 1.05rem; transform: translateY(-50%); }
.teacher-icon, .room-icon { display: none; }
.teacher-name,
.room-title { margin: 0; font-size: 1.02rem; font-weight: 750; }
.room-info,
.card-info { margin: 0.42rem 0 0; color: var(--p-text-muted-color, var(--p-grey-2)); font-size: 0.82rem; }
.card-title {
    max-width: calc(100% - 4rem);
    margin: 0;
    overflow: hidden;
    font-size: 1.02rem;
    font-weight: 750;
    text-overflow: ellipsis;
    white-space: nowrap;
}
.card-subtitle {
    top: 1rem;
    right: 2.8rem;
    max-width: 4.2rem;
    overflow: hidden;
    font-size: 0.72rem;
    text-overflow: ellipsis;
    white-space: nowrap;
}

@media (max-width: 640px) {
    .schedule-container { padding: 0.85rem var(--app-page-padding-x) calc(1rem + var(--app-mobile-bottom-offset)); }
    .schedule-hero { padding-top: 0.1rem; }
    .year-selection { align-items: flex-start; flex-direction: column; }
    .year-options {
        width: 100%;
        flex-wrap: nowrap;
        padding-bottom: 0.25rem;
        scroll-snap-type: x proximity;
    }
    .year-options button {
        flex: 0 0 auto;
        min-width: 5.6rem;
        padding: 0.55rem 0.7rem;
        scroll-snap-align: center;
    }
    .year-options button.active {
        border-color: var(--p-primary-color);
        background: var(--p-primary-color);
        color: #fff;
    }
    .category-selection { padding: 0.85rem; }
    .category-options { grid-template-columns: repeat(2, minmax(0, 1fr)); }
    .category-options button:last-child { grid-column: 1 / -1; }
    .schedule-resume { width: 100%; }
    .schedule-filters { align-items: stretch; }
    .schedule-filters :deep(.p-select) { flex: 1 1 100%; width: 100%; }
    .schedule-card { min-height: 6.25rem; }
}
</style>

<style scoped>
/* Polished schedule selection page */
.schedule-container {
    max-width: 1320px;
    margin: 0 auto;
    padding: 1.5rem clamp(1rem, 3vw, 2.5rem) 2.5rem;
}

.schedule-hero {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 2rem;
    padding: 0.5rem 0 1.5rem;
}

.schedule-hero-copy { max-width: 44rem; }

.schedule-eyebrow {
    display: inline-flex;
    align-items: center;
    gap: 0.45rem;
    margin-bottom: 0.55rem;
    color: var(--p-primary-color);
    font-size: 0.72rem;
    font-weight: 800;
    letter-spacing: 0.09em;
    text-transform: uppercase;
}

.schedule-eyebrow i { font-size: 0.8rem; }

.schedule-hero .title {
    margin: 0;
    font-size: clamp(1.8rem, 4vw, 2.55rem);
    font-weight: 800;
    letter-spacing: -0.045em;
}

.schedule-hero p {
    max-width: 40rem;
    margin: 0.55rem 0 0;
    color: var(--p-text-muted-color, var(--p-grey-2));
    font-size: 1rem;
    line-height: 1.5;
}

.schedule-hero-art {
    position: relative;
    display: grid;
    width: 6.5rem;
    height: 6.5rem;
    flex: 0 0 auto;
    place-items: center;
    border: 1px solid color-mix(in srgb, var(--p-primary-color) 20%, transparent);
    border-radius: 2rem;
    color: var(--p-primary-color);
    background: linear-gradient(145deg, color-mix(in srgb, var(--p-primary-color) 18%, var(--p-bg-color-1)), color-mix(in srgb, var(--p-primary-color) 5%, var(--p-bg-color-1)));
    box-shadow: 0 22px 50px color-mix(in srgb, var(--p-primary-color) 16%, transparent);
    transform: rotate(-6deg);
}

.schedule-hero-art i { font-size: 2.4rem; }

.schedule-hero-art-glow {
    position: absolute;
    inset: -35%;
    z-index: -1;
    border-radius: 50%;
    background: radial-gradient(circle, color-mix(in srgb, var(--p-primary-color) 22%, transparent), transparent 65%);
    filter: blur(12px);
}

.schedule-resume {
    display: flex;
    width: fit-content;
    max-width: 100%;
    margin: 0 0 1rem;
    padding: 0.65rem 0.9rem 0.65rem 0.7rem;
    border: 1px solid color-mix(in srgb, var(--p-primary-color) 22%, var(--p-grey-4));
    border-radius: 1rem;
    background: linear-gradient(135deg, color-mix(in srgb, var(--p-primary-color) 9%, var(--p-bg-color-1)), color-mix(in srgb, var(--p-primary-color) 3%, var(--p-bg-color-1)));
    box-shadow: 0 8px 20px color-mix(in srgb, var(--p-primary-color) 8%, transparent);
}

.schedule-picker {
    display: flex;
    flex-direction: column;
    padding: 0.25rem 1.25rem;
    border: 1px solid color-mix(in srgb, var(--p-primary-color) 12%, var(--p-grey-4));
    border-radius: 1.35rem;
    background: var(--p-bg-color-1);
    box-shadow: 0 18px 45px rgba(15, 23, 42, 0.06);
}

.schedule-picker > .year-selection,
.schedule-picker > .category-selection {
    margin: 0;
    padding: 1.1rem 0;
    border: 0;
    border-radius: 0;
    background: transparent;
}

.schedule-picker > .year-selection { border-bottom: 1px solid color-mix(in srgb, var(--p-primary-color) 8%, var(--p-grey-4)); }
.schedule-picker > .category-selection { border-bottom: 1px solid color-mix(in srgb, var(--p-primary-color) 8%, var(--p-grey-4)); }

.schedule-search-section { margin: 0; padding: 1.1rem 0 1.25rem; }
.schedule-search-section > label { margin-bottom: 0.5rem; color: var(--p-text-muted-color, var(--p-grey-2)); font-size: 0.8rem; font-weight: 700; }

.schedule-search-row {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 0.75rem;
}

.schedule-search-row .searchBar { flex: 1 1 20rem; margin: 0; }
.schedule-search-row .search { height: 2.9rem; border-radius: 0.85rem; background: var(--p-bg-color-2); }
.schedule-filters { margin: 0; gap: 0.5rem; }
.schedule-filters :deep(.p-select) { min-width: 11rem; }

.year-options button {
    min-width: auto;
    padding: 0.55rem 0.9rem;
    border: 1px solid transparent;
    border-radius: 999px;
    background: color-mix(in srgb, var(--p-primary-color) 6%, var(--p-bg-color-2));
    font-size: 0.82rem;
    font-weight: 700;
}

.year-options button:hover {
    border-color: color-mix(in srgb, var(--p-primary-color) 30%, transparent);
    background: color-mix(in srgb, var(--p-primary-color) 10%, var(--p-bg-color-2));
}

.year-options button.active {
    border-color: var(--p-primary-color);
    color: #fff;
    background: var(--p-primary-color);
    box-shadow: 0 6px 16px color-mix(in srgb, var(--p-primary-color) 25%, transparent);
}

.category-options { gap: 0.7rem; margin-top: 0.85rem; }

.category-options button {
    position: relative;
    display: flex;
    align-items: center;
    gap: 0.75rem;
    min-height: 4.5rem;
    padding: 0.85rem 0.95rem;
    overflow: hidden;
    border: 1px solid color-mix(in srgb, var(--p-primary-color) 8%, var(--p-grey-4));
    border-radius: 1rem;
    background: color-mix(in srgb, var(--p-primary-color) 3%, var(--p-bg-color-2));
}

.category-option-icon {
    display: grid;
    width: 2.5rem;
    height: 2.5rem;
    flex: 0 0 auto;
    place-items: center;
    border-radius: 0.8rem;
    color: var(--p-primary-color);
    background: color-mix(in srgb, var(--p-primary-color) 11%, transparent);
    font-size: 1.1rem;
}

.category-option-copy {
    display: flex;
    min-width: 0;
    flex-direction: column;
    gap: 0.12rem;
    text-align: left;
}

.category-option-copy > span { font-size: 0.95rem; font-weight: 800; }
.category-option-copy small { color: var(--p-text-muted-color, var(--p-grey-2)); font-size: 0.75rem; }

.category-option-check {
    display: grid;
    width: 1.35rem;
    height: 1.35rem;
    margin-left: auto;
    flex: 0 0 auto;
    place-items: center;
    border-radius: 999px;
    color: #fff;
    background: var(--p-primary-color);
    font-size: 0.62rem;
    opacity: 0;
    transform: scale(0.7);
    transition: opacity 0.2s ease, transform 0.2s ease;
}

.category-options button.active {
    border-color: color-mix(in srgb, var(--p-primary-color) 55%, transparent);
    background: linear-gradient(135deg, color-mix(in srgb, var(--p-primary-color) 13%, var(--p-bg-color-2)), color-mix(in srgb, var(--p-primary-color) 5%, var(--p-bg-color-2)));
    box-shadow: 0 8px 20px color-mix(in srgb, var(--p-primary-color) 10%, transparent);
}

.category-options button.active .category-option-check { opacity: 1; transform: scale(1); }
.category-options button:hover { transform: translateY(-1px); }

.schedule-results-heading { margin-top: 1.4rem; padding: 0 0.2rem; }
.schedule-results-heading > span { font-size: 1.1rem; letter-spacing: -0.01em; }
.schedule-results-heading > small {
    padding: 0.38rem 0.7rem;
    border: 1px solid color-mix(in srgb, var(--p-primary-color) 15%, transparent);
    background: color-mix(in srgb, var(--p-primary-color) 9%, transparent);
}

.schedule-grid {
    grid-template-columns: repeat(auto-fill, minmax(250px, 1fr));
    gap: 0.85rem;
    margin-top: 0.85rem;
}

.schedule-card {
    display: flex;
    align-items: center;
    gap: 0.85rem;
    min-height: 5.75rem;
    padding: 0.9rem 1rem;
    border: 1px solid color-mix(in srgb, var(--p-primary-color) 7%, var(--p-grey-4));
    border-radius: 1.1rem;
    background: linear-gradient(135deg, var(--p-bg-color-1), color-mix(in srgb, var(--p-primary-color) 2%, var(--p-bg-color-1)));
    box-shadow: 0 8px 22px rgba(15, 23, 42, 0.045);
}
.schedule-card:hover { transform: translateY(-2px); }

.schedule-card-icon {
    display: grid;
    width: 2.9rem;
    height: 2.9rem;
    flex: 0 0 auto;
    place-items: center;
    border-radius: 0.9rem;
    color: var(--p-primary-color);
    background: color-mix(in srgb, var(--p-primary-color) 10%, transparent);
    font-size: 0.92rem;
    font-weight: 800;
    letter-spacing: -0.02em;
}

.schedule-card-icon i { font-size: 1.1rem; }
.card-content { min-width: 0; flex: 1; }

.card-title {
    max-width: none;
    margin: 0;
    overflow: hidden;
    font-size: 1rem;
    font-weight: 800;
    text-overflow: ellipsis;
    white-space: nowrap;
}

.schedule-card-meta {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 0.45rem;
    margin-top: 0.4rem;
}

.schedule-card-detail {
    display: inline-flex;
    align-items: center;
    gap: 0.3rem;
    color: var(--p-text-muted-color, var(--p-grey-2));
    font-size: 0.78rem;
}

.schedule-card-detail i { font-size: 0.72rem; }

.card-subtitle {
    position: static;
    max-width: none;
    padding: 0.18rem 0.45rem;
    font-size: 0.68rem;
}

.schedule-card-open {
    display: grid;
    width: 2rem;
    height: 2rem;
    flex: 0 0 auto;
    place-items: center;
    border-radius: 999px;
    color: var(--p-primary-color);
    background: color-mix(in srgb, var(--p-primary-color) 8%, transparent);
    transition: background 0.2s ease, transform 0.2s ease;
}

.schedule-card:hover .schedule-card-open {
    background: color-mix(in srgb, var(--p-primary-color) 16%, transparent);
    transform: translateX(2px);
}

:deep(.p-paginator) {
    margin-top: 1.4rem !important;
    border: 1px solid color-mix(in srgb, var(--p-primary-color) 8%, var(--p-grey-4));
    border-radius: 1rem;
    background: var(--p-bg-color-1);
}

@media (max-width: 640px) {
    .schedule-container { padding: 0.75rem var(--app-page-padding-x) calc(1rem + var(--app-mobile-bottom-offset)); }
    .schedule-hero { padding-bottom: 1rem; }
    .schedule-hero-art { display: none; }
    .schedule-picker { padding: 0 0.85rem; border-radius: 1.1rem; }
    .schedule-picker > .year-selection { align-items: flex-start; flex-direction: column; }
    .schedule-search-row { align-items: stretch; }
    .schedule-search-row .searchBar { flex-basis: 100%; }
    .schedule-filters { width: 100%; }
    .schedule-filters :deep(.p-select) { min-width: 0; flex: 1 1 100%; width: 100%; }
    .category-options { grid-template-columns: 1fr; }
    .category-options button:last-child { grid-column: auto; }
    .schedule-grid { grid-template-columns: 1fr; }
    .schedule-card { min-height: 5.5rem; }
}
</style>

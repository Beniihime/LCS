<template>
    <div class="panel-card schedule-overview-card">
        <div class="panel-header">
            <div class="panel-header-main">
                <h3>Расписание</h3>
                <SelectButton
                    v-model="selectedScheduleType"
                    :options="scheduleModeOptions"
                    optionValue="value"
                    class="schedule-mode-switch"
                >
                    <template #option="{ option }">
                        <span class="schedule-mode-icon" :title="option.label">
                            <i :class="option.icon"></i>
                        </span>
                    </template>
                </SelectButton>
            </div>
            <router-link class="panel-header-action" to="/schedule" aria-label="Открыть расписание" v-tooltip.top="'Открыть расписание'">
                <i class="pi pi-arrow-up-right"></i>
            </router-link>
        </div>
        <div class="panel-content">
            <div v-if="scheduleSelection.name" class="schedule-current-target">
                <i :class="selectedScheduleTypeIcon"></i>
                <span>{{ scheduleSelection.name }}</span>
            </div>
            <Transition name="schedule-fade" mode="out-in">
                <div :key="scheduleViewState" class="schedule-state">
                    <div v-if="scheduleViewState === 'no-selection'" class="schedule-empty">
                        <span class="schedule-empty-icon">
                            <i class="pi pi-calendar-plus"></i>
                        </span>
                        <strong>Выберите {{ selectedScheduleTargetLabel }}</strong>
                        <span class="schedule-empty-text">
                            Покажем ближайшие занятия прямо на главной.
                        </span>
                        <router-link class="schedule-empty-action" to="/schedule">
                            Перейти в расписание
                            <i class="pi pi-arrow-right"></i>
                        </router-link>
                    </div>
                    <div v-else-if="scheduleViewState === 'loading'" class="schedule-skeleton">
                        <Skeleton width="11rem" height="0.9rem" borderRadius="8px" />

                        <div v-for="item in 3" :key="`schedule-skeleton-${item}`" class="schedule-skeleton-item">
                            <Skeleton width="3.5rem" height="2.6rem" borderRadius="10px" />
                            <div class="schedule-skeleton-lines">
                                <Skeleton width="88%" height="0.95rem" borderRadius="8px" />
                                <Skeleton width="55%" height="0.8rem" borderRadius="999px" />
                            </div>
                        </div>
                    </div>
                    <div v-else-if="scheduleViewState === 'empty'" class="schedule-empty schedule-empty--compact">
                        <span class="schedule-empty-icon">
                            <i class="pi pi-calendar-times"></i>
                        </span>
                        <strong>Ближайших занятий нет</strong>
                        <span class="schedule-empty-text">
                            На выбранную дату пар не найдено.
                        </span>
                        <router-link class="schedule-empty-action" to="/schedule">
                            Открыть расписание
                            <i class="pi pi-arrow-right"></i>
                        </router-link>
                    </div>
                    <div v-else class="schedule-mini">
                        <div class="schedule-mini-date">
                            <i class="pi pi-calendar"></i>
                            <span>{{ scheduleDateLabel }}</span>
                        </div>
                        <div
                            v-for="lesson in todayLessons"
                            :key="lesson.key"
                            class="schedule-mini-item"
                            :style="{ '--lesson-accent': lesson.type ? `var(--p-${lesson.typeColor}-500)` : 'var(--p-primary-color)' }"
                        >
                            <div class="schedule-time-col">
                                <span class="schedule-time-start">{{ lesson.start }}</span>
                                <span class="schedule-time-end">{{ lesson.end }}</span>
                            </div>
                            <div class="schedule-lesson-main">
                                <span class="schedule-title" :title="lesson.title">{{ lesson.title }}</span>
                                <div class="schedule-lesson-meta">
                                    <span v-if="lesson.type" class="schedule-type badge">{{ lesson.type }}</span>
                                    <span v-if="lesson.room" class="schedule-room badge">
                                        <i class="pi pi-map-marker"></i>
                                        {{ lesson.room }}
                                    </span>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </Transition>
        </div>
    </div>
</template>

<script setup>
import { computed, onMounted, ref, watch } from 'vue';
import axios from 'axios';
import {
    buildSchedulePath,
    getLastScheduleSelection,
    getScheduleSelectionByType,
    normalizeScheduleType,
    saveSelectedScheduleCategory,
    scheduleTypeToCategory,
    SCHEDULE_TYPE_GROUP,
    SCHEDULE_TYPE_ROOM,
    SCHEDULE_TYPE_TEACHER
} from '@/utils/scheduleStorage.js';

const DASHBOARD_SCHEDULE_TYPE_KEY = 'dashboardScheduleType';

const todayLessons = ref([]);
const scheduleDateLabel = ref('');
const isScheduleLoading = ref(false);
let scheduleRequestId = 0;

const scheduleModeOptions = [
    { label: 'Группа', value: SCHEDULE_TYPE_GROUP, icon: 'pi pi-users' },
    { label: 'Аудитория', value: SCHEDULE_TYPE_ROOM, icon: 'pi pi-building' },
    { label: 'Преподаватель', value: SCHEDULE_TYPE_TEACHER, icon: 'pi pi-user' }
];

const lastSchedule = getLastScheduleSelection();
const savedDashboardType = localStorage.getItem(DASHBOARD_SCHEDULE_TYPE_KEY);
const selectedScheduleType = ref(normalizeScheduleType(lastSchedule.type || savedDashboardType));
const scheduleSelection = ref(getScheduleSelectionByType(selectedScheduleType.value));

const selectedScheduleTargetLabel = computed(() => ({
    [SCHEDULE_TYPE_GROUP]: 'группу',
    [SCHEDULE_TYPE_ROOM]: 'аудиторию',
    [SCHEDULE_TYPE_TEACHER]: 'преподавателя',
}[selectedScheduleType.value] || 'группу'));

const selectedScheduleTypeIcon = computed(() => (
    scheduleModeOptions.find((option) => option.value === selectedScheduleType.value)?.icon || 'pi pi-calendar'
));

const scheduleViewState = computed(() => {
    if (!scheduleSelection.value.id) return 'no-selection';
    if (isScheduleLoading.value) return 'loading';
    if (todayLessons.value.length === 0) return 'empty';
    return 'content';
});

// eslint-disable-next-line no-unused-vars
const openScheduleLink = computed(() => buildSchedulePath(selectedScheduleType.value, scheduleSelection.value.id));

const formatLocalDate = (date) => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
};

const getScheduleParamName = (type) => {
    if (type === SCHEDULE_TYPE_ROOM) return 'idAudLine';
    if (type === SCHEDULE_TYPE_TEACHER) return 'idTeacher';
    return 'idGroup';
};

const fetchScheduleForDate = async (date) => {
    if (!scheduleSelection.value.id) return [];

    try {
        const formattedDate = formatLocalDate(date);
        const paramName = getScheduleParamName(selectedScheduleType.value);
        const response = await axios.get(
            `https://umu.sibadi.org/api/Rasp?${paramName}=${scheduleSelection.value.id}&sdate=${formattedDate}`
        );
        const lessons = response.data?.data?.rasp || [];
        return lessons.filter((lesson) => {
            if (!lesson?.дата) return false;
            const lessonDate = new Date(lesson.дата);
            return formatLocalDate(lessonDate) === formattedDate;
        });
    } catch (error) {
        return [];
    }
};

const cleanDiscipline = (discipline) => {
    const match = discipline?.match(/^(лек|лаб|пр|экз|зач)\s*/i, '');
    let type = '';
    let color = 'blue';
    if (match) {
        const typeAbbr = match[1].toLowerCase();
        switch (typeAbbr) {
            case 'лек':
                type = 'Лекция';
                color = 'green';
                break;
            case 'лаб':
                type = 'Лабораторная';
                color = 'purple';
                break;
            case 'пр':
                type = 'Практика';
                color = 'amber';
                break;
            case 'экз':
                type = 'Экзамен';
                color = 'sky';
                break;
            case 'зач':
                type = 'Зачет';
                color = 'sky';
                break;
            default:
                type = '';
        }
    }
    return {
        cleanedDiscipline: discipline?.replace(/^(лек|лаб|пр.|экз|зач)\s*/i, '') || discipline,
        type,
        color
    };
};

const setScheduleLessons = (lessons, date) => {
    const mapRoom = (lesson) => {
        if (selectedScheduleType.value === SCHEDULE_TYPE_GROUP) return lesson.аудитория;
        if (selectedScheduleType.value === SCHEDULE_TYPE_ROOM) return lesson.группа;
        return lesson.аудитория || lesson.группа;
    };

    todayLessons.value = lessons.slice(0, 4).map((lesson, index) => ({
        key: lesson.код || index,
        start: lesson.начало.replace('-', ':'),
        end: lesson.конец.replace('-', ':'),
        title: cleanDiscipline(lesson.дисциплина).cleanedDiscipline,
        type: cleanDiscipline(lesson.дисциплина).type,
        typeColor: cleanDiscipline(lesson.дисциплина).color,
        room: mapRoom(lesson)
    }));
    const dateLabel = date.toLocaleDateString('ru-RU', {
        weekday: 'short',
        day: '2-digit',
        month: 'long'
    });
    scheduleDateLabel.value = dateLabel.charAt(0).toUpperCase() + dateLabel.slice(1);
};

const fetchNearestSchedule = async () => {
    const requestId = ++scheduleRequestId;

    if (!scheduleSelection.value.id) {
        isScheduleLoading.value = false;
        todayLessons.value = [];
        scheduleDateLabel.value = '';
        return;
    }

    isScheduleLoading.value = true;

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    try {
        for (let offset = 0; offset <= 7; offset += 1) {
            if (requestId !== scheduleRequestId) return;

            const date = new Date(today);
            date.setDate(today.getDate() + offset);
            const lessons = await fetchScheduleForDate(date);

            if (requestId !== scheduleRequestId) return;

            if (lessons.length > 0) {
                setScheduleLessons(lessons, date);
                return;
            }
        }

        todayLessons.value = [];
        scheduleDateLabel.value = '';
    } finally {
        if (requestId === scheduleRequestId) {
            isScheduleLoading.value = false;
        }
    }
};

watch(selectedScheduleType, (newType) => {
    localStorage.setItem(DASHBOARD_SCHEDULE_TYPE_KEY, newType);
    saveSelectedScheduleCategory(scheduleTypeToCategory(newType));
    scheduleSelection.value = getScheduleSelectionByType(newType);
    fetchNearestSchedule();
});

onMounted(() => {
    scheduleSelection.value = getScheduleSelectionByType(selectedScheduleType.value);
    fetchNearestSchedule();
});
</script>

<style scoped src="./dashboardWidget.css"></style>

<style scoped>
.schedule-overview-card .panel-content {
    gap: 0.75rem;
}

.schedule-current-target {
    display: inline-flex;
    align-items: center;
    align-self: flex-start;
    gap: 0.4rem;
    max-width: 100%;
    padding: 0.3rem 0.7rem 0.3rem 0.55rem;
    border: 1px solid rgba(var(--p-primary-500-rgb), 0.14);
    border-radius: 999px;
    background: rgba(var(--p-primary-500-rgb), 0.09);
    color: var(--p-text-color);
    font-size: 0.82rem;
    font-weight: 600;
    line-height: 1.2;
}

.schedule-current-target .pi {
    color: var(--p-primary-color);
    font-size: 0.78rem;
}

.schedule-current-target span {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
}

.schedule-empty {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 0.45rem;
    padding: 1.35rem 1rem 1.15rem;
    border: 1px dashed rgba(var(--p-primary-500-rgb), 0.22);
    border-radius: 16px;
    background: linear-gradient(
        180deg,
        rgba(var(--p-primary-500-rgb), 0.05),
        rgba(var(--p-primary-500-rgb), 0)
    );
    text-align: center;
}

.schedule-empty--compact {
    padding: 1.1rem 1rem 1rem;
}

.schedule-empty-icon {
    display: grid;
    place-items: center;
    width: 3rem;
    height: 3rem;
    margin-bottom: 0.15rem;
    border: 1px solid rgba(var(--p-primary-500-rgb), 0.14);
    border-radius: 1rem;
    background: rgba(var(--p-primary-500-rgb), 0.1);
    color: var(--p-primary-color);
    font-size: 1.15rem;
}

.schedule-empty strong {
    color: var(--p-text-color);
    font-size: 0.98rem;
}

.schedule-empty-text {
    max-width: 27ch;
    color: var(--p-text-muted-color, var(--p-grey-2));
    font-size: 0.82rem;
    line-height: 1.45;
}

.schedule-empty-action {
    display: inline-flex;
    align-items: center;
    gap: 0.4rem;
    margin-top: 0.3rem;
    padding: 0.5rem 0.85rem;
    border-radius: 0.7rem;
    background: var(--p-primary-color);
    color: var(--p-primary-contrast-color, #fff);
    font-size: 0.82rem;
    font-weight: 700;
    text-decoration: none;
    transition: transform 0.2s ease, filter 0.2s ease;
}

.schedule-empty-action:hover {
    filter: brightness(1.06);
    transform: translateY(-1px);
}

.schedule-empty-action .pi {
    font-size: 0.7rem;
    transition: transform 0.2s ease;
}

.schedule-empty-action:hover .pi {
    transform: translateX(3px);
}

.schedule-skeleton-item {
    display: grid;
    grid-template-columns: 3.9rem minmax(0, 1fr);
    align-items: center;
    gap: 0.75rem;
}

.schedule-skeleton-lines {
    display: flex;
    flex-direction: column;
    gap: 0.45rem;
}

.schedule-mini {
    gap: 0.5rem;
}

.schedule-mini-date {
    display: inline-flex;
    align-items: center;
    align-self: flex-start;
    gap: 0.4rem;
    padding: 0.25rem 0.6rem;
    border-radius: 999px;
    background: rgba(var(--p-primary-500-rgb), 0.08);
    color: var(--p-text-muted-color, var(--p-grey-2));
    font-size: 0.78rem;
    font-weight: 600;
}

.schedule-mini-date .pi {
    color: var(--p-primary-color);
    font-size: 0.74rem;
}

.schedule-mini-item {
    display: grid;
    grid-template-columns: 3.9rem minmax(0, 1fr);
    align-items: center;
    gap: 0.75rem;
    padding: 0.65rem 0.75rem;
    border: 1px solid rgba(var(--p-primary-500-rgb), 0.12);
    border-left: 3px solid var(--lesson-accent, var(--p-primary-color));
    border-radius: 14px;
    background: color-mix(in srgb, var(--lesson-accent, var(--p-primary-color)) 5%, transparent);
    box-shadow: none;
}

.schedule-mini-item:hover {
    border-color: rgba(var(--p-primary-500-rgb), 0.24);
    border-left-color: var(--lesson-accent, var(--p-primary-color));
    transform: translateX(3px);
}

.schedule-time-col {
    display: flex;
    flex-direction: column;
    gap: 0.1rem;
    font-variant-numeric: tabular-nums;
}

.schedule-time-start {
    color: var(--p-text-color);
    font-size: 0.92rem;
    font-weight: 700;
    line-height: 1.1;
}

.schedule-time-end {
    color: var(--p-text-muted-color, var(--p-grey-2));
    font-size: 0.72rem;
    line-height: 1.1;
}

.schedule-lesson-main {
    display: flex;
    flex-direction: column;
    gap: 0.3rem;
    min-width: 0;
}

.schedule-title {
    display: -webkit-box;
    overflow: hidden;
    color: var(--p-text-color);
    font-size: 0.88rem;
    font-weight: 600;
    line-height: 1.3;
    white-space: normal;
    -webkit-box-orient: vertical;
    -webkit-line-clamp: 2;
    line-clamp: 2;
}

.schedule-lesson-meta {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.35rem;
}

.schedule-type {
    padding: 0.18rem 0.5rem;
    border-color: color-mix(in srgb, var(--lesson-accent, var(--p-primary-color)) 40%, transparent);
    background: color-mix(in srgb, var(--lesson-accent, var(--p-primary-color)) 10%, transparent);
    color: var(--lesson-accent, var(--p-primary-color));
    font-size: 0.7rem;
}

.schedule-room {
    display: inline-flex;
    align-items: center;
    gap: 0.25rem;
    padding: 0.18rem 0.5rem;
    border-color: rgba(var(--p-primary-500-rgb), 0.12);
    background: rgba(var(--p-primary-500-rgb), 0.06);
    color: var(--p-text-muted-color, var(--p-grey-2));
    font-size: 0.72rem;
}

.schedule-room .pi {
    font-size: 0.64rem;
}
</style>
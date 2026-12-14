<template>
    <div class="schedule-details-page">
        <header class="schedule-detail-hero">
            <div class="schedule-detail-topline">
                <Button
                    icon="pi pi-arrow-left"
                    rounded
                    text
                    class="schedule-back-button"
                    aria-label="К списку расписания"
                    @click="goBack"
                />
                <div class="schedule-detail-heading">
                    <nav class="schedule-detail-breadcrumb" aria-label="Навигация по расписанию">
                        <router-link to="/schedule">Расписание</router-link>
                        <i class="pi pi-angle-right"></i>
                        <span>{{ entityConfig.eyebrow }}</span>
                    </nav>
                    <h1 class="schedule-detail-title">{{ entityName || 'Расписание' }}</h1>
                </div>
                <Transition name="content-fade" mode="out-in">
                    <span v-if="!isLoading" key="refresh" class="schedule-refresh">
                        <i class="pi pi-refresh"></i>
                        Обновлено {{ formatDate(scheduleData?.dateUploadingRasp) }}
                    </span>
                    <Skeleton v-else key="refresh-skeleton" width="10rem" height="2rem" borderRadius="999px" />
                </Transition>
            </div>

            <div class="schedule-detail-meta">
                <span class="schedule-meta-chip">
                    <i :class="entityConfig.icon"></i>
                    {{ entityConfig.label }}: {{ entityName || '—' }}
                </span>
                <span class="schedule-meta-chip">
                    <i class="pi pi-calendar"></i>
                    {{ scheduleData?.year || 'Учебный год' }}
                </span>
                <span class="schedule-meta-chip">
                    <i class="pi pi-sun"></i>
                    {{ semesterName }}
                </span>
                <span class="schedule-meta-chip">
                    <i class="pi pi-flag"></i>
                    {{ weekLabel }}
                </span>
            </div>

            <div class="schedule-detail-controls">
                <IconField class="schedule-search">
                    <InputIcon class="pi pi-search" />
                    <InputText
                        v-model="searchQuery"
                        placeholder="Поиск по дисциплине, преподавателю или аудитории"
                    />
                </IconField>

                <div class="schedule-date-control">
                    <DatePicker
                        v-if="showFullSchedule"
                        v-model="selectedDateRange"
                        selectionMode="range"
                        :minDate="minDate"
                        :maxDate="maxDate"
                        :disabledDates="disabledDates"
                        :showOtherMonths="false"
                        showIcon
                        variant="filled"
                        iconDisplay="input"
                        dateFormat="dd.mm.yy"
                        showButtonBar
                        placeholder="Выберите диапазон"
                        :manualInput="false"
                        @update:modelValue="fetchScheduleData"
                    >
                        <template #date="slotProps">
                            <div class="date-wrapper">
                                <span :class="{ 'with-circle': isDateAvailable(slotProps.date) }">
                                    {{ slotProps.date.day }}
                                </span>
                            </div>
                        </template>
                    </DatePicker>
                    <DatePicker
                        v-else
                        v-model="selectedDate"
                        :minDate="minDate"
                        :maxDate="maxDate"
                        :disabledDates="disabledDates"
                        :showOtherMonths="false"
                        showIcon
                        variant="filled"
                        iconDisplay="input"
                        dateFormat="dd.mm.yy"
                        showButtonBar
                        placeholder="Выберите дату"
                        :manualInput="false"
                        @update:modelValue="fetchScheduleData"
                    >
                        <template #date="slotProps">
                            <div class="date-wrapper">
                                <span :class="{ 'with-circle': isDateAvailable(slotProps.date) }">
                                    {{ slotProps.date.day }}
                                </span>
                            </div>
                        </template>
                    </DatePicker>
                </div>

                <Button
                    class="schedule-mode-button"
                    :label="showFullSchedule ? 'На неделю' : 'Всё расписание'"
                    :icon="showFullSchedule ? 'pi pi-calendar' : 'pi pi-calendar-plus'"
                    outlined
                    @click="toggleScheduleMode"
                />
            </div>
        </header>

        <div v-if="isLoading" class="schedule-days" aria-busy="true">
            <div v-for="index in 3" :key="`day-skeleton-${index}`" class="schedule-day">
                <Skeleton width="16rem" height="3rem" borderRadius="14px" />
                <Skeleton width="100%" height="6.5rem" borderRadius="16px" />
                <Skeleton width="100%" height="6.5rem" borderRadius="16px" />
            </div>
        </div>

        <div v-else-if="groupedDays.length" class="schedule-days">
            <section v-for="day in groupedDays" :key="day.date" class="schedule-day">
                <div class="schedule-day-heading">
                    <div class="schedule-day-copy">
                        <strong>{{ getDayOfWeek(day.date) }}</strong>
                        <span>{{ formatDate(day.date) }}</span>
                    </div>
                    <span class="schedule-day-count">
                        {{ day.lessons.length }} {{ lessonsCountLabel(day.lessons.length) }}
                    </span>
                </div>

                <div class="schedule-day-list">
                    <article
                        v-for="slot in day.lessons"
                        :key="slot.key"
                        class="schedule-lesson-card"
                        :style="{ '--lesson-accent': lessonAccent(slot.lesson) }"
                    >
                        <div class="schedule-lesson-time">
                            <span class="schedule-lesson-number">{{ slot.lesson.номерЗанятия }}</span>
                            <span class="schedule-lesson-start">{{ formatTime(slot.lesson.начало) }}</span>
                            <span class="schedule-lesson-end">{{ formatTime(slot.lesson.конец) }}</span>
                        </div>

                        <div class="schedule-lesson-body">
                            <div class="schedule-lesson-heading">
                                <h2 class="schedule-lesson-title">{{ slotTitle(slot) }}</h2>
                                <span
                                    v-if="slot.isCombined && sameSlotType(slot)"
                                    class="schedule-lesson-type"
                                >
                                    {{ sameSlotType(slot) }}
                                </span>
                                <Button
                                    type="button"
                                    size="small"
                                    icon="pi pi-ellipsis-v"
                                    variant="text"
                                    rounded
                                    aria-label="Действия с занятием"
                                    @click="toggle(slot.key, $event)"
                                />
                                <Popover :ref="(el) => setPopoverRef(el, slot.key)">
                                    <div class="schedule-lesson-actions">
                                        <Button
                                            v-for="action in slotGroupActions(slot)"
                                            :key="`${slot.key}-group-${action.group}`"
                                            text
                                            @click="openGroup(action.lesson, action.group)"
                                        >
                                            Расписание {{ action.group }}
                                        </Button>
                                        <Button
                                            v-for="action in slotTeacherActions(slot)"
                                            :key="`${slot.key}-teacher-${action.teacher}`"
                                            text
                                            @click="openTeacher(action.lesson)"
                                        >
                                            Расписание {{ action.teacher }}
                                        </Button>
                                        <Button
                                            v-for="action in slotRoomActions(slot)"
                                            :key="`${slot.key}-room-${action.room}`"
                                            text
                                            @click="openRoom(action.lesson)"
                                        >
                                            Расписание {{ action.room }}
                                        </Button>
                                    </div>
                                </Popover>
                            </div>

                            <div v-if="!slot.isCombined" class="schedule-lesson-meta">
                                <span
                                    v-if="cleanDiscipline(slot.lesson.дисциплина).type"
                                    class="schedule-lesson-type"
                                >
                                    {{ cleanDiscipline(slot.lesson.дисциплина).type }}
                                </span>
                                <span
                                    v-for="item in lessonMeta(slot.lesson)"
                                    :key="`${slot.key}-${item.text}`"
                                    class="schedule-lesson-meta-item"
                                >
                                    <i :class="item.icon"></i>
                                    {{ item.text }}
                                </span>
                            </div>

                            <template v-else>
                                <div class="schedule-lesson-variants">
                                    <div
                                        v-for="(variant, index) in slot.lessons"
                                        :key="variant.код || `${slot.key}-variant-${index}`"
                                        class="schedule-lesson-variant"
                                    >
                                        <span
                                            v-if="variant.subgroup !== null"
                                            class="schedule-subgroup-badge"
                                        >
                                            п/г {{ variant.subgroup }}
                                        </span>
                                        <span
                                            v-if="!slot.sameDiscipline"
                                            class="schedule-variant-title"
                                        >
                                            {{ cleanDiscipline(variant.дисциплина).cleanedDiscipline }}
                                        </span>
                                        <span
                                            v-if="!slot.sameDiscipline && variantType(variant)"
                                            class="schedule-lesson-type"
                                        >
                                            {{ variantType(variant) }}
                                        </span>
                                        <span
                                            v-for="item in lessonMeta(variant)"
                                            :key="`${variant.код}-${item.text}`"
                                            class="schedule-lesson-meta-item"
                                        >
                                            <i :class="item.icon"></i>
                                            {{ item.text }}
                                        </span>
                                    </div>
                                </div>
                            </template>
                        </div>
                    </article>
                </div>
            </section>
        </div>

        <div v-else class="schedule-details-empty">
            <span class="schedule-details-empty-icon">
                <i class="pi pi-calendar-times"></i>
            </span>
            <strong>{{ searchQuery ? 'Ничего не найдено' : 'Занятий нет' }}</strong>
            <span>
                {{ searchQuery
                    ? 'Попробуйте изменить запрос или сбросить поиск.'
                    : 'На выбранную дату занятий не найдено.' }}
            </span>
            <Button
                v-if="searchQuery"
                label="Сбросить поиск"
                icon="pi pi-times"
                text
                @click="searchQuery = ''"
            />
            <Button
                v-else
                label="Показать всё расписание"
                icon="pi pi-calendar-plus"
                text
                @click="showAllSchedule"
            />
        </div>
    </div>
</template>

<script setup>
import { computed, onMounted, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import Popover from 'primevue/popover';
import axios from 'axios';
import { useGroupsStore } from '@/stores/groups';
import {
    saveScheduleSelection,
    SCHEDULE_TYPE_GROUP,
    SCHEDULE_TYPE_ROOM,
    SCHEDULE_TYPE_TEACHER,
} from '@/utils/scheduleStorage.js';
import { formatDateRuLong as formatDate, formatRuWeekdayCapitalized } from '@/utils/date.js';
import { groupLessonsBySlot } from '@/utils/schedule.js';

const props = defineProps({
    entityType: {
        type: String,
        default: 'group',
        validator: (value) => ['group', 'room', 'teacher'].includes(value),
    },
});

const ENTITY_CONFIG = {
    group: {
        paramKey: 'idGroup',
        infoKey: 'group',
        label: 'Группа',
        eyebrow: 'Группа',
        icon: 'pi pi-users',
        storageKey: 'groupName',
        selectionType: SCHEDULE_TYPE_GROUP,
    },
    room: {
        paramKey: 'idAudLine',
        infoKey: 'aud',
        label: 'Аудитория',
        eyebrow: 'Аудитория',
        icon: 'pi pi-building',
        storageKey: 'audName',
        selectionType: SCHEDULE_TYPE_ROOM,
    },
    teacher: {
        paramKey: 'idTeacher',
        infoKey: 'prepod',
        label: 'Преподаватель',
        eyebrow: 'Преподаватель',
        icon: 'pi pi-user',
        storageKey: 'teacherName',
        selectionType: SCHEDULE_TYPE_TEACHER,
    },
};

const entityConfig = ENTITY_CONFIG[props.entityType] || ENTITY_CONFIG.group;
const route = useRoute();
const router = useRouter();
const groupsStore = useGroupsStore();
const entityId = computed(() => route.params[entityConfig.paramKey]);

const scheduleData = ref(null);
const scheduleRasp = ref([]);
const filteredScheduleData = ref([]);
const selectedDate = ref(null);
const selectedDateRange = ref(null);
const minDate = ref(null);
const maxDate = ref(null);
const availableDates = ref([]);
const searchQuery = ref('');
const showFullSchedule = ref(false);
const isLoading = ref(false);

const entityName = computed(() => scheduleData.value?.[entityConfig.infoKey]?.name || '');

const semesterName = computed(() => {
    const semesters = {
        1: 'Осень',
        2: 'Весна',
    };
    return semesters[scheduleData.value?.curSem] || 'Семестр не указан';
});

const weekFullName = computed(() => (
    scheduleData.value?.typesWeek?.find((week) => week.typeWeekID === scheduleData.value?.selectedNumNed)?.name
    || 'Неделя не указана'
));

const weekLabel = computed(() => {
    const number = scheduleData.value?.curWeekNumber;
    return number ? `${number} неделя · ${weekFullName.value}` : weekFullName.value;
});

const filteredLessons = computed(() => {
    const query = searchQuery.value.trim().toLowerCase();
    if (!query) return filteredScheduleData.value;

    return filteredScheduleData.value.filter((lesson) => {
        const discipline = cleanDiscipline(lesson.дисциплина).cleanedDiscipline.toLowerCase();
        return [
            discipline,
            lesson.преподаватель,
            lesson.аудитория,
            lesson.группа,
        ].some((value) => value && String(value).toLowerCase().includes(query));
    });
});

const groupedDays = computed(() => {
    const grouped = new Map();

    groupLessonsBySlot(filteredLessons.value).forEach((slot) => {
        if (!grouped.has(slot.lesson.дата)) grouped.set(slot.lesson.дата, []);
        grouped.get(slot.lesson.дата).push(slot);
    });

    return [...grouped.entries()]
        .sort(([firstDate], [secondDate]) => new Date(firstDate) - new Date(secondDate))
        .map(([date, lessons]) => ({
            date,
            lessons: [...lessons].sort((first, second) => (
                (Number(first.lesson.номерЗанятия) || 0) - (Number(second.lesson.номерЗанятия) || 0)
            )),
        }));
});

const disabledDates = computed(() => {
    if (!minDate.value || !maxDate.value) return [];

    const available = new Set(availableDates.value.map((date) => date.toDateString()));
    const range = [];
    const current = new Date(minDate.value);

    while (current <= maxDate.value) {
        if (!available.has(current.toDateString())) range.push(new Date(current));
        current.setDate(current.getDate() + 1);
    }

    return range;
});

const formatTime = (value) => (value ? String(value).replace('-', ':') : '');

const lessonAccent = (lesson) => {
    const color = cleanDiscipline(lesson.дисциплина).color;
    return color ? `var(--p-${color}-500)` : 'var(--p-primary-color)';
};

const lessonGroups = (lesson) => (
    String(lesson.группа || '')
        .split(',')
        .map((group) => group.trim())
        .filter(Boolean)
);

const lessonMeta = (lesson) => {
    const items = [];

    if (props.entityType !== 'group' && lesson.группа) {
        items.push({ icon: 'pi pi-users', text: lesson.группа });
    }
    if (props.entityType !== 'teacher' && lesson.преподаватель) {
        items.push({ icon: 'pi pi-user', text: lesson.преподаватель });
    }
    if (props.entityType !== 'room' && lesson.аудитория) {
        items.push({ icon: 'pi pi-map-marker', text: lesson.аудитория });
    }

    return items;
};

const slotTitle = (slot) => {
    if (!slot.isCombined) {
        return cleanDiscipline(slot.lesson.дисциплина).cleanedDiscipline;
    }

    if (slot.sameDiscipline) {
        return cleanDiscipline(slot.lesson.baseDiscipline).cleanedDiscipline;
    }

    return slot.hasSubgroups ? 'Подгруппы' : 'Несколько занятий';
};

const sameSlotType = (slot) => (
    slot.isCombined && slot.sameDiscipline
        ? cleanDiscipline(slot.lesson.дисциплина).type
        : ''
);

const variantType = (variant) => cleanDiscipline(variant.дисциплина).type;

const collectSlotActions = (slot, field) => {
    const actions = new Map();

    slot.lessons.forEach((lesson) => {
        const value = lesson[field];
        if (value && !actions.has(value)) actions.set(value, lesson);
    });

    return [...actions.entries()].map(([value, lesson]) => ({ value, lesson }));
};

const slotGroupActions = (slot) => {
    if (props.entityType === 'group') return [];

    const actions = new Map();

    slot.lessons.forEach((lesson) => {
        lessonGroups(lesson).forEach((group) => {
            if (!actions.has(group)) actions.set(group, lesson);
        });
    });

    return [...actions.entries()].map(([group, lesson]) => ({ group, lesson }));
};

const slotTeacherActions = (slot) => {
    if (props.entityType === 'teacher') return [];

    return collectSlotActions(slot, 'преподаватель')
        .map(({ value, lesson }) => ({ teacher: value, lesson }));
};

const slotRoomActions = (slot) => {
    if (props.entityType === 'room') return [];

    return collectSlotActions(slot, 'аудитория')
        .map(({ value, lesson }) => ({ room: value, lesson }));
};

const lessonsCountLabel = (count) => {
    if (count % 10 === 1 && count % 100 !== 11) return 'занятие';
    if ([2, 3, 4].includes(count % 10) && ![12, 13, 14].includes(count % 100)) return 'занятия';
    return 'занятий';
};

const getDayOfWeek = (dateString) => formatRuWeekdayCapitalized(dateString, '');

const isDateAvailable = (dateObj) => {
    if (!Array.isArray(availableDates.value)) return false;
    const date = new Date(dateObj.year, dateObj.month, dateObj.day);
    return availableDates.value.some((available) => available.toDateString() === date.toDateString());
};

const cleanDiscipline = (discipline) => {
    if (!discipline) return { cleanedDiscipline: '', type: '', color: '' };

    const match = discipline.match(/^(лек|лаб|пр|экз|зач)\s*/i);
    let type = '';
    let color = '';

    if (match) {
        switch (match[1].toLowerCase()) {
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
                break;
        }
    }

    return {
        cleanedDiscipline: discipline.replace(/^(лек|лаб|пр.|экз|зач)\s*/i, ''),
        type,
        color,
    };
};

const popovers = ref([]);

const setPopoverRef = (el, index) => {
    popovers.value[index] = el;
};

const toggle = (index, event) => {
    popovers.value[index]?.toggle(event);
};

const openTeacher = (lesson) => {
    if (!lesson.кодПреподавателя) return;

    saveScheduleSelection({
        type: SCHEDULE_TYPE_TEACHER,
        id: lesson.кодПреподавателя,
        name: lesson.преподаватель,
        setAsLast: true,
    });
    router.push(`/schedule/teacher/${lesson.кодПреподавателя}`);
};

const openRoom = (lesson) => {
    if (!lesson.код) return;

    saveScheduleSelection({
        type: SCHEDULE_TYPE_ROOM,
        id: lesson.код,
        name: lesson.аудитория,
        setAsLast: true,
    });
    router.push(`/schedule/room/${lesson.код}`);
};

const openGroup = (lesson, groupName) => {
    const group = groupName || lesson.группа;
    const groupData = groupsStore.groups.find((item) => item.name === group?.trim());
    const id = groupData?.id || lesson.кодГруппы;

    if (!id) return;

    saveScheduleSelection({
        type: SCHEDULE_TYPE_GROUP,
        id,
        name: groupData?.name || group,
        setAsLast: true,
    });
    router.push(`/schedule/group/${id}`);
};

const fetchAvailableDates = async () => {
    if (!entityId.value) return;

    isLoading.value = true;

    try {
        const response = await axios.get('https://umu.sibadi.org/api/GetRaspDates', {
            params: { [entityConfig.paramKey]: entityId.value },
        });
        const data = response.data.data;

        minDate.value = data.minDate ? new Date(data.minDate) : null;
        maxDate.value = data.maxDate ? new Date(data.maxDate) : null;
        availableDates.value = (data.dates || []).map((date) => new Date(date));
        selectedDate.value = data.selDate ? new Date(data.selDate) : null;
        selectedDateRange.value = null;

        await fetchScheduleData();
    } catch (error) {
        console.error('Ошибка загрузки дат:', error);
        scheduleData.value = null;
        scheduleRasp.value = [];
        filteredScheduleData.value = [];
    } finally {
        isLoading.value = false;
    }
};

const fetchScheduleData = async () => {
    if (!entityId.value || !selectedDate.value) return;

    isLoading.value = true;

    try {
        const params = { [entityConfig.paramKey]: entityId.value };
        if (!showFullSchedule.value) {
            params.sdate = selectedDate.value.toISOString().split('T')[0];
        }

        const response = await axios.get('https://umu.sibadi.org/api/Rasp', { params });
        scheduleData.value = response.data.data.info;
        scheduleRasp.value = response.data.data.rasp || [];

        saveScheduleSelection({
            type: entityConfig.selectionType,
            id: entityId.value,
            name: entityName.value,
            setAsLast: true,
        });

        if (showFullSchedule.value) {
            const [start, end] = selectedDateRange.value || [];
            filteredScheduleData.value = start && end
                ? scheduleRasp.value.filter((lesson) => {
                    const entryDate = new Date(lesson.дата).setHours(0, 0, 0, 0);
                    return entryDate >= new Date(start).setHours(0, 0, 0, 0)
                        && entryDate <= new Date(end).setHours(0, 0, 0, 0);
                })
                : scheduleRasp.value;
        } else {
            const selected = new Date(selectedDate.value).setHours(0, 0, 0, 0);
            filteredScheduleData.value = scheduleRasp.value.filter((lesson) => (
                new Date(lesson.дата).setHours(0, 0, 0, 0) >= selected
            ));
        }
    } catch (error) {
        console.error('Ошибка загрузки расписания:', error);
        scheduleData.value = null;
        scheduleRasp.value = [];
        filteredScheduleData.value = [];
    } finally {
        isLoading.value = false;
    }
};

const toggleScheduleMode = () => {
    showFullSchedule.value = !showFullSchedule.value;

    if (showFullSchedule.value && (!selectedDateRange.value?.[0] || !selectedDateRange.value?.[1])) {
        selectedDateRange.value = minDate.value && maxDate.value
            ? [new Date(minDate.value), new Date(maxDate.value)]
            : null;
    }

    fetchScheduleData();
};

const showAllSchedule = () => {
    if (!showFullSchedule.value) showFullSchedule.value = true;
    if (!selectedDateRange.value?.[0] || !selectedDateRange.value?.[1]) {
        selectedDateRange.value = minDate.value && maxDate.value
            ? [new Date(minDate.value), new Date(maxDate.value)]
            : null;
    }
    fetchScheduleData();
};

const goBack = () => {
    if (window.history.length > 1) {
        router.back();
        return;
    }
    router.push('/schedule');
};

watch(entityName, (name) => {
    if (!name) return;
    localStorage.setItem(entityConfig.storageKey, name);
    document.title = `${name} - Расписание`;
});

watch(entityId, (newId, oldId) => {
    if (!newId || newId === oldId) return;
    searchQuery.value = '';
    showFullSchedule.value = false;
    selectedDateRange.value = null;
    scheduleData.value = null;
    scheduleRasp.value = [];
    filteredScheduleData.value = [];
    fetchAvailableDates();
});

onMounted(fetchAvailableDates);
</script>

<style scoped>
.schedule-details-page {
    max-width: 1120px;
    margin: 0 auto;
    padding: 1.25rem clamp(1rem, 3vw, 2rem) calc(2rem + var(--app-mobile-bottom-offset, 0px));
    color: var(--p-text-color);
}

.schedule-detail-hero {
    display: flex;
    flex-direction: column;
    gap: 1rem;
    padding: 1.25rem;
    border: 1px solid var(--p-grey-4);
    border-radius: 1.25rem;
    background:
        linear-gradient(135deg, color-mix(in srgb, var(--p-primary-color) 6%, transparent), transparent 52%),
        var(--p-bg-color-1);
}

.schedule-detail-topline {
    display: flex;
    align-items: center;
    gap: 0.9rem;
    flex-wrap: wrap;
}

.schedule-back-button {
    flex-shrink: 0;
}

.schedule-detail-heading {
    min-width: 0;
    flex: 1;
}

.schedule-detail-breadcrumb {
    display: flex;
    align-items: center;
    gap: 0.35rem;
    color: var(--p-text-muted-color, #64748b);
    font-size: 0.7rem;
    font-weight: 800;
    letter-spacing: 0.08em;
    text-transform: uppercase;
}

.schedule-detail-breadcrumb a {
    color: var(--p-primary-color);
    text-decoration: none;
}

.schedule-detail-breadcrumb a:hover {
    text-decoration: underline;
}

.schedule-detail-breadcrumb .pi {
    font-size: 0.6rem;
    opacity: 0.65;
}

.schedule-detail-title {
    margin: 0.15rem 0 0;
    overflow-wrap: anywhere;
    font-size: clamp(1.4rem, 3vw, 1.9rem);
    font-weight: 800;
    letter-spacing: -0.035em;
    line-height: 1.15;
}

.schedule-refresh {
    display: inline-flex;
    align-items: center;
    gap: 0.4rem;
    padding: 0.35rem 0.7rem;
    border: 1px solid var(--p-grey-4);
    border-radius: 999px;
    background: var(--p-bg-color-1);
    color: var(--p-text-muted-color, var(--p-grey-2));
    font-size: 0.75rem;
    white-space: nowrap;
}

.schedule-refresh .pi {
    color: var(--p-primary-color);
    font-size: 0.72rem;
}

.schedule-detail-meta {
    display: flex;
    flex-wrap: wrap;
    gap: 0.5rem;
}

.schedule-meta-chip {
    display: inline-flex;
    align-items: center;
    gap: 0.4rem;
    padding: 0.35rem 0.7rem;
    border: 1px solid color-mix(in srgb, var(--p-primary-color) 16%, transparent);
    border-radius: 999px;
    background: color-mix(in srgb, var(--p-primary-color) 8%, var(--p-bg-color-1));
    font-size: 0.78rem;
    font-weight: 600;
    line-height: 1.2;
}

.schedule-meta-chip .pi {
    color: var(--p-primary-color);
    font-size: 0.72rem;
}

.schedule-detail-controls {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto auto;
    gap: 0.75rem;
    align-items: center;
}

.schedule-search {
    width: 100%;
}

.schedule-search :deep(input) {
    width: 100%;
    border-radius: 0.8rem;
}

.schedule-date-control :deep(.p-datepicker) {
    width: 100%;
}

.schedule-date-control :deep(.p-datepicker-input) {
    border-radius: 0.8rem;
}

.schedule-mode-button {
    white-space: nowrap;
}

.schedule-days {
    display: flex;
    flex-direction: column;
    gap: 1.1rem;
    margin-top: 1.25rem;
}

.schedule-day {
    display: flex;
    flex-direction: column;
    gap: 0.7rem;
}

.schedule-day-heading {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 1rem;
    padding: 0.7rem 0.9rem;
    border: 1px solid color-mix(in srgb, var(--p-primary-color) 15%, var(--p-grey-4));
    border-radius: 0.95rem;
    background: color-mix(in srgb, var(--p-primary-color) 6%, var(--p-bg-color-1));
}

.schedule-day-copy {
    display: flex;
    align-items: baseline;
    gap: 0.55rem;
    min-width: 0;
    flex-wrap: wrap;
}

.schedule-day-copy strong {
    font-size: 0.95rem;
    font-weight: 800;
}

.schedule-day-copy span {
    color: var(--p-text-muted-color, var(--p-grey-2));
    font-size: 0.8rem;
}

.schedule-day-count {
    flex-shrink: 0;
    padding: 0.25rem 0.55rem;
    border-radius: 999px;
    background: color-mix(in srgb, var(--p-primary-color) 10%, transparent);
    color: var(--p-primary-color);
    font-size: 0.72rem;
    font-weight: 700;
}

.schedule-day-list {
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
}

.schedule-lesson-card {
    display: grid;
    grid-template-columns: 4.6rem minmax(0, 1fr);
    gap: 1rem;
    padding: 0.9rem 1rem;
    border: 1px solid var(--p-grey-4);
    border-left: 3px solid var(--lesson-accent, var(--p-primary-color));
    border-radius: 1rem;
    background: var(--p-bg-color-1);
    box-shadow: 0 6px 16px rgba(15, 23, 42, 0.04);
    transition: border-color 0.2s ease, box-shadow 0.2s ease, transform 0.2s ease;
}

.schedule-lesson-card:hover {
    border-color: color-mix(in srgb, var(--p-primary-color) 35%, var(--p-grey-4));
    border-left-color: var(--lesson-accent, var(--p-primary-color));
    box-shadow: 0 10px 24px rgba(15, 23, 42, 0.08);
    transform: translateY(-1px);
}

.schedule-lesson-time {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 0.15rem;
    font-variant-numeric: tabular-nums;
}

.schedule-lesson-number {
    display: grid;
    width: 1.55rem;
    height: 1.55rem;
    margin-bottom: 0.15rem;
    place-items: center;
    border-radius: 0.5rem;
    background: color-mix(in srgb, var(--lesson-accent, var(--p-primary-color)) 12%, transparent);
    color: var(--lesson-accent, var(--p-primary-color));
    font-size: 0.7rem;
    font-weight: 800;
}

.schedule-lesson-start {
    font-size: 0.95rem;
    font-weight: 800;
    line-height: 1.1;
}

.schedule-lesson-end {
    color: var(--p-text-muted-color, var(--p-grey-2));
    font-size: 0.72rem;
    line-height: 1.1;
}

.schedule-lesson-body {
    min-width: 0;
}

.schedule-lesson-heading {
    display: flex;
    align-items: flex-start;
    gap: 0.5rem;
}

.schedule-lesson-title {
    flex: 1;
    min-width: 0;
    margin: 0;
    font-size: 1.02rem;
    font-weight: 750;
    line-height: 1.35;
    overflow-wrap: anywhere;
}

.schedule-lesson-heading :deep(.p-button) {
    flex-shrink: 0;
    margin: -0.25rem -0.25rem 0 0;
}

.schedule-lesson-meta {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.35rem;
    margin-top: 0.45rem;
}

.schedule-lesson-type {
    padding: 0.18rem 0.5rem;
    border: 1px solid color-mix(in srgb, var(--lesson-accent, var(--p-primary-color)) 35%, transparent);
    border-radius: 999px;
    background: color-mix(in srgb, var(--lesson-accent, var(--p-primary-color)) 10%, transparent);
    color: var(--lesson-accent, var(--p-primary-color));
    font-size: 0.7rem;
    font-weight: 700;
}

.schedule-lesson-meta-item {
    display: inline-flex;
    align-items: center;
    gap: 0.3rem;
    max-width: 100%;
    color: var(--p-text-muted-color, var(--p-grey-2));
    font-size: 0.78rem;
    line-height: 1.25;
}

.schedule-lesson-meta-item .pi {
    flex-shrink: 0;
    color: var(--p-primary-color);
    font-size: 0.68rem;
}

.schedule-lesson-heading .schedule-lesson-type {
    flex-shrink: 0;
    margin-top: 0.05rem;
    white-space: nowrap;
}

.schedule-lesson-variants {
    display: flex;
    flex-direction: column;
    margin-top: 0.3rem;
}

.schedule-lesson-variant {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.35rem 0.5rem;
    padding: 0.32rem 0;
}

.schedule-lesson-variant + .schedule-lesson-variant {
    border-top: 1px dashed color-mix(in srgb, var(--lesson-accent, var(--p-primary-color)) 12%, var(--p-grey-4));
}

.schedule-subgroup-badge {
    padding: 0.12rem 0.4rem;
    border-radius: 999px;
    background: color-mix(in srgb, var(--lesson-accent, var(--p-primary-color)) 12%, transparent);
    color: var(--lesson-accent, var(--p-primary-color));
    font-size: 0.66rem;
    font-weight: 800;
    line-height: 1.3;
    white-space: nowrap;
}

.schedule-variant-title {
    font-size: 0.8rem;
    font-weight: 650;
    line-height: 1.25;
    overflow-wrap: anywhere;
}

.schedule-lesson-actions {
    display: grid;
    gap: 0.35rem;
    min-width: 13rem;
}

.schedule-details-empty {
    display: flex;
    min-height: 14rem;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 0.55rem;
    margin-top: 1.25rem;
    padding: 1.5rem;
    border: 1px dashed color-mix(in srgb, var(--p-primary-color) 25%, transparent);
    border-radius: 1.1rem;
    background: color-mix(in srgb, var(--p-primary-color) 4%, transparent);
    text-align: center;
}

.schedule-details-empty-icon {
    display: grid;
    width: 3rem;
    height: 3rem;
    margin-bottom: 0.2rem;
    place-items: center;
    border-radius: 1rem;
    background: color-mix(in srgb, var(--p-primary-color) 10%, transparent);
    color: var(--p-primary-color);
    font-size: 1.2rem;
}

.schedule-details-empty strong {
    font-size: 1rem;
}

.schedule-details-empty > span:not(.schedule-details-empty-icon) {
    max-width: 26rem;
    color: var(--p-text-muted-color, var(--p-grey-2));
    font-size: 0.85rem;
    line-height: 1.4;
}

.date-wrapper {
    display: flex;
    flex-direction: column;
    align-items: center;
}

.with-circle {
    position: relative;
}

@media (max-width: 860px) {
    .schedule-detail-controls {
        grid-template-columns: minmax(0, 1fr) auto;
    }

    .schedule-search {
        grid-column: 1 / -1;
    }
}

@media (max-width: 640px) {
    .schedule-details-page {
        padding: 0.85rem var(--app-page-padding-x, 1rem) calc(1rem + var(--app-mobile-bottom-offset, 0px));
    }

    .schedule-detail-hero {
        padding: 1rem;
        border-radius: 1rem;
    }

    .schedule-detail-topline {
        display: grid;
        grid-template-columns: auto minmax(0, 1fr);
        align-items: start;
        gap: 0.7rem 0.75rem;
    }

    .schedule-detail-heading {
        grid-column: 2;
    }

    .schedule-refresh,
    .schedule-detail-topline > :deep(.p-skeleton) {
        grid-column: 1 / -1;
        margin-left: 2.9rem;
        justify-self: start;
    }

    .schedule-detail-controls {
        grid-template-columns: 1fr;
    }

    .schedule-date-control,
    .schedule-mode-button {
        width: 100%;
    }

    .schedule-mode-button {
        justify-content: center;
    }

    .schedule-lesson-card {
        grid-template-columns: 3.7rem minmax(0, 1fr);
        gap: 0.7rem;
        padding: 0.8rem;
    }

    .schedule-day-heading {
        align-items: flex-start;
    }
}
</style>

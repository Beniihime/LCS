const SUBGROUP_PATTERNS = [
    /,\s*п\/г\s*(\d+)\s*$/i,
    /\s(\d+)\s*п\/г\s*$/i,
];

const emptyDiscipline = { baseDiscipline: '', subgroup: null };

export const parseDiscipline = (discipline) => {
    const value = String(discipline || '').trim();
    if (!value) return emptyDiscipline;

    for (const pattern of SUBGROUP_PATTERNS) {
        const match = value.match(pattern);
        if (match) {
            return {
                baseDiscipline: value.slice(0, match.index).trim(),
                subgroup: Number(match[1]),
            };
        }
    }

    return { baseDiscipline: value, subgroup: null };
};

const getSlotKey = (lesson) => {
    const number = lesson.номерЗанятия;
    if (number !== undefined && number !== null && number !== '') {
        return `${lesson.дата || ''}|${number}`;
    }
    return `${lesson.дата || ''}|${lesson.начало || ''}|${lesson.конец || ''}`;
};

const compareVariants = (first, second) => {
    const firstSubgroup = first.subgroup ?? Number.MAX_SAFE_INTEGER;
    const secondSubgroup = second.subgroup ?? Number.MAX_SAFE_INTEGER;
    if (firstSubgroup !== secondSubgroup) return firstSubgroup - secondSubgroup;
    return String(first.преподаватель || '').localeCompare(String(second.преподаватель || ''), 'ru');
};

/**
 * Собирает записи расписания в слоты «одна пара в одно время».
 * Параллельные занятия (обычно подгруппы с разными преподавателями)
 * попадают в один слот и дальше показываются одной карточкой.
 */
export const groupLessonsBySlot = (lessons = []) => {
    const slots = new Map();

    lessons.forEach((lesson) => {
        const key = getSlotKey(lesson);
        if (!slots.has(key)) slots.set(key, []);
        slots.get(key).push({ ...lesson, ...parseDiscipline(lesson.дисциплина) });
    });

    return [...slots.entries()].map(([key, items]) => {
        const variants = [...items].sort(compareVariants);
        const baseDisciplines = new Set(variants.map((item) => item.baseDiscipline));

        return {
            key,
            lesson: variants[0],
            lessons: variants,
            isCombined: variants.length > 1,
            sameDiscipline: baseDisciplines.size === 1,
            hasSubgroups: variants.every((item) => item.subgroup !== null),
        };
    });
};

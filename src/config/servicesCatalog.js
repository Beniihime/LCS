import { buildLibrarySystemItems } from '@/config/librarySystems.js';
import { getServiceStatus, SERVICE_STATUS } from '@/config/features.js';
import MaxLogo from '@/assets/logo/Max.svg';
import VkLogo from '@/assets/logo/vk.svg';
import RtLogo from '@/assets/logo/rt.svg';

const PUBLICATIONS_ITEM = {
    id: 'publications',
    name: 'Издания',
    path: '/publications',
    icon: 'pi pi-book',
    description: 'Научные и учебные издания университета.',
};

const applyServiceStatus = (item) => {
    const status = getServiceStatus(item.id);

    if (status === SERVICE_STATUS.HIDDEN) return null;

    const result = { ...item };

    if (item.children) {
        result.children = item.children.map(applyServiceStatus).filter(Boolean);
        // Контейнер без доступных пунктов не имеет смысла — скрываем его.
        if (result.children.length === 0) return null;
    }

    if (status === SERVICE_STATUS.PREVIEW) {
        result.badge = 'Скоро';
    } else if (status === SERVICE_STATUS.LOCKED) {
        result.badge = 'Скоро';
        result.disabled = true;
    }

    return result;
};

export function buildServicesCatalogItems({
    serviceItems = [],
    ticketsItems = [],
    idoItems = [],
    showTicketsMenu = false,
    hasUmuAccount = false,
    canReadPortfolio = false,
} = {}) {
    const items = serviceItems.filter((item) => !['schedule', 'faq'].includes(item.id));

    if (showTicketsMenu) {
        items.push({
            id: 'student-office',
            name: 'Студенческий офис',
            icon: 'pi pi-graduation-cap',
            description: 'Сервисы студенческого офиса.',
            children: [
                {
                    id: 'tickets',
                    name: 'Справки',
                    icon: 'pi pi-ticket',
                    children: ticketsItems,
                },
            ],
        });
    }

    items.push({ id: 'ido', name: 'ИДО', icon: 'pi pi-building-columns', children: idoItems });

    const portfolioChildren = [
        { id: 'electronic-record-book', name: 'Электронная зачётка', icon: 'pi pi-id-card', path: '/electronic-record-book', description: 'Успеваемость, оценки и академические результаты.' },
        { id: 'my-curriculum', name: 'Мой учебный план', icon: 'pi pi-list-check', path: '/my-curriculum', description: 'Дисциплины, модули и график обучения по программе.' },
        { id: 'portfolio-works', name: 'Учебные работы', icon: 'pi pi-folder-open', path: '/portfolio/works', description: 'Загрузка и хранение учебных работ по дисциплинам.' },
        { id: 'my-statistic', name: 'Статистика', icon: 'pi pi-chart-line', path: '/portfolio/statistics', description: 'Счета и баланс баллов по направлениям.' },
        { ...PUBLICATIONS_ITEM },
    ].filter((child) => {
        if (child.id === 'electronic-record-book') return hasUmuAccount;
        if (child.id === 'portfolio-works') return canReadPortfolio;
        return true;
    });

    if (portfolioChildren.length > 0) {
        items.push({
            id: 'portfolio',
            name: 'Портфолио',
            icon: 'pi pi-briefcase',
            description: 'Электронная зачетка, достижения и сертификаты в одном месте.',
            children: portfolioChildren,
        });
    }

    items.push({
        id: 'surveys',
        name: 'Опросы',
        icon: 'pi pi-clipboard',
        path: '/surveys',
        description: 'Опросы и анкетирование сотрудников и студентов.',
    });

    items.push({
        id: 'events',
        name: 'Мероприятия',
        icon: 'pi pi-calendar-plus',
        path: '/services/events',
        description: 'События, встречи и календарь мероприятий.',
    });

    items.push({
        id: 'employee',
        name: 'Сотруднику',
        icon: 'pi pi-user',
        description: 'Сервисы и материалы для сотрудников университета.',
        children: [{ ...PUBLICATIONS_ITEM }],
    });

    items.push({
        id: 'science',
        name: 'Наука',
        icon: 'pi pi-graduation-cap',
        description: 'Научная деятельность, публикации и исследования.',
        children: [{ ...PUBLICATIONS_ITEM }],
    });

    items.push({
        id: 'news',
        name: 'Новости',
        icon: 'pi pi-megaphone',
        path: '/news',
        description: 'Новостная лента, теги, реакции и закладки.',
    });

    return items.map(applyServiceStatus).filter(Boolean);
}

export function buildPlatformsCatalogItems({
    projectOfficeItems = [],
    umuSiriusItems = [],
    showProjectOfficeMenu = false,
    showUmuSiriusMenu = false,
    hasLibraryAccount = false,
    libraryBarcode = '',
    userLastName = '',
} = {}) {
    const items = [
        { id: 'portal', name: 'Портал', badge: 'Платформа', icon: 'pi pi-desktop', description: 'Учебный портал СибАДИ', path: 'https://portal.sibadi.org' },
        { id: 'conferences', name: 'Конференции', badge: 'Платформа', icon: 'pi pi-microphone', description: 'Участие в научных конференциях СибАДИ', path: 'https://conf.sibadi.org/confsibadi/' },
    ];

    if (showProjectOfficeMenu) {
        items.push({ id: 'project-office', name: 'Проектный офис', icon: 'pi pi-paperclip', children: projectOfficeItems });
    }

    items.push({ id: 'max-bot', name: 'Чат-бот MAX', badge: 'Платформа', icon: 'pi pi-globe', iconSrc: MaxLogo, description: 'Доступ к сервисам ЛК в мессенджере MAX', path: 'https://max.ru/sibadilk_bot' });

    const oficial_chanels = [
        { id: 'max-oficial-chanel', name: 'Канал СибАДИ в MAX', badge: 'Платформа', icon: 'pi pi-globe', iconSrc: MaxLogo, description: 'Официальный канал Федерального государственного бюджетного образовательного учреждения высшего образования «Сибирский государственный автомобильно-дорожный университет (СибАДИ)»', path: 'https://max.ru/id5502029210_biz' },
        { id: 'telegram-oficial-chanel', name: 'Канал СибАДИ в Telegram', badge: 'Платформа', icon: 'pi pi-telegram', description: 'Официальный канал Федерального государственного бюджетного образовательного учреждения высшего образования «Сибирский государственный автомобильно-дорожный университет (СибАДИ)»', path: 'https://t.me/sibadilife' },
        { id: 'vk-oficial-chanel', name: 'Сообщество СибАДИ в ВК', badge: 'Платформа', icon: 'pi pi-globe', iconSrc: VkLogo, description: 'Официальная страница Федерального государственного бюджетного образовательного учреждения высшего образования «Сибирский государственный автомобильно-дорожный университет (СибАДИ)»', path: 'https://vk.ru/sibadilife' },
        { id: 'rutube-oficial-chanel', name: 'Канал на Рутуб', badge: 'Платформа', icon: 'pi pi-globe', iconSrc: RtLogo, description: 'Официальный канал Сибирского государственного автомобильно-дорожного университета (СибАДИ)', path: 'https://rutube.ru/channel/23787619/' },
    ];

    items.push({
        id: 'chanels',
        name: 'Официальные каналы СибАДИ',
        badge: 'Платформа',
        icon: 'pi pi-share-alt',
        description: 'Ссылки на официальные каналы СибАДИ',
        children: oficial_chanels,
    });

    items.push({
        id: 'libraries',
        name: 'Библиотечные системы',
        badge: 'Платформа',
        icon: 'pi pi-folder',
        description: 'Электронные библиотеки и образовательные платформы',
        children: buildLibrarySystemItems({
            hasAccount: hasLibraryAccount,
            barcode: libraryBarcode,
            surname: userLastName,
        }),
    });

    if (showUmuSiriusMenu) {
        items.push({ id: 'umu-sirius', name: 'СибАДИ - Управление', icon: 'pi pi-briefcase', children: umuSiriusItems });
    }

    return items.map(applyServiceStatus).filter(Boolean);
}

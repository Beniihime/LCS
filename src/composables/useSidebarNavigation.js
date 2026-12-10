import { computed } from 'vue';
import { useAppNavigation } from '@/composables/useAppNavigation.js';
import { buildLibrarySystemItems } from '@/config/librarySystems.js';
import { PUBLIC_NAV_ITEMS } from '@/config/publicNavigation.js';
import MaxLogo from '@/assets/logo/Max.svg';
import VkLogo from '@/assets/logo/vk.svg';
import RtLogo from '@/assets/logo/rt.svg';

const withSection = (items, section) => (Array.isArray(items?.value)
    ? items.value.map((item) => ({ ...item, section }))
    : []);

export function useSidebarNavigation(isGuest) {
    const guest = computed(() => (
        typeof isGuest === 'function' ? isGuest() : Boolean(isGuest?.value ?? isGuest)
    ));

    const {
        hasPermission,
        topItems,
        serviceItems,
        adminItems,
        ticketsItems: visibleTicketsMenuItems,
        idoItems: visibleIdoMenuItems,
        umuSiriusItems: visibleUmuSiriusMenuItems,
        projectOfficeItems: visibleProjectOfficeMenuItems,
        showTicketsMenu,
        showIdoMenu,
        showUmuSiriusMenu,
        showProjectOfficeMenu,
        hasUmuAccount,
        hasLibraryAccount,
        libraryBarcode,
        userLastName,
    } = useAppNavigation();

    const primaryMenuItems = computed(() => (guest.value ? PUBLIC_NAV_ITEMS : topItems.value));

    const healthCheckItem = computed(() => adminItems.value.find((item) => item.id === 'health-checks'));
    const adminCatalogItems = computed(() => adminItems.value.filter((item) => item.id !== 'health-checks'));

    const directMenuItems = computed(() => [
        ...serviceItems.value.filter((item) => ['schedule', 'faq'].includes(item.id)),
        ...(healthCheckItem.value ? [healthCheckItem.value] : []),
    ]);

    const servicesCatalogItems = computed(() => {
        const items = serviceItems.value
            .filter((item) => !['schedule', 'faq', 'umu-sirius', 'project-office'].includes(item.id));

        items.push({
            id: 'events',
            name: 'Мероприятия',
            icon: 'pi pi-calendar-plus',
            path: '/services/events',
            description: 'События, встречи и календарь мероприятий.',
        });

        if (showTicketsMenu.value) {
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
                        children: visibleTicketsMenuItems.value,
                    },
                ],
            });
        }

        if (showIdoMenu.value) {
            items.push({ id: 'ido', name: 'ИДО', icon: 'pi pi-building-columns', children: visibleIdoMenuItems.value });
        }

        const portfolioChildren = [
            { id: 'electronic-record-book', name: 'Электронная зачётка', icon: 'pi pi-id-card', path: '/electronic-record-book', description: 'Успеваемость, оценки и академические результаты.' },
            { id: 'my-curriculum', name: 'Мой учебный план', icon: 'pi pi-list-check', path: '/my-curriculum', description: 'Дисциплины, модули и график обучения по программе.' },
            { id: 'portfolio-works', name: 'Учебные работы', icon: 'pi pi-folder-open', path: '/portfolio/works', description: 'Загрузка и хранение учебных работ по дисциплинам.' },
            { id: 'my-statistic', name: 'Статистика', icon: 'pi pi-chart-line', path: '/portfolio/statistics', description: 'Счета и баланс баллов по направлениям.' },
        ].filter((child) => {
            if (child.id === 'electronic-record-book') return hasUmuAccount.value;
            if (child.id === 'portfolio-works') return hasPermission('Portfolio', 'Read');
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
            id: 'news',
            name: 'Новости',
            icon: 'pi pi-megaphone',
            path: '/news',
            description: 'Новостная лента, теги, реакции и закладки.',
        });

        return items;
    });

    const platformsCatalogItems = computed(() => {
        const items = [];

        items.push({ id: 'portal', name: 'Портал', badge: 'Платформа', icon: 'pi pi-desktop', description: 'Учебный портал СибАДИ', path: 'https://portal.sibadi.org' });

        items.push({ id: 'conferences', name: 'Конференции', badge: 'Платформа', icon: 'pi pi-microphone', description: 'Участие в научных конференциях СибАДИ', path: 'https://conf.sibadi.org/confsibadi/' });

        if (showProjectOfficeMenu.value) {
            items.push({ id: 'project-office', name: 'Проектный офис', icon: 'pi pi-paperclip', children: visibleProjectOfficeMenuItems.value, badge: 'Скоро', disabled: true });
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
                hasAccount: hasLibraryAccount.value,
                barcode: libraryBarcode.value,
                surname: userLastName.value,
            }),
        });

        if (showUmuSiriusMenu.value) {
            items.push({ id: 'umu-sirius', name: 'СибАДИ - Управление', icon: 'pi pi-briefcase', children: visibleUmuSiriusMenuItems.value, badge: 'Скоро' });
        }

        return items;
    });

    const showServicesMenu = computed(() => (
        servicesCatalogItems.value.length > 0
        || platformsCatalogItems.value.length > 0
        || adminItems.value.length > 0
        || hasPermission('InfraManager', 'Read')
    ));

    const navigationSearchItems = computed(() => (guest.value
        ? PUBLIC_NAV_ITEMS.map((item) => ({ ...item, section: 'Публичные разделы' }))
        : [
            ...withSection(topItems, 'Основное'),
            ...withSection(serviceItems, 'Сервисы'),
            ...withSection(visibleTicketsMenuItems, 'Справки'),
            ...withSection(visibleIdoMenuItems, 'ИДО'),
            ...withSection(visibleUmuSiriusMenuItems, 'УМУ'),
            ...withSection(visibleProjectOfficeMenuItems, 'Проектный офис'),
            ...withSection(adminItems, 'Администрирование'),
        ]));

    return {
        primaryMenuItems,
        directMenuItems,
        servicesCatalogItems,
        platformsCatalogItems,
        adminCatalogItems,
        showServicesMenu,
        navigationSearchItems,
    };
}

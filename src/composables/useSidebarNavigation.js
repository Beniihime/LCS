import { computed } from 'vue';
import { useAppNavigation } from '@/composables/useAppNavigation.js';
import { PUBLIC_NAV_ITEMS } from '@/config/publicNavigation.js';
import { buildPlatformsCatalogItems, buildServicesCatalogItems } from '@/config/servicesCatalog.js';
import { isServiceEnabled } from '@/config/features.js';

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

    const servicesCatalogItems = computed(() => buildServicesCatalogItems({
        serviceItems: serviceItems.value,
        ticketsItems: visibleTicketsMenuItems.value,
        idoItems: visibleIdoMenuItems.value,
        showTicketsMenu: showTicketsMenu.value,
        hasUmuAccount: hasUmuAccount.value,
        canReadPortfolio: hasPermission('Portfolio', 'Read'),
    }));

    const platformsCatalogItems = computed(() => buildPlatformsCatalogItems({
        projectOfficeItems: visibleProjectOfficeMenuItems.value,
        umuSiriusItems: visibleUmuSiriusMenuItems.value,
        showProjectOfficeMenu: showProjectOfficeMenu.value,
        showUmuSiriusMenu: showUmuSiriusMenu.value,
        hasLibraryAccount: hasLibraryAccount.value,
        libraryBarcode: libraryBarcode.value,
        userLastName: userLastName.value,
    }));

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
            ...(isServiceEnabled('umu-sirius') ? withSection(visibleUmuSiriusMenuItems, 'УМУ') : []),
            ...(isServiceEnabled('project-office') ? withSection(visibleProjectOfficeMenuItems, 'Проектный офис') : []),
            ...withSection(adminItems, 'Администрирование'),
        ]));

    return {
        primaryMenuItems,
        directMenuItems,
        serviceItems,
        servicesCatalogItems,
        platformsCatalogItems,
        adminCatalogItems,
        showServicesMenu,
        navigationSearchItems,
    };
}

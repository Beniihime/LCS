export const LIBRARY_SYSTEM_ITEMS = [
    { id: 'scientific-library-website', name: 'Сайт научной библиотеки', badge: 'Платформа', icon: 'pi pi-book', description: 'Услуги и ресурсы, новости, структура, наукометрия', path: 'https://lib.sibadi.org/' },
    { id: 'electronic-catalog-scientific-library', name: 'Электронный каталог', badge: 'Платформа', icon: 'pi pi-book', description: 'Поиск книг, статей и периодических изданий', path: 'https://bek.sibadi.org/MegaPro/Web' },
    { id: 'lanbook', name: 'ЭБС Лань', badge: 'Платформа', icon: 'pi pi-book', description: 'Электронная библиотечная система Лань', path: 'https://e.lanbook.com/' },
    { id: 'urait', name: 'ЮРАЙТ', badge: 'Платформа', icon: 'pi pi-graduation-cap', description: 'Образовательная платформа ЮРАЙТ', path: 'https://urait.ru/' },
    { id: 'elibrary', name: 'eLIBRARY', badge: 'Платформа', icon: 'pi pi-database', description: 'Научная электронная библиотека eLIBRARY', path: 'https://www.elibrary.ru/defaultx.asp?', hidden: true },
];

const READER_ENTRY_URL = 'https://bek.sibadi.org/MegaPro/UserEntry';
const ELECTRONIC_CATALOG_ID = 'electronic-catalog-scientific-library';

export const buildReaderEntryUrl = (id, name) => (
    `${READER_ENTRY_URL}?Action=LogonReader&id=${encodeURIComponent(id ?? '')}&name=${encodeURIComponent(name ?? '')}`
);

export const buildLibrarySystemItems = ({ hasAccount = false, barcode = '', surname = '' } = {}) => {
    const items = LIBRARY_SYSTEM_ITEMS
        .filter((item) => !item.hidden)
        .map((item) => ({ ...item }));

    if (hasAccount && barcode && surname) {
        const catalog = items.find((item) => item.id === ELECTRONIC_CATALOG_ID);
        if (catalog) catalog.path = buildReaderEntryUrl(barcode, surname);
    }

    if (!hasAccount) return items;

    return [
        {
            id: 'library-card',
            name: 'Читательский билет',
            badge: 'Библиотека',
            icon: 'pi pi-id-card',
            description: 'Показать штрихкод читательского билета',
            footerLabel: 'Показать билет',
            footerIcon: 'pi pi-eye',
            action: 'library-card',
            barcode: String(barcode ?? ''),
        },
        ...items,
    ];
};

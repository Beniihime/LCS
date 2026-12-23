export const PublicationStatement = Object.freeze({
    Unspecified: 0,
    Draft: 1,
    Sended: 2,
    IncludedInThePackage: 3,
    ExcludedFromThePackageByTheHeadOfTheDepartment: 4,
    AtThePackageCheck: 5,
    ExcludedFromThePackageByTheReviewer: 6,
    AtTheSigningOfThePackage: 7,
});

export const PackageStatement = Object.freeze({
    Unspecified: 0,
    Open: 1,
    DepartmentReview: 2,
    UnderReview: 3,
    ReadyForSigning: 4,
    Signed: 5,
    Closed: 6,
});

export const FormatType = Object.freeze({
    Unspecified: 0,
    Paper: 1,
    Electronic: 2,
});

export const Month = Object.freeze({
    Unspecified: 0,
    January: 1,
    February: 2,
    March: 3,
    April: 4,
    May: 5,
    June: 6,
    July: 7,
    August: 8,
    September: 9,
    October: 10,
    November: 11,
    December: 12,
});

export const PUBLICATION_STATEMENT_OPTIONS = [
    { value: 0, label: 'Не указан', severity: 'secondary' },
    { value: 1, label: 'Черновик', severity: 'secondary' },
    { value: 2, label: 'Отправлена', severity: 'info' },
    { value: 3, label: 'Включена в пакет', severity: 'success' },
    { value: 4, label: 'Отклонена заведующим кафедрой', severity: 'danger' },
    { value: 5, label: 'На проверке пакета', severity: 'warn' },
    { value: 6, label: 'Отклонена рецензентом', severity: 'danger' },
    { value: 7, label: 'На подписании пакета', severity: 'info' },
];

export const PACKAGE_STATEMENT_OPTIONS = [
    { value: 0, label: 'Не указан', severity: 'secondary' },
    { value: 1, label: 'Открыт', severity: 'info' },
    { value: 2, label: 'Проверка кафедры', severity: 'warn' },
    { value: 3, label: 'На рецензии', severity: 'warn' },
    { value: 4, label: 'Готов к подписанию', severity: 'info' },
    { value: 5, label: 'Подписан', severity: 'success' },
    { value: 6, label: 'Закрыт', severity: 'contrast' },
];

export const FORMAT_TYPE_OPTIONS = [
    { value: 1, label: 'Бумажный', name: 'Paper' },
    { value: 2, label: 'Электронный', name: 'Electronic' },
];

export const MONTH_OPTIONS = [
    { value: 1, label: 'Январь' },
    { value: 2, label: 'Февраль' },
    { value: 3, label: 'Март' },
    { value: 4, label: 'Апрель' },
    { value: 5, label: 'Май' },
    { value: 6, label: 'Июнь' },
    { value: 7, label: 'Июль' },
    { value: 8, label: 'Август' },
    { value: 9, label: 'Сентябрь' },
    { value: 10, label: 'Октябрь' },
    { value: 11, label: 'Ноябрь' },
    { value: 12, label: 'Декабрь' },
];

const findOption = (options, value) => options.find((option) => Number(option.value) === Number(value));

export const getPublicationStatementMeta = (value) => (
    findOption(PUBLICATION_STATEMENT_OPTIONS, value)
    || { value: Number(value) || 0, label: 'Неизвестный статус', severity: 'secondary' }
);

export const getPackageStatementMeta = (value) => (
    findOption(PACKAGE_STATEMENT_OPTIONS, value)
    || { value: Number(value) || 0, label: 'Неизвестный статус', severity: 'secondary' }
);

export const getFormatTypeMeta = (value) => (
    FORMAT_TYPE_OPTIONS.find((option) => Number(option.value) === Number(value))
    || { value: Number(value) || 0, label: 'Не указан', name: 'Unspecified' }
);

export const getMonthLabel = (value) => (
    MONTH_OPTIONS.find((option) => Number(option.value) === Number(value))?.label || '—'
);

export const isPublicationAuthor = (publication, userId) => {
    if (!publication || !userId) return false;

    return (publication.authors || []).some((author) => (
        author.userId === userId || author.user?.id === userId
    ));
};

export const getAuthorDisplayName = (author) => {
    if (!author) return 'Неизвестный автор';

    if (author.user) {
        return [
            author.user.lastName,
            author.user.firstName,
            author.user.middleName,
        ].filter(Boolean).join(' ') || 'Без имени';
    }

    if (author.externalAuthor) {
        return [
            author.externalAuthor.lastName,
            author.externalAuthor.firstName,
            author.externalAuthor.middleName,
        ].filter(Boolean).join(' ') || 'Внешний автор';
    }

    return 'Без имени';
};

/**
 * Допустимые переходы статуса публикации для текущего пользователя.
 * Принадлежность к кафедре проверяет backend — здесь только права и статус.
 */
export const getAllowedPublicationTransitions = (publication, {
    canAuthorUpdate = false,
    canHeadUpdate = false,
    isAuthor = false,
} = {}) => {
    if (!publication) return [];

    const statement = Number(publication.statement);
    const targets = [];

    if (canAuthorUpdate && isAuthor) {
        if (statement === PublicationStatement.Draft) targets.push(PublicationStatement.Sended);
        if (statement === PublicationStatement.Sended) targets.push(PublicationStatement.Draft);
    }

    if (canHeadUpdate) {
        if (statement === PublicationStatement.Sended) {
            targets.push(
                PublicationStatement.IncludedInThePackage,
                PublicationStatement.ExcludedFromThePackageByTheHeadOfTheDepartment,
            );
        }

        if (
            statement === PublicationStatement.IncludedInThePackage
            || statement === PublicationStatement.ExcludedFromThePackageByTheHeadOfTheDepartment
        ) {
            targets.push(PublicationStatement.Sended);
        }
    }

    return [...new Set(targets)];
};

export const getTransitionButtonLabel = (currentStatement, targetStatement) => {
    const target = Number(targetStatement);

    if (target === PublicationStatement.Draft) return 'Вернуть в черновик';
    if (target === PublicationStatement.Sended) {
        return Number(currentStatement) === PublicationStatement.Draft
            ? 'Отправить'
            : 'Вернуть на доработку';
    }
    if (target === PublicationStatement.IncludedInThePackage) return 'Включить в пакет';
    if (target === PublicationStatement.ExcludedFromThePackageByTheHeadOfTheDepartment) {
        return 'Исключить из пакета';
    }

    return getPublicationStatementMeta(target).label;
};

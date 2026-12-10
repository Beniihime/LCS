// Утилиты для работы с сезонами

/**
    * Получает текущий сезон на основе месяца
    * @returns {string} - Название сезона
*/
export const getCurrentSeason = () => {
    const month = new Date().getMonth() + 1; // Месяцы от 1 до 12
    
    if (month >= 12 || month <= 2) return 'winter';    // Декабрь, Январь, Февраль
    if (month >= 3 && month <= 5) return 'spring';     // Март, Апрель, Май
    if (month >= 6 && month <= 8) return 'summer';     // Июнь, Июль, Август
    if (month >= 9 && month <= 11) return 'autumn';    // Сентябрь, Октябрь, Ноябрь
    
    return 'winter'; // На всякий случай
};

/**
    * Получает название сезона на русском
    * @param {string} season - Код сезона
    * @returns {string} - Русское название
*/
export const getSeasonName = (season) => {
    const names = {
        'winter': 'Зима',
        'spring': 'Весна',
        'summer': 'Лето',
        'autumn': 'Осень'
    };
    return names[season] || 'Зима';
};

/**
    * Получает путь к иконке сезона
    * @param {string} season - Код сезона
    * @returns {string} - Путь к иконке
*/
export const getSeasonIcon = (season) => {
    const icons = {
        'winter': 'pi pi-snowflake',
        'spring': 'pi pi-leaf',
        'summer': 'pi pi-sun',
        'autumn': 'pi pi-cloud'
    };
    return icons[season] || 'pi pi-question-circle';
};

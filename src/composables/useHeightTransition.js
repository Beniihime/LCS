const clearInlineHeight = (element) => {
    element.style.height = '';
};

export function useHeightTransition() {
    const onBeforeEnter = (element) => {
        element.style.height = '0px';
    };

    const onEnter = (element) => {
        const targetHeight = element.scrollHeight;
        element.style.height = '0px';
        void element.offsetHeight;
        element.style.height = `${targetHeight}px`;
    };

    const onAfterEnter = (element) => {
        clearInlineHeight(element);
    };

    const onLeave = (element) => {
        element.style.height = `${element.scrollHeight}px`;
        void element.offsetHeight;
        element.style.height = '0px';
    };

    const onAfterLeave = (element) => {
        clearInlineHeight(element);
    };

    return {
        onBeforeEnter,
        onEnter,
        onAfterEnter,
        onLeave,
        onAfterLeave,
    };
}

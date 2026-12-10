const SNAPSHOT_CLONE_ATTRIBUTE = 'data-panel-snapshot-clone';

let html2canvasPromise = null;

const loadHtml2Canvas = () => {
    if (!html2canvasPromise) {
        html2canvasPromise = import('html2canvas')
            .then(({ default: html2canvas }) => html2canvas)
            .catch((error) => {
                // Сбрасываем кэш, чтобы следующая попытка снова загрузила модуль.
                html2canvasPromise = null;
                throw error;
            });
    }

    return html2canvasPromise;
};

const nextFrame = () => new Promise((resolve) => {
    window.requestAnimationFrame(resolve);
});

export const splitBoxShadowLayers = (value = '') => {
    const layers = [];
    let depth = 0;
    let start = 0;

    for (let i = 0; i < value.length; i++) {
        const char = value[i];

        if (char === '(') {
            depth++;
        } else if (char === ')') {
            depth--;
        } else if (char === ',' && depth === 0) {
            const layer = value.slice(start, i).trim();

            if (layer) layers.push(layer);

            start = i + 1;
        }
    }

    const lastLayer = value.slice(start).trim();

    if (lastLayer) layers.push(lastLayer);

    return layers;
};

export const getPanelShadowState = (panel) => {
    const shadow = window.getComputedStyle(panel).boxShadow;
    const transparent = splitBoxShadowLayers(shadow)
        .map((layer) => {
            // Внутренние тени (подсветка сверху) не должны исчезать при анимации.
            if (/\binset\b/i.test(layer)) {
                return layer;
            }

            // Прозрачными делаем только внешние слои.
            return layer.replace(/rgba?\([^)]*\)/gi, 'rgba(0, 0, 0, 0)');
        })
        .join(', ');

    return { shadow, transparent };
};

const copySnapshotStyles = (source, clone) => {
    const computedStyles = window.getComputedStyle(source);

    for (let i = 0; i < computedStyles.length; i++) {
        const property = computedStyles.item(i);
        const value = computedStyles.getPropertyValue(property);

        if (!value) continue;

        clone.style.setProperty(
            property,
            value,
            computedStyles.getPropertyPriority(property)
        );
    }

    // getComputedStyle не всегда перечисляет custom properties, а они могут
    // использоваться дочерними элементами через var().
    const inlineStyles = source.style;

    for (let i = 0; i < inlineStyles.length; i++) {
        const property = inlineStyles.item(i);

        if (!property.startsWith('--')) continue;

        clone.style.setProperty(
            property,
            inlineStyles.getPropertyValue(property),
            inlineStyles.getPropertyPriority(property)
        );
    }

    const sourceChildren = source.children;
    const cloneChildren = clone.children;

    for (let i = 0; i < sourceChildren.length; i++) {
        const cloneChild = cloneChildren[i];

        if (cloneChild) {
            copySnapshotStyles(sourceChildren[i], cloneChild);
        }
    }
};

const getInsetHighlightColor = (boxShadow) => {
    const insetLayer = splitBoxShadowLayers(boxShadow)
        .find((layer) => /\binset\b/i.test(layer));

    if (!insetLayer) return null;

    const color = insetLayer.match(/rgba?\([^)]*\)|#[\da-f]{3,8}/i);

    return color ? color[0] : null;
};

const applySnapshotShadow = (clone, source) => {
    const computed = window.getComputedStyle(source);
    const highlightColor = getInsetHighlightColor(computed.boxShadow);

    // html2canvas рисует inset-тень по всему периметру скруглённой панели.
    // Поэтому внешние тени не нужны (они за пределами снимка), а верхнюю
    // подсветку рисуем отдельным градиентом внутри рамки.
    clone.style.boxShadow = 'none';

    if (!highlightColor) return;

    const backgroundImage = clone.style.backgroundImage;
    const highlightLayer = `linear-gradient(to bottom, ${highlightColor} 0, ${highlightColor} 1px, rgba(0, 0, 0, 0) 1px)`;

    clone.style.backgroundImage = backgroundImage && backgroundImage !== 'none'
        ? `${highlightLayer}, ${backgroundImage}`
        : highlightLayer;
    clone.style.backgroundOrigin = 'padding-box';
    clone.style.backgroundClip = 'padding-box';
};

const parseInsetShadowLayer = (layer) => {
    if (!/\binset\b/i.test(layer)) return null;

    const withoutInset = layer.replace(/\binset\b/gi, '').trim();
    const color = withoutInset.match(/rgba?\([^)]*\)|#[\da-f]{3,8}/i)?.[0];

    if (!color) return null;

    const lengths = [...withoutInset.matchAll(/(-?[\d.]+)px/g)]
        .map((match) => Number.parseFloat(match[1]));

    if (lengths.length < 2) return null;

    const [x = 0, y = 0, blur = 0, spread = 0] = lengths;

    return { x, y, blur, spread, color };
};

const insetShadowGradient = ({ x, y, blur, spread, color }) => {
    // Однородное кольцо (0 0 0 Npx) html2canvas рисует корректно.
    if (blur !== 0 || spread !== 0) return null;

    if (x === 0 && y > 0) {
        return `linear-gradient(to bottom, ${color} 0, ${color} ${y}px, rgba(0, 0, 0, 0) ${y}px)`;
    }

    if (x === 0 && y < 0) {
        return `linear-gradient(to top, ${color} 0, ${color} ${-y}px, rgba(0, 0, 0, 0) ${-y}px)`;
    }

    if (y === 0 && x > 0) {
        return `linear-gradient(to right, ${color} 0, ${color} ${x}px, rgba(0, 0, 0, 0) ${x}px)`;
    }

    if (y === 0 && x < 0) {
        return `linear-gradient(to left, ${color} 0, ${color} ${-x}px, rgba(0, 0, 0, 0) ${-x}px)`;
    }

    return null;
};

// html2canvas рисует внешние тени поверх содержимого панели. На полупрозрачных
// карточках это даёт серые полосы и грязные края, поэтому в снимке оставляем
// только внутренние подсветки.
const removeSnapshotOuterShadows = (root) => {
    root.querySelectorAll('*').forEach((element) => {
        const shadow = element.style.boxShadow;

        if (!shadow || shadow === 'none') return;

        const insetLayers = splitBoxShadowLayers(shadow)
            .filter((layer) => /\binset\b/i.test(layer));

        element.style.boxShadow = insetLayers.length
            ? insetLayers.join(', ')
            : 'none';
    });
};

const applySnapshotInsetShadows = (clone) => {
    clone.querySelectorAll('*').forEach((element) => {
        const shadow = element.style.boxShadow;

        if (!shadow || shadow === 'none') return;

        const remainingLayers = [];
        const gradients = [];

        splitBoxShadowLayers(shadow).forEach((layer) => {
            const inset = parseInsetShadowLayer(layer);

            if (!inset) {
                remainingLayers.push(layer);
                return;
            }

            const gradient = insetShadowGradient(inset);

            if (gradient) {
                gradients.push(gradient);
            } else {
                // Кольца и сложные inset-тени оставляем html2canvas.
                remainingLayers.push(layer);
            }
        });

        if (!gradients.length) return;

        element.style.boxShadow = remainingLayers.length
            ? remainingLayers.join(', ')
            : 'none';

        const backgroundImage = element.style.backgroundImage;

        element.style.backgroundImage = [
            ...gradients,
            backgroundImage && backgroundImage !== 'none' ? backgroundImage : null,
        ].filter(Boolean).join(', ');
        element.style.backgroundOrigin = 'border-box';
        element.style.backgroundClip = 'border-box';
    });
};

const wrapSnapshotPlaceholderText = (root) => {
    root.querySelectorAll('.global-search-placeholder').forEach((placeholder) => {
        const text = placeholder.textContent;

        if (!text) return;

        const inner = document.createElement('span');
        inner.textContent = text;
        inner.style.display = 'block';
        // html2canvas рисует текст плейсхолдера на 1px ниже, чем браузер.
        inner.style.position = 'relative';
        inner.style.top = '-1px';
        placeholder.textContent = '';
        placeholder.appendChild(inner);
    });
};

const mirrorInputText = (source, input, root) => {
    if (!source.value) return;

    const computed = window.getComputedStyle(source);
    const rootRect = root.getBoundingClientRect();
    const inputRect = input.getBoundingClientRect();
    const paddingLeft = Number.parseFloat(computed.paddingLeft) || 0;
    const paddingRight = Number.parseFloat(computed.paddingRight) || 0;
    const mirror = document.createElement('span');
    const text = document.createElement('span');

    text.textContent = source.value;
    text.style.display = 'block';
    text.style.transform = `translateX(${-source.scrollLeft}px)`;
    mirror.appendChild(text);

    Object.assign(mirror.style, {
        position: 'absolute',
        left: `${inputRect.left - rootRect.left - root.clientLeft + paddingLeft}px`,
        top: `${inputRect.top - rootRect.top - root.clientTop}px`,
        width: `${Math.max(0, inputRect.width - paddingLeft - paddingRight)}px`,
        height: `${inputRect.height}px`,
        display: 'flex',
        alignItems: 'center',
        overflow: 'hidden',
        fontFamily: computed.fontFamily,
        fontSize: computed.fontSize,
        fontWeight: computed.fontWeight,
        fontStyle: computed.fontStyle,
        fontVariant: computed.fontVariant,
        letterSpacing: computed.letterSpacing,
        lineHeight: computed.lineHeight,
        color: computed.color,
        whiteSpace: 'pre',
        pointerEvents: 'none',
    });

    input.style.color = 'transparent';
    input.style.setProperty('-webkit-text-fill-color', 'transparent');
    root.appendChild(mirror);
};

export const preloadPanelSnapshotFonts = () => document.fonts?.ready ?? Promise.resolve();

// Прогреваем то, что нужно для первого снимка: шрифты и html2canvas.
// Иначе первый вылет genie ждёт загрузку модуля прямо перед анимацией.
export const preloadPanelSnapshot = () => Promise.allSettled([
    preloadPanelSnapshotFonts(),
    loadHtml2Canvas(),
]);

// Фон холста должен быть непрозрачным, иначе genie даёт тёмную кайму на углах.
// Но панель скруглённая, поэтому после заливки возвращаем углам прозрачность.
const roundSnapshotCorners = (source, radius) => {
    const width = source.width;
    const height = source.height;
    const r = Math.min(Math.max(radius, 0), width / 2, height / 2);

    if (!r) return source;

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;

    const context = canvas.getContext('2d');

    if (!context) return source;

    context.beginPath();
    context.moveTo(r, 0);
    context.lineTo(width - r, 0);
    context.arcTo(width, 0, width, r, r);
    context.lineTo(width, height - r);
    context.arcTo(width, height, width - r, height, r);
    context.lineTo(r, height);
    context.arcTo(0, height, 0, height - r, r);
    context.lineTo(0, r);
    context.arcTo(0, 0, r, 0, r);
    context.closePath();
    context.clip();
    context.drawImage(source, 0, 0);

    return canvas;
};

export const capturePanelSnapshot = async (target, options = {}) => {
    await preloadPanelSnapshotFonts();

    const rect = target.getBoundingClientRect();
    const width = Math.max(1, Math.round(rect.width));
    const height = Math.max(1, Math.round(rect.height));
    const clone = target.cloneNode(true);

    clone.setAttribute(SNAPSHOT_CLONE_ATTRIBUTE, '');
    copySnapshotStyles(target, clone);
    applySnapshotShadow(clone, target);
    removeSnapshotOuterShadows(clone);
    applySnapshotInsetShadows(clone);

    // html2canvas не умеет backdrop-filter. Если панель полупрозрачная,
    // без непрозрачной подложки снапшот выглядит прозрачнее живой панели.
    if (options.backgroundColor) {
        clone.style.backgroundColor = options.backgroundColor;
    }

    Object.assign(clone.style, {
        position: 'fixed',
        left: '0',
        top: '0',
        width: `${width}px`,
        height: `${height}px`,
        margin: '0',
        transform: 'none',
        transition: 'none',
        animation: 'none',
        pointerEvents: 'none',
        zIndex: '-1',
        opacity: '0',
    });
    clone.style.setProperty('visibility', 'visible', 'important');
    clone.style.setProperty('opacity', '0', 'important');

    const sourceInputs = target.querySelectorAll('input');
    const cloneInputs = clone.querySelectorAll('input');

    try {
        document.body.appendChild(clone);

        cloneInputs.forEach((input, index) => {
            const source = sourceInputs[index];
            if (!source) return;

            input.value = source.value;
            mirrorInputText(source, input, clone);
        });

        wrapSnapshotPlaceholderText(clone);

        // Даём браузеру пересчитать layout клона и дождаться применения шрифтов.
        await nextFrame();
        await nextFrame();

        let html2canvas;

        try {
            html2canvas = await loadHtml2Canvas();
        } catch (error) {
            const snapshotError = new Error('Panel snapshot capture failed', { cause: error });
            snapshotError.code = 'PANEL_SNAPSHOT_FAILED';
            throw snapshotError;
        }

        try {
            const snapshot = await html2canvas(clone, {
                // Заливаем весь холст, а не только скруглённую панель: иначе
                // прозрачные углы при фильтрации текстуры в genie дают тёмную кайму.
                backgroundColor: options.backgroundColor ?? null,
                scale: Math.min(window.devicePixelRatio || 1, 2),
                logging: false,
                useCORS: true,
                width,
                height,
                windowWidth: window.innerWidth,
                windowHeight: window.innerHeight,
                scrollX: 0,
                scrollY: 0,
                onclone: (clonedDocument) => {
                    const snapshotClone = clonedDocument.querySelector(
                        `[${SNAPSHOT_CLONE_ATTRIBUTE}]`
                    );

                    if (snapshotClone) {
                        snapshotClone.style.setProperty(
                            'opacity',
                            '1',
                            'important'
                        );

                        snapshotClone.style.setProperty(
                            'visibility',
                            'visible',
                            'important'
                        );
                    }

                    clonedDocument.querySelectorAll('*').forEach((element) => {
                        element.style.setProperty(
                            'backdrop-filter',
                            'none',
                            'important'
                        );

                        element.style.setProperty(
                            '-webkit-backdrop-filter',
                            'none',
                            'important'
                        );
                    });
                },
            });

            if (!options.backgroundColor) return snapshot;

            const radius = parseFloat(getComputedStyle(target).borderTopLeftRadius) || 0;
            const rect = target.getBoundingClientRect();
            const scale = snapshot.width / Math.max(1, rect.width);

            return roundSnapshotCorners(snapshot, radius * scale);
        } catch (error) {
            const snapshotError = new Error('Panel snapshot capture failed', { cause: error });
            snapshotError.code = 'PANEL_SNAPSHOT_FAILED';
            throw snapshotError;
        }
    } finally {
        clone.remove();
    }
};

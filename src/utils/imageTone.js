const SAMPLE_SIZE = 32;
const cache = new Map();

const toLinear = (channel) => {
    const value = channel / 255;
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
};

const relativeLuminance = (red, green, blue) => (
    0.2126 * toLinear(red)
    + 0.7152 * toLinear(green)
    + 0.0722 * toLinear(blue)
);

const loadImage = (url) => new Promise((resolve, reject) => {
    const image = new Image();
    if (!/^(data:|blob:)/i.test(url)) image.crossOrigin = 'anonymous';
    image.decoding = 'async';
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error('image load failed'));
    image.src = url;
});

const analyzeTone = async (url) => {
    const image = await loadImage(url);
    const canvas = document.createElement('canvas');
    canvas.width = SAMPLE_SIZE;
    canvas.height = SAMPLE_SIZE;

    const context = canvas.getContext('2d', { willReadFrequently: true });
    if (!context) return null;

    const sourceY = Math.floor(image.naturalHeight * 0.35);
    const sourceHeight = Math.max(image.naturalHeight - sourceY, 1);

    context.drawImage(
        image,
        0,
        sourceY,
        image.naturalWidth,
        sourceHeight,
        0,
        0,
        SAMPLE_SIZE,
        SAMPLE_SIZE,
    );

    const { data } = context.getImageData(0, 0, SAMPLE_SIZE, SAMPLE_SIZE);
    let luminanceSum = 0;
    let pixelCount = 0;

    for (let index = 0; index < data.length; index += 4) {
        const alpha = data[index + 3] / 255;
        if (alpha < 0.5) continue;

        const red = data[index] * alpha + 255 * (1 - alpha);
        const green = data[index + 1] * alpha + 255 * (1 - alpha);
        const blue = data[index + 2] * alpha + 255 * (1 - alpha);

        luminanceSum += relativeLuminance(red, green, blue);
        pixelCount += 1;
    }

    if (!pixelCount) return null;

    return luminanceSum / pixelCount > 0.42 ? 'light' : 'dark';
};

export const getImageTone = (url) => {
    if (!url) return Promise.resolve('light');

    if (!cache.has(url)) {
        cache.set(url, analyzeTone(url).catch(() => null));
    }

    return cache.get(url);
};

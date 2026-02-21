
import { ImageFile } from '../types';

// Helper function to load an image from a data URL
const loadImage = (url: string): Promise<HTMLImageElement> => {
    return new Promise((resolve, reject) => {
        const img = new Image();
        img.onload = () => resolve(img);
        img.onerror = (err) => reject(err);
        // This is necessary for cross-origin images on a canvas
        img.crossOrigin = 'anonymous';
        img.src = url;
    });
};

export const rotateImage = async (imageFile: ImageFile, angleDegrees: number): Promise<ImageFile> => {
    const image = await loadImage(imageFile.dataUrl);
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Could not get canvas context');

    const angleRad = angleDegrees * (Math.PI / 180);
    const cos = Math.cos(angleRad);
    const sin = Math.sin(angleRad);

    // Calculate the new canvas dimensions to fit the rotated image
    const newWidth = Math.abs(image.width * cos) + Math.abs(image.height * sin);
    const newHeight = Math.abs(image.width * sin) + Math.abs(image.height * cos);

    canvas.width = newWidth;
    canvas.height = newHeight;

    // Translate context to the center to rotate around the center
    ctx.translate(newWidth / 2, newHeight / 2);
    ctx.rotate(angleRad);
    ctx.drawImage(image, -image.width / 2, -image.height / 2);

    const newDataUrl = canvas.toDataURL(imageFile.mimeType);
    const newBase64 = newDataUrl.split(',')[1];

    return {
        dataUrl: newDataUrl,
        mimeType: imageFile.mimeType,
        base64: newBase64,
    };
};

export const createShareableImage = async (before: ImageFile, after: ImageFile): Promise<File | null> => {
    try {
        const [beforeImg, afterImg] = await Promise.all([loadImage(before.dataUrl), loadImage(after.dataUrl)]);

        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        if (!ctx) return null;

        // --- Dimensions (Vertical Layout for Mobile) ---
        const targetWidth = 1080;
        const padding = 40;
        const headerHeight = 120;
        const footerHeight = 100;
        const labelHeight = 60;

        const beforeAspectRatio = beforeImg.naturalHeight / beforeImg.naturalWidth;
        const afterAspectRatio = afterImg.naturalHeight / afterImg.naturalWidth;

        const imgWidth = targetWidth - (padding * 2);
        const beforeHeight = imgWidth * beforeAspectRatio;
        const afterHeight = imgWidth * afterAspectRatio;

        canvas.width = targetWidth;
        canvas.height = headerHeight + beforeHeight + afterHeight + (padding * 3) + (labelHeight * 2) + footerHeight;

        // --- Drawing ---
        ctx.fillStyle = '#0f172a'; // slate-900
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        // Header
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 48px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('Simulación de Sonrisa', canvas.width / 2, headerHeight / 2 + 20);

        // Before Section
        let currentY = headerHeight;
        ctx.fillStyle = '#94a3b8'; // slate-400
        ctx.font = 'bold 32px sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText('ANTES', padding, currentY + 30);
        currentY += labelHeight;

        ctx.save();
        ctx.beginPath();
        ctx.roundRect(padding, currentY, imgWidth, beforeHeight, 32);
        ctx.clip();
        ctx.drawImage(beforeImg, padding, currentY, imgWidth, beforeHeight);
        ctx.restore();
        currentY += beforeHeight + padding;

        // After Section
        ctx.fillStyle = '#5eead4'; // teal-300
        ctx.fillText('DESPUÉS', padding, currentY + 30);
        currentY += labelHeight;

        ctx.save();
        ctx.beginPath();
        ctx.roundRect(padding, currentY, imgWidth, afterHeight, 32);
        ctx.clip();
        ctx.drawImage(afterImg, padding, currentY, imgWidth, afterHeight);
        ctx.restore();
        currentY += afterHeight + padding;

        // Footer / Watermark
        ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
        ctx.font = 'bold 36px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('AM Estética Dental', canvas.width / 2, canvas.height - footerHeight / 2);
        
        // --- Convert to File ---
        return new Promise((resolve) => {
            canvas.toBlob((blob) => {
                if (!blob) {
                    resolve(null);
                    return;
                }
                const file = new File([blob], 'sonrisa-antes-despues.png', { type: 'image/png' });
                resolve(file);
            }, 'image/png', 0.95);
        });

    } catch (error) {
        console.error("Failed to create shareable image", error);
        return null;
    }
};

export const createDownloadableImage = async (before: ImageFile, after: ImageFile): Promise<string | null> => {
    const file = await createShareableImage(before, after);
    if (!file) return null;
    return new Promise((resolve) => {
        const reader = new FileReader();
        reader.onloadend = () => resolve(reader.result as string);
        reader.readAsDataURL(file);
    });
};

/**
 * Creates a short video showing a swipe transition from Before to After.
 */
export const createSwipeVideo = async (before: ImageFile, after: ImageFile): Promise<Blob | null> => {
    try {
        const [beforeImg, afterImg] = await Promise.all([loadImage(before.dataUrl), loadImage(after.dataUrl)]);
        
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        if (!ctx) return null;

        // Use a standard vertical video resolution (e.g., 720x1280)
        const width = 720;
        const height = 1280;
        canvas.width = width;
        canvas.height = height;

        const stream = canvas.captureStream(30); // 30 FPS
        const recorder = new MediaRecorder(stream, { mimeType: 'video/webm' });
        const chunks: Blob[] = [];

        recorder.ondataavailable = (e) => chunks.push(e.data);
        
        return new Promise((resolve) => {
            recorder.onstop = () => {
                const blob = new Blob(chunks, { type: 'video/webm' });
                resolve(blob);
            };

            recorder.start();

            let startTime: number | null = null;
            const duration = 3000; // 3 seconds

            const animate = (time: number) => {
                if (!startTime) startTime = time;
                const elapsed = time - startTime;
                const progress = Math.min(elapsed / duration, 1);

                // Draw Background
                ctx.fillStyle = '#0f172a';
                ctx.fillRect(0, 0, width, height);

                // Calculate image sizing to cover the canvas
                const imgAspect = beforeImg.naturalWidth / beforeImg.naturalHeight;
                const canvasAspect = width / height;
                let drawW, drawH, drawX, drawY;

                if (imgAspect > canvasAspect) {
                    drawH = height;
                    drawW = height * imgAspect;
                    drawX = (width - drawW) / 2;
                    drawY = 0;
                } else {
                    drawW = width;
                    drawH = width / imgAspect;
                    drawX = 0;
                    drawY = (height - drawH) / 2;
                }

                // Draw Before Image
                ctx.drawImage(beforeImg, drawX, drawY, drawW, drawH);

                // Draw After Image with Swipe
                ctx.save();
                ctx.beginPath();
                // Swipe from left to right
                ctx.rect(0, 0, width * progress, height);
                ctx.clip();
                ctx.drawImage(afterImg, drawX, drawY, drawW, drawH);
                ctx.restore();

                // Draw Swipe Line
                ctx.fillStyle = 'white';
                ctx.fillRect(width * progress - 2, 0, 4, height);

                // Draw Watermark
                ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
                ctx.font = 'bold 24px sans-serif';
                ctx.textAlign = 'center';
                ctx.fillText('AM Estética Dental', width / 2, height - 40);

                if (progress < 1) {
                    requestAnimationFrame(animate);
                } else {
                    // Hold for a moment at the end
                    setTimeout(() => recorder.stop(), 500);
                }
            };

            requestAnimationFrame(animate);
        });
    } catch (error) {
        console.error("Failed to create swipe video", error);
        return null;
    }
};

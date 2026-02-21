
import React, { useState, useCallback, useEffect } from 'react';
import { Header } from './components/Header';
import { ImageUploader } from './components/ImageUploader';
import { ResultDisplay } from './components/ResultDisplay';
import { Loader } from './components/Loader';
import { Button } from './components/Button';
import { AppStatus, ImageFile } from './types';
import { simulateSmileImage, generateSmileVideo, detectPupils } from './services/geminiService';
import { SparklesIcon, VideoCameraIcon, ShareIcon, DownloadIcon, StraightenIcon } from './components/Icons';
import { createShareableImage, createDownloadableImage, rotateImage, createSwipeVideo } from './utils/imageUtils';
import { IntensitySlider } from './components/IntensitySlider';

export default function App() {
  const [beforeImage, setBeforeImage] = useState<ImageFile | null>(null);
  const [afterImage, setAfterImage] = useState<ImageFile | null>(null);
  const [videoBlobUrl, setVideoBlobUrl] = useState<string | null>(null);
  const [status, setStatus] = useState<AppStatus>(AppStatus.Idle);
  const [loadingMessage, setLoadingMessage] = useState<string>('');
  const [error, setError] = useState<string | null>(null);
  const [isShareSupported, setIsShareSupported] = useState(false);
  const [isSharing, setIsSharing] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);
  const [isGeneratingSwipeVideo, setIsGeneratingSwipeVideo] = useState(false);
  const [whiteningIntensity, setWhiteningIntensity] = useState<number>(5);
  const [hasSelectedApiKey, setHasSelectedApiKey] = useState(false);

  useEffect(() => {
    if (navigator.share) {
      setIsShareSupported(true);
    }
    const checkKey = async () => {
      if (window.aistudio && (await window.aistudio.hasSelectedApiKey())) {
        setHasSelectedApiKey(true);
      }
    };
    checkKey();
  }, []);

  const resetState = useCallback(() => {
    setBeforeImage(null);
    setAfterImage(null);
    setVideoBlobUrl(null);
    setStatus(AppStatus.Idle);
    setError(null);
    setLoadingMessage('');
  }, []);

  const handleImageUpload = (file: File) => {
    resetState();
    const reader = new FileReader();
    reader.onload = async (e) => {
      const dataUrl = e.target?.result as string;
      const parts = dataUrl.split(',');
      const mimeType = parts[0].match(/:(.*?);/)![1];
      const base64 = parts[1];
      const initialImage = { dataUrl, mimeType, base64 };
      setBeforeImage(initialImage);
      
      // Automatic alignment
      setStatus(AppStatus.Aligning);
      setLoadingMessage('Analizando y alineando rostro...');
      try {
        const pupils = await detectPupils(base64, mimeType);
        const angle = Math.atan2(pupils.rightPupil.y - pupils.leftPupil.y, pupils.rightPupil.x - pupils.leftPupil.x) * (180 / Math.PI);
        if (Math.abs(angle) > 0.1) {
          const rotatedImageFile = await rotateImage(initialImage, -angle);
          setBeforeImage(rotatedImageFile);
        }
      } catch (e) {
        console.warn('Auto-alignment skipped or failed:', e);
      } finally {
        setStatus(AppStatus.Idle);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSimulateSmile = useCallback(async () => {
    if (!beforeImage) return;

    setStatus(AppStatus.Simulating);
    setLoadingMessage('Perfecting your smile...');
    setError(null);
    setAfterImage(null);
    setVideoBlobUrl(null);

    try {
      const result = await simulateSmileImage(beforeImage.base64, beforeImage.mimeType, whiteningIntensity);
      const newMimeType = result.mimeType;
      const newDataUrl = `data:${newMimeType};base64,${result.base64}`;
      setAfterImage({ dataUrl: newDataUrl, mimeType: newMimeType, base64: result.base64 });
    } catch (e: any) {
      console.error(e);
      setError('Failed to simulate smile. Please try again.');
    } finally {
      setStatus(AppStatus.Idle);
    }
  }, [beforeImage, whiteningIntensity]);

  const handleGenerateVideo = useCallback(async () => {
    if (!afterImage) return;

    if (window.aistudio && !hasSelectedApiKey) {
        try {
            await window.aistudio.openSelectKey();
            setHasSelectedApiKey(true);
        } catch (e) {
            setError('You must select an API key to generate a video.');
            return;
        }
    }

    setStatus(AppStatus.GeneratingVideo);
    setError(null);
    setVideoBlobUrl(null);

    try {
      const videoUrl = await generateSmileVideo(
        afterImage.base64,
        afterImage.mimeType,
        (message: string) => setLoadingMessage(message)
      );
      setVideoBlobUrl(videoUrl);
    } catch (e: any) {
      console.error(e);
      const errorMessage = e.message || '';
      if (errorMessage.includes('PERMISSION_DENIED') || errorMessage.includes('403') || errorMessage.includes('Requested entity was not found')) {
            setError('La generación de video requiere una clave de API de un "Paid Project" (proyecto con facturación activa) en Google Cloud. La clave gratuita no tiene permisos para esta función.');
            setHasSelectedApiKey(false);
        } else {
            setError('Error al generar el video. Por favor, asegúrate de haber seleccionado una clave válida e inténtalo de nuevo.');
        }
    } finally {
      setStatus(AppStatus.Idle);
    }
  }, [afterImage, hasSelectedApiKey]);

  const handleShare = useCallback(async () => {
    if (!beforeImage || !afterImage) return;

    setIsSharing(true);
    setError(null);
    try {
      const imageFile = await createShareableImage(beforeImage, afterImage);
      if (imageFile && isShareSupported) {
        await navigator.share({
          title: 'My New Smile!',
          text: 'Check out my new smile generated by Smile Creator AI!',
          files: [imageFile],
        });
      } else {
        throw new Error('Could not create image to share or sharing is not supported.');
      }
    } catch (e: any) {
      if (e.name !== 'AbortError') {
        console.error(e);
        setError('Failed to share the image. Please try again.');
      }
    } finally {
      setIsSharing(false);
    }
  }, [beforeImage, afterImage, isShareSupported]);

  const handleDownload = useCallback((dataUrl: string, filename: string) => {
    const link = document.createElement('a');
    link.href = dataUrl;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }, []);

  const handleDownloadComparison = useCallback(async () => {
    if (!beforeImage || !afterImage) return;

    setIsDownloading(true);
    setError(null);
    try {
      const dataUrl = await createDownloadableImage(beforeImage, afterImage);
      if (dataUrl) {
        handleDownload(dataUrl, 'sonrisa-antes-despues.png');
      } else {
        throw new Error('Could not create image for download.');
      }
    } catch (e: any) {
      console.error(e);
      setError('Failed to download the image. Please try again.');
    } finally {
      setIsDownloading(false);
    }
  }, [beforeImage, afterImage, handleDownload]);

  const handleDownloadSwipeVideo = useCallback(async () => {
    if (!beforeImage || !afterImage) return;

    setIsGeneratingSwipeVideo(true);
    setError(null);
    try {
      const videoBlob = await createSwipeVideo(beforeImage, afterImage);
      if (videoBlob) {
        const url = URL.createObjectURL(videoBlob);
        handleDownload(url, 'efecto-swipe-sonrisa.webm');
        setTimeout(() => URL.revokeObjectURL(url), 1000);
      } else {
        throw new Error('Could not create swipe video.');
      }
    } catch (e: any) {
      console.error(e);
      setError('Failed to generate swipe video. Please try again.');
    } finally {
      setIsGeneratingSwipeVideo(false);
    }
  }, [beforeImage, afterImage, handleDownload]);

  const handleDownloadAiVideo = useCallback(() => {
    if (!videoBlobUrl) return;
    handleDownload(videoBlobUrl, 'sonrisa-simulada-ia.mp4');
  }, [videoBlobUrl, handleDownload]);

  const isLoading = status === AppStatus.Simulating || status === AppStatus.GeneratingVideo || status === AppStatus.Aligning;

  return (
    <div className="min-h-screen bg-slate-900 text-white font-sans flex flex-col items-center p-4 sm:p-6 md:p-8">
      {isLoading && <Loader message={loadingMessage} status={status} />}
      <Header />
      <main className="w-full max-w-5xl mx-auto flex-grow flex flex-col items-center gap-8 mt-8">
        {!beforeImage ? (
          <ImageUploader onImageUpload={handleImageUpload} />
        ) : (
          <>
            <ResultDisplay beforeImage={beforeImage.dataUrl} afterImage={afterImage?.dataUrl ?? null} videoUrl={videoBlobUrl} />
            {error && (
              <div className="bg-red-900/50 border border-red-700 text-red-300 px-4 py-3 rounded-lg text-center">
                <p><strong>Oops!</strong> {error}</p>
              </div>
            )}
            <div className="flex flex-col gap-6 w-full max-w-sm justify-center p-6 bg-slate-800/50 rounded-xl border border-slate-700 shadow-lg">
              <IntensitySlider
                label="Whitening Intensity"
                value={whiteningIntensity}
                onChange={setWhiteningIntensity}
              />
              <div className="flex flex-col sm:flex-row flex-wrap gap-4 w-full">
                <Button onClick={handleSimulateSmile} disabled={isLoading}>
                  <SparklesIcon />
                  {afterImage ? 'Re-Simular Sonrisa' : 'Simular Sonrisa'}
                </Button>
                <Button onClick={handleGenerateVideo} disabled={!afterImage || isLoading}>
                  <VideoCameraIcon />
                  {videoBlobUrl ? 'Regenerar Video IA' : 'Crear Video de Sonrisa (IA)'}
                </Button>
                {videoBlobUrl && (
                  <Button onClick={handleDownloadAiVideo} disabled={isLoading}>
                    <DownloadIcon />
                    Descargar Video IA
                  </Button>
                )}
                {isShareSupported && afterImage && (
                  <Button onClick={handleShare} disabled={isLoading || isSharing}>
                    <ShareIcon />
                    {isSharing ? 'Preparing...' : 'Share'}
                  </Button>
                )}
                {afterImage && (
                  <>
                    <Button onClick={handleDownloadComparison} disabled={isLoading || isDownloading}>
                      <DownloadIcon />
                      {isDownloading ? 'Preparando...' : 'Descargar Comparativa'}
                    </Button>
                    <Button onClick={handleDownloadSwipeVideo} disabled={isLoading || isGeneratingSwipeVideo}>
                      <SparklesIcon />
                      {isGeneratingSwipeVideo ? 'Generando...' : 'Descargar Video Swipe'}
                    </Button>
                  </>
                )}
              </div>
            </div>
            <button
                onClick={resetState}
                className="mt-4 text-slate-400 hover:text-white transition-colors duration-200"
              >
                Start Over
            </button>
          </>
        )}
      </main>
      <footer className="w-full text-center p-4 mt-8 text-slate-500">
        <p>Powered by Gemini AI</p>
      </footer>
    </div>
  );
}

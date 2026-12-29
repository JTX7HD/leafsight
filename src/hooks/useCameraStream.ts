import { useState, useRef, useEffect, useCallback } from 'react';

export const useCameraStream = () => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [isCameraActive, setIsCameraActive] = useState<boolean>(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [facingMode, setFacingMode] = useState<'environment' | 'user'>('environment');
  // Always-current handle on the live stream, so cleanup never works from a stale closure.
  const streamRef = useRef<MediaStream | null>(null);

  const request = useRef(0);
  const releaseStream = () => {
    request.current++;
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
  };

  const stopCamera = useCallback(() => {
    releaseStream();
    setStream(null);
    setIsCameraActive(false);
  }, []);

  const startCamera = useCallback(async () => {
    setCameraError(null);
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setCameraError('Camera access is not supported on this browser or connection (HTTPS required).');
      return false;
    }

    releaseStream();
    const ticket = request.current;
    try {

      const mediaStream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: { ideal: facingMode },
          width: { ideal: 1920 },
          height: { ideal: 1080 }
        },
        audio: false
      });

      if (ticket !== request.current) {
        mediaStream.getTracks().forEach(track => track.stop());
        return false;
      }
      streamRef.current = mediaStream;
      setStream(mediaStream);
      setIsCameraActive(true);
      // The <video> element is only rendered once isCameraActive is true, so the stream is
      // attached in the effect below (after that render) rather than here.
      return true;
    } catch (err: any) {
      if (ticket !== request.current) return false;
      console.error('Camera access error:', err);
      if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
        setCameraError('Camera permission denied. Please enable camera access in your browser settings.');
      } else if (err.name === 'NotFoundError' || err.name === 'DevicesNotFoundError') {
        setCameraError('No camera hardware found on this device.');
      } else {
        setCameraError('Unable to open camera stream. Try uploading a photo instead.');
      }
      setIsCameraActive(false);
      return false;
    }
  }, [facingMode]);

  const toggleFacingMode = () => {
    setFacingMode((prev) => (prev === 'environment' ? 'user' : 'environment'));
  };

  const previousFacing = useRef(facingMode);
  useEffect(() => {
    if (previousFacing.current !== facingMode && isCameraActive) void startCamera();
    previousFacing.current = facingMode;
  }, [facingMode, isCameraActive, startCamera]);

  // Attach the stream once the <video> element exists.
  useEffect(() => {
    const video = videoRef.current;
    if (!video || !stream || !isCameraActive) return;
    if (video.srcObject !== stream) video.srcObject = stream;
    video.play().catch((err) => console.warn('Autoplay prevented:', err));
  }, [stream, isCameraActive]);

  // Turn the camera off when the screen using it goes away.
  useEffect(() => releaseStream, []);

  const capturePhoto = useCallback((): string | null => {
    if (!videoRef.current || !isCameraActive || videoRef.current.readyState < 2) return null;

    const video = videoRef.current;
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth || 1280;
    canvas.height = video.videoHeight || 720;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    const dataUrl = canvas.toDataURL('image/jpeg', 0.9);
    stopCamera();
    return dataUrl;
  }, [isCameraActive, stopCamera]);

  return {
    videoRef,
    isCameraActive,
    cameraError,
    facingMode,
    startCamera,
    stopCamera,
    toggleFacingMode,
    capturePhoto
  };
};

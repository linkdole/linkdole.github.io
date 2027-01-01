import { useCallback, useEffect, useRef, useState } from 'react';
import { hasTorch, openRearCamera, setTorch } from '../platform/camera.js';

const BLINK_HALF_MS = 300; // 초당 약 1.7회. 광과민 위험이 커지는 초당 3회를 넘기지 않는다.

/** light: 'off' | 'on' | 'blink' */
export function useCamera() {
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const wanted = useRef(false);
  const [status, setStatus] = useState('idle'); // idle | starting | live | error
  const [error, setError] = useState(null);
  const [torchReady, setTorchReady] = useState(false);
  const [light, setLight] = useState('off');

  const release = useCallback(() => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    setLight('off');
    setTorchReady(false);
  }, []);

  const start = useCallback(async () => {
    if (streamRef.current) return;
    wanted.current = true;
    setStatus('starting');
    setError(null);
    try {
      const stream = await openRearCamera();
      // 권한 창이 떠 있는 동안 화면을 떠났다면 바로 끈다.
      if (!wanted.current || streamRef.current) {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }
      streamRef.current = stream;
      const track = stream.getVideoTracks()[0];
      track.addEventListener('ended', () => {
        if (streamRef.current !== stream) return;
        release();
        setStatus('idle');
      });
      const video = videoRef.current;
      video.srcObject = stream;
      await video.play().catch(() => {});
      setStatus('live');
      const torch = await hasTorch(track);
      if (streamRef.current === stream) setTorchReady(torch);
    } catch (err) {
      if (!wanted.current) return;
      setError(err.kind ?? 'unsupported');
      setStatus('error');
    }
  }, [release]);

  const stop = useCallback(() => {
    wanted.current = false;
    release();
    setStatus('idle');
  }, [release]);

  // 화면이 꺼지거나 다른 앱으로 가면 카메라를 놓아 주고, 돌아오면 다시 켠다.
  useEffect(() => {
    let paused = false;
    const onVisibility = () => {
      if (document.hidden && streamRef.current) {
        paused = true;
        stop();
      } else if (!document.hidden && paused) {
        paused = false;
        start();
      }
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
      wanted.current = false;
      streamRef.current?.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    };
  }, [start, stop]);

  useEffect(() => {
    const track = streamRef.current?.getVideoTracks()[0];
    if (!track || !torchReady) return;
    let alive = true;
    let timer;
    const step = async (on) => {
      try {
        await setTorch(track, on);
      } catch {
        if (alive) {
          setTorchReady(false);
          setLight('off');
        }
        return;
      }
      if (alive && light === 'blink') timer = setTimeout(step, BLINK_HALF_MS, !on);
    };
    step(light !== 'off');
    return () => {
      alive = false;
      clearTimeout(timer);
    };
  }, [light, torchReady]);

  return { videoRef, status, error, torchReady, light, setLight, start, stop };
}

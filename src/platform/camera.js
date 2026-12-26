/** 후면 카메라를 연다. 실패하면 화면에 보여 줄 이유(kind)를 붙여 던진다. */
export async function openRearCamera() {
  if (!navigator.mediaDevices?.getUserMedia) throw Object.assign(new Error('unsupported'), { kind: 'unsupported' });
  try {
    return await navigator.mediaDevices.getUserMedia({
      audio: false,
      video: { facingMode: { ideal: 'environment' }, width: { ideal: 1920 }, height: { ideal: 1080 } },
    });
  } catch (err) {
    // 다른 페이지 안에 끼워진 미리보기에서는 사용자가 허용해도 카메라가 열리지 않는다.
    if (err.name === 'NotAllowedError' && window.self !== window.top) throw Object.assign(err, { kind: 'unsupported' });
    const kind =
      { NotAllowedError: 'denied', SecurityError: 'denied', NotFoundError: 'missing', OverconstrainedError: 'missing', NotReadableError: 'busy' }[
        err.name
      ] ?? 'unsupported';
    throw Object.assign(err, { kind });
  }
}

export const hasTorch = (track) => Boolean(track?.getCapabilities?.().torch);
export const setTorch = (track, on) => track.applyConstraints({ advanced: [{ torch: on }] });

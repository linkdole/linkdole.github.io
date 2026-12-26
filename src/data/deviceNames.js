// camera: 카메라에 흔히 붙는 이름. V380·MV+숫자, GW_(Yoosee)는 Wi-Fi 카메라 설명서에 나오는 설정용 신호 이름이다.
// smart: 전구·콘센트 같은 스마트 가전에도 똑같이 쓰이는 이름이라 단독으로는 의심 근거가 약하다. ESP_는 온갖 소형 기기에 쓰이는 통신 부품의 기본 이름이다.
export const NAME_HINTS = [
  { id: 'ipcam', label: 'IPCAM', group: 'camera' },
  { id: 'camera', label: 'Camera', group: 'camera' },
  { id: 'netcam', label: 'NetCam', group: 'camera' },
  { id: 'v380', label: 'V380', group: 'camera' },
  { id: 'mv', label: 'MV12345678', group: 'camera' },
  { id: 'lookcam', label: 'LookCam', group: 'camera' },
  { id: 'yoosee', label: 'Yoosee', group: 'camera' },
  { id: 'hdwificam', label: 'HDWifiCam', group: 'camera' },
  { id: 'tuya', label: 'Tuya', group: 'smart' },
  { id: 'smartlife', label: 'SmartLife', group: 'smart' },
];

const CAMERA = /(ip|net|wi-?fi|look)[-_ ]?cam|camera|(^|[^a-z])cam([^a-z]|$)|v380|yoosee|^mv[-_]?\d{4,}|^ipc[-_]|^gw[-_]?(ap|ipc|\d)/i;
const SMART = /tuya|smart[-_ ]?life|^esp[-_]/i;

/** 이름만 보고 'camera' | 'smart' | null. 이름은 바꿀 수 있으므로 null이 안전하다는 뜻은 아니다. */
export const classifyName = (name) => (CAMERA.test(name) ? 'camera' : SMART.test(name) ? 'smart' : null);

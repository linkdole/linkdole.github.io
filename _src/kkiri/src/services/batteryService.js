/**
 * 배터리 잔량. 안드로이드 크롬 계열만 웹에서 지원하고 아이폰 사파리는 지원하지 않는다(null).
 * 네이티브로 감싼 뒤에는 @capacitor/device 의 Device.getBatteryInfo() 로 바꾸면 아이폰도 표시된다.
 */
let manager;
export async function getBattery() {
  try {
    if (!navigator.getBattery) return { battery: null, charging: null };
    manager ||= await navigator.getBattery();
    return { battery: Math.round(manager.level * 100), charging: manager.charging };
  } catch {
    return { battery: null, charging: null };
  }
}

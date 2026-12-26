import { t } from '../i18n.js';
import { platform } from '../platform/runtime.js';
import Sheet from './Sheet.jsx';

const ITEMS = [
  [t('카메라'), t('렌즈 반사를 화면으로 볼 때만 켭니다. 사진이나 영상으로 저장하지 않고 어디로도 보내지 않습니다.')],
  platform !== 'web' && [t('주변 Wi-Fi·블루투스 이름'), t('읽기 버튼을 눌렀을 때만 읽어 화면에 보여 주고, 화면을 떠나면 사라집니다.')],
  platform === 'android' && [
    t('위치 권한'),
    t('안드로이드가 Wi-Fi 이름을 보여 줄 때 요구하는 권한입니다. 현재 위치를 확인하거나 저장하지 않습니다.'),
  ],
  [t('점검 기록'), t('오늘 체크한 항목만 이 휴대폰 안에 저장되고, 날짜가 바뀌거나 초기화를 누르면 새로 시작합니다.')],
].filter(Boolean);

/** 스토어 심사 규정상 앱 안에서도 볼 수 있어야 한다. 웹 주소용 전문은 public/privacy.html. */
export default function PrivacySheet({ onClose }) {
  return (
    <Sheet label={t('개인정보 안내')} onClose={onClose}>
      <h2 className="text-[22px] leading-tight font-bold text-white">{t('개인정보 안내')}</h2>
      <p className="mt-1.5 text-[15px] leading-relaxed text-slate-300">
        {t('회원가입, 광고, 이용 기록 수집이 없습니다. 이 앱이 쓰는 권한과 이유는 아래와 같습니다.')}
      </p>
      <dl className="mt-4 space-y-3.5">
        {ITEMS.map(([name, why]) => (
          <div key={name}>
            <dt className="text-[16px] font-bold text-white">{name}</dt>
            <dd className="mt-0.5 text-[15px] leading-relaxed text-slate-300">{why}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-4 text-[14px] text-slate-400">{t('문의: {mail}', { mail: 'linkdole@naver.com' })}</p>
      <button
        type="button"
        onClick={onClose}
        className="press mt-5 min-h-13 w-full rounded-2xl border border-white/15 bg-white/6 font-semibold text-white"
      >
        {t('닫기')}
      </button>
    </Sheet>
  );
}

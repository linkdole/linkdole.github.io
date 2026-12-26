import {
  AirVent, AlarmClock, AlarmSmoke, DoorClosed, Fan, Frame, MirrorRectangular, Plug, Scroll, Shirt, ShowerHead, SoapDispenserDroplet, Tv,
} from 'lucide-react';
import { t } from '../i18n.js';

export const CHECK_ITEMS = [
  { id: 'smoke', name: t('화재감지기'), icon: AlarmSmoke, tip: t('침대나 샤워 공간을 똑바로 향하는지, 표시등 말고 유리알처럼 반짝이는 구멍이 하나 더 있는지 보세요.') },
  { id: 'clock', name: t('탁상시계'), icon: AlarmClock, tip: t('숫자판 테두리와 검은 유리 안쪽을 비스듬히 비춰 보세요. 침대를 향해 있다면 방향을 돌려 두세요.') },
  { id: 'vent', name: t('환풍구'), icon: Fan, tip: t('날개 틈 사이로 빛을 비춰 안쪽에 동그란 반사점이나 새로 붙인 듯한 선이 있는지 보세요.') },
  { id: 'plug', name: t('멀티탭'), icon: Plug, tip: t('콘센트 구멍 말고 용도를 알 수 없는 작은 구멍이 있는지, 침대 쪽을 보게 놓였는지 확인하세요.') },
  { id: 'mirror', name: t('거울'), icon: MirrorRectangular, tip: t('테두리와 조명 틈을 살펴보고, 위쪽 ‘양면거울 테스트’로 한 번 더 확인하세요.') },
  { id: 'hook', name: t('옷걸이'), icon: Shirt, tip: t('벽걸이 고리의 나사 자리를 보세요. 나사 홈 없이 까맣고 매끈한 구멍이면 가까이서 비춰 보세요.') },
  { id: 'tv', name: t('TV 셋톱박스'), icon: Tv, tip: t('앞면 검은 패널을 비스듬히 비춰 보세요. 리모컨 수신부 말고 또렷한 점 반사가 있는지 확인하세요.') },
  { id: 'air', name: t('공기청정기'), icon: AirVent, tip: t('센서 구멍과 바람 나오는 틈을 보세요. 제품에 원래 있는 센서인지는 모델명으로 검색해 볼 수 있어요.') },
  { id: 'frame', name: t('액자'), icon: Frame, tip: t('그림의 어두운 부분과 액자 모서리에 바늘구멍이 있는지, 뒷면에 전선이나 두툼한 물건이 있는지 보세요.') },
  { id: 'paper', name: t('휴지걸이'), icon: Scroll, tip: t('덮개 안쪽과 아래 틈을 들춰 보세요. 변기를 향한 작은 구멍이 있는지 확인하세요.') },
  { id: 'door', name: t('문고리 주변'), icon: DoorClosed, tip: t('열쇠 구멍과 문 아래 틈, 나사 자리를 보세요. 뚫린 구멍은 휴지로 막아 두면 됩니다.') },
  { id: 'shampoo', name: t('샴푸통'), icon: SoapDispenserDroplet, tip: t('들어 보아 유난히 무겁거나 라벨에 구멍이 있는지 보세요. 신경 쓰이면 벽 쪽으로 돌려 두세요.') },
  { id: 'shower', name: t('샤워기 거치대'), icon: ShowerHead, tip: t('벽에 붙은 받침과 나사 자리를 비춰 보세요. 물기 반사는 각도를 바꾸면 모양이 달라집니다.') },
];

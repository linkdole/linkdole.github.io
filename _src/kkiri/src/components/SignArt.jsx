/** 교통·공공 표지판. 뜻이 글자로 적히지 않은 것만 직접 그렸다. 100×100 */
const K = '#1b1b1f';
const R = '#d8232a';
const B = '#1553a4';
const line = { fill: 'none', strokeLinecap: 'butt', strokeLinejoin: 'miter' };
const Ring = ({ children, ban = true }) => (<><circle cx="50" cy="50" r="47" fill="#fff" /><circle cx="50" cy="50" r="42" fill="#fff" stroke={R} strokeWidth="9" />{ban && <path d="M21 21L79 79" stroke={R} strokeWidth="7" />}{children}</>);
const Tri = ({ children }) => (<><path d="M50 7L95 88H5z" fill="#ffd21f" stroke={R} strokeWidth="8" strokeLinejoin="round" />{children}</>);
const Blue = ({ children, green }) => (<><rect x="4" y="4" width="92" height="92" rx="12" fill={green ? '#0b7a3b' : B} />{children}</>);
const num = { textAnchor: 'middle', fontWeight: 800, fontFamily: 'var(--font-sans)', fill: K };
const Up = ({ x = 50, y = 24, c = K, r = 0 }) => <path d={`M${x} ${y}l12 17h-24z`} fill={c} transform={`rotate(${r} ${x} ${y})`} />;
const Walk = ({ c }) => (<g stroke={c} fill="none" strokeLinecap="round" strokeLinejoin="round"><circle cx="52" cy="23" r="6.5" fill={c} stroke="none" /><path d="M50 36L49 54" strokeWidth="11" /><path d="M49 37L37 46L34 56M52 38L62 47L69 51" strokeWidth="5" /><path d="M48 55L42 66L31 79M50 55L58 66L64 80" strokeWidth="6.5" /></g>);
const Bike = ({ c }) => (<g stroke={c} fill="none" strokeWidth="4.5" strokeLinejoin="round" strokeLinecap="round"><circle cx="31" cy="60" r="12.5" /><circle cx="69" cy="60" r="12.5" /><path d="M31 60L42 41H62L50 60H31M42 41L50 60M69 60L60 34H67M37 36H46M42 41L41 36" /></g>);
const Car = ({ x = 0 }) => <path transform={`translate(${x} 0)`} fill={K} d="M22 57v-9l9-2 8-10h22l8 10 9 3v8h-6a7 7 0 0 0-14 0H43a7 7 0 0 0-14 0z" />;

const ART = {
  uturn: <Ring><path {...line} d="M62 74V42a12 12 0 0 0-24 0V56" stroke={K} strokeWidth="9" /><Up x={38} y={71} r={180} /></Ring>,
  right: <Ring><path {...line} d="M36 74V44H60" stroke={K} strokeWidth="10" /><Up x={76} y={44} r={90} /></Ring>,
  left: <Ring><path {...line} d="M64 74V44H40" stroke={K} strokeWidth="10" /><Up x={24} y={44} r={-90} /></Ring>,
  straight: <Ring><path {...line} d="M50 76V36" stroke={K} strokeWidth="10" /><Up y={22} /></Ring>,
  max: <Ring ban={false}><text x="50" y="65" fontSize="42" {...num}>50</text></Ring>,
  min: <Ring ban={false}><text x="50" y="60" fontSize="38" {...num}>30</text><path d="M28 70H72" stroke={K} strokeWidth="6" /></Ring>,
  height: <Ring ban={false}><text x="50" y="59" fontSize="25" {...num}>3.5m</text><path d="M50 32l10-14h-20zM50 68l10 14h-20z" fill={K} /></Ring>,
  width: <Ring ban={false}><text x="50" y="57" fontSize="19" {...num}>2.2m</text><path d="M26 50l-14-9v18zM74 50l14-9v18z" fill={K} /></Ring>,
  weight: <Ring ban={false}><text x="50" y="61" fontSize="32" {...num}>5.5t</text></Ring>,
  walkban: <Ring><Walk c={K} /></Ring>,
  bikeban: <Ring><Bike c={K} /></Ring>,
  carban: <Ring><Car /><circle cx="36" cy="58" r="5" fill={K} /><circle cx="65" cy="58" r="5" fill={K} /></Ring>,
  tunnel: <Tri><path d="M26 76V58a24 20 0 0 1 48 0V76H63V60a13 12 0 0 0-26 0V76z" fill={K} /></Tri>,
  signal: <Tri><rect x="38" y="34" width="24" height="48" rx="6" fill={K} /><circle cx="50" cy="43" r="5.5" fill={R} /><circle cx="50" cy="58" r="5.5" fill="#ffd21f" /><circle cx="50" cy="73" r="5.5" fill="#2fa84f" /></Tri>,
  bikeonly: <><circle cx="50" cy="50" r="46" fill={B} /><Bike c="#fff" /></>,
  leftstraight: <><circle cx="50" cy="50" r="46" fill={B} /><path {...line} d="M60 80V34M60 66C60 54 50 52 38 52" stroke="#fff" strokeWidth="9" /><Up x={60} y={18} c="#fff" /><Up x={22} y={52} c="#fff" r={-90} /></>,
  crosswalk: <><path d="M50 5L95 40V92H5V40z" fill={B} stroke="#fff" strokeWidth="2" strokeLinejoin="round" /><g transform="translate(9 7) scale(.82)"><Walk c="#fff" /></g><path d="M18 78H28L23 88H12zM37 78H46L44 88H33zM54 78H63L67 88H56zM72 78H82L88 88H77z" fill="#fff" /></>,
  escalator: <Blue><path {...line} d="M18 76H36L66 38H84" stroke="#fff" strokeWidth="9" strokeLinejoin="round" strokeLinecap="round" /><circle cx="45" cy="25" r="6" fill="#fff" /><path d="M45 35V52" stroke="#fff" strokeWidth="9" strokeLinecap="round" /></Blue>,
  elevator: <Blue><rect x="24" y="36" width="52" height="50" rx="4" fill="none" stroke="#fff" strokeWidth="4.5" /><path d="M36 13l8 10h-5v8h-6v-8h-5zM64 31l8-10h-5v-8h-6v8h-5z" fill="#fff" />{[39, 61].map((x) => <g key={x} fill="#fff"><circle cx={x} cy="47" r="4.5" /><path d={`M${x - 7} 54h14v14h-3v13h-8v-13h-3z`} /></g>)}</Blue>,
  // 지도에만 쓰는 것
  uturnok: <Blue><path {...line} d="M66 80V46a16 15 0 0 0-32 0V63" stroke="#fff" strokeWidth="11" /><Up x={34} y={78} c="#fff" r={180} /></Blue>,
  oneway: <><rect x="3" y="24" width="94" height="52" rx="9" fill={B} stroke="#fff" strokeWidth="4" /><path d="M16 43H56V32L84 50L56 68V57H16z" fill="#fff" /></>,
  children: <><path d="M50 4L96 40V93H4V40z" fill={B} stroke="#fff" strokeWidth="4" strokeLinejoin="round" />{[[36, 36, 1], [66, 50, 0.76]].map(([x, y, k]) => <g key={x} transform={`translate(${x} ${y}) scale(${k})`} fill="#fff"><circle cx="0" cy="-3" r="7.5" /><path d="M-6 7H6L12 32H5V48H1V32H-1V48H-5V32H-12z" /><path d="M-6 9L-15 23M6 9L15 23" stroke="#fff" strokeWidth="4.5" strokeLinecap="round" /></g>)}</>,
  toilet: <Blue><path d="M50 16V84" stroke="#fff" strokeWidth="4" /><g fill="#fff"><circle cx="28" cy="24" r="7" /><path d="M21 34H35L43 62H35V84H29.5V62H26.5V84H21V62H13z" /><circle cx="73" cy="24" r="7" /><path d="M61 34H85V60H80V84H74.5V60H71.5V84H66V60H61z" /></g></Blue>,
  heightbase: <Ring ban={false}><path d="M50 32l10-14h-20zM50 68l10 14h-20z" fill={K} /></Ring>,
  weightbase: <Ring ban={false} />,
  phone: <Blue><path d="M31 22l11-5 8 17-8 6c3 9 9 16 17 21l7-7 15 10-6 11c-5 7-14 6-22 1C38 67 28 52 26 36c-1-7 1-11 5-14z" fill="#fff" /></Blue>,
};
/** 지도 그림표(public/signs.webp)의 차례. scripts/sign_sheet 로 굽는다 */
// eslint-disable-next-line react-refresh/only-export-components
export const SHEET = ['left', 'right', 'straight', 'uturnok', 'tunnel', 'children', 'oneway', 'toilet', 'heightbase', 'weightbase'];
export default function SignArt({ id, size = 116 }) {
  return <svg viewBox="0 0 100 100" width={size} height={size} role="img" aria-label="표지판">{ART[id]}</svg>;
}

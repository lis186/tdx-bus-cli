/**
 * TDX Bus V3 City enum (union across all endpoints).
 *
 * Source: extracted from swagger paths' City parameter enum on 2026-05-02.
 * Total 22: 6 直轄市 + 16 縣市。
 */

export const CITY_CODES = [
  'Taipei',
  'NewTaipei',
  'Taoyuan',
  'Taichung',
  'Tainan',
  'Kaohsiung',
  'Keelung',
  'Hsinchu',
  'HsinchuCounty',
  'MiaoliCounty',
  'ChanghuaCounty',
  'NantouCounty',
  'YunlinCounty',
  'ChiayiCounty',
  'Chiayi',
  'PingtungCounty',
  'YilanCounty',
  'HualienCounty',
  'TaitungCounty',
  'PenghuCounty',
  'KinmenCounty',
  'LienchiangCounty',
] as const;

export type CityCode = (typeof CITY_CODES)[number];

/** Bilingual labels for fuzzy match input. */
export const CITY_LABELS: Record<CityCode, { zh: string; en: string; aliases: string[] }> = {
  Taipei: { zh: '臺北市', en: 'Taipei', aliases: ['台北', '台北市', 'tpe'] },
  NewTaipei: { zh: '新北市', en: 'New Taipei', aliases: ['新北', '新北市', 'ntp'] },
  Taoyuan: { zh: '桃園市', en: 'Taoyuan', aliases: ['桃園', '桃園市'] },
  Taichung: { zh: '臺中市', en: 'Taichung', aliases: ['台中', '台中市', 'txg'] },
  Tainan: { zh: '臺南市', en: 'Tainan', aliases: ['台南', '台南市', 'tnn'] },
  Kaohsiung: { zh: '高雄市', en: 'Kaohsiung', aliases: ['高雄', '高雄市', 'khh'] },
  Keelung: { zh: '基隆市', en: 'Keelung', aliases: ['基隆', '基隆市'] },
  Hsinchu: { zh: '新竹市', en: 'Hsinchu City', aliases: ['新竹', '新竹市'] },
  HsinchuCounty: { zh: '新竹縣', en: 'Hsinchu County', aliases: ['竹縣'] },
  MiaoliCounty: { zh: '苗栗縣', en: 'Miaoli County', aliases: ['苗栗'] },
  ChanghuaCounty: { zh: '彰化縣', en: 'Changhua County', aliases: ['彰化'] },
  NantouCounty: { zh: '南投縣', en: 'Nantou County', aliases: ['南投'] },
  YunlinCounty: { zh: '雲林縣', en: 'Yunlin County', aliases: ['雲林'] },
  ChiayiCounty: { zh: '嘉義縣', en: 'Chiayi County', aliases: ['嘉縣'] },
  Chiayi: { zh: '嘉義市', en: 'Chiayi City', aliases: ['嘉義', '嘉市'] },
  PingtungCounty: { zh: '屏東縣', en: 'Pingtung County', aliases: ['屏東'] },
  YilanCounty: { zh: '宜蘭縣', en: 'Yilan County', aliases: ['宜蘭'] },
  HualienCounty: { zh: '花蓮縣', en: 'Hualien County', aliases: ['花蓮'] },
  TaitungCounty: { zh: '臺東縣', en: 'Taitung County', aliases: ['台東', '台東縣'] },
  PenghuCounty: { zh: '澎湖縣', en: 'Penghu County', aliases: ['澎湖'] },
  KinmenCounty: { zh: '金門縣', en: 'Kinmen County', aliases: ['金門'] },
  LienchiangCounty: { zh: '連江縣', en: 'Lienchiang County', aliases: ['連江', '馬祖'] },
};

export function isCityCode(s: string): s is CityCode {
  return (CITY_CODES as readonly string[]).includes(s);
}

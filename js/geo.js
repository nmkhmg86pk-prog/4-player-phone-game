// Map projection and distances for Where Is It?
export const BOX = { west: 18.8, east: 32, south: 57.3, north: 70.3 };
const merc = lat => Math.log(Math.tan(Math.PI / 4 + lat * Math.PI / 360)) * 180 / Math.PI;
const K = 1000 / (BOX.east - BOX.west);
export const SIZE = { w: 1000, h: (merc(BOX.north) - merc(BOX.south)) * K };
export const project = (lat, lon) => [(lon - BOX.west) * K, (merc(BOX.north) - merc(lat)) * K];
export const unproject = (x, y) => [Math.atan(Math.exp((merc(BOX.north) - y / K) * Math.PI / 180)) * 360 / Math.PI - 90, x / K + BOX.west];
export function km(lat1, lon1, lat2, lon2) {
  const r = Math.PI / 180, a = Math.sin((lat2 - lat1) * r / 2) ** 2 + Math.cos(lat1 * r) * Math.cos(lat2 * r) * Math.sin((lon2 - lon1) * r / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(a));
}
export const AREAS = [
  { name: 'Hankasalmi', country: 'Finland', lat: 62.389, lon: 26.436 },
  { name: 'Pieksamäki', country: 'Finland', lat: 62.300, lon: 27.133 },
  { name: 'Tapa', country: 'Estonia', lat: 59.261, lon: 25.958 },
  { name: 'Maaritsa', country: 'Estonia', lat: 58.030, lon: 26.850 },
];

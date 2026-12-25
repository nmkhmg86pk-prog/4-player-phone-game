// Places and distances for Where Is It?
export const BOX = { west: 18.5, east: 32.5, south: 57, north: 70.5 };
export function km(lat1, lon1, lat2, lon2) {
  const r = Math.PI / 180, a = Math.sin((lat2 - lat1) * r / 2) ** 2 + Math.cos(lat1 * r) * Math.cos(lat2 * r) * Math.sin((lon2 - lon1) * r / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(a));
}
// Each spot: name, latitude, longitude, how many km around it to pick from.
export const AREAS = [
  { name: 'Hankasalmi', country: 'Finland', spots: [['Hankasalmi', 62.389, 26.436, 1.5], ['Hankasalmi', 62.327, 26.460, 1.2]] },
  { name: 'Pieksamäki', country: 'Finland', spots: [['Pieksamäki', 62.300, 27.133, 1.8]] },
  { name: 'Tapa', country: 'Estonia', spots: [['Tapa', 59.261, 25.958, 1.3], ['Tapa', 59.261, 25.958, 1.3], ['Tamsalu', 59.158, 26.115, .8], ['Kadrina', 59.335, 26.146, .8]] },
  { name: 'Maaritsa', country: 'Estonia', spots: [['Maaritsa', 58.030, 26.850, 1.5], ['Kanepi', 57.983, 26.759, .8], ['Põlva', 58.060, 27.069, 1.2], ['Otepää', 58.058, 26.497, 1]] },
];
const town = (country, list) => list.map(([name, lat, lon, r = 1.5]) => ({ name, country, spots: [[name, lat, lon, r]] }));
export const TOWNS = [
  ...town('Finland', [['Helsinki', 60.170, 24.941, 2], ['Turku', 60.451, 22.267], ['Tampere', 61.498, 23.761], ['Oulu', 65.012, 25.468], ['Rovaniemi', 66.503, 25.729], ['Savonlinna', 61.868, 28.886, 1], ['Kuopio', 62.892, 27.678], ['Jyväskylä', 62.242, 25.747], ['Vaasa', 63.096, 21.616], ['Porvoo', 60.395, 25.660, 1], ['Rauma', 61.128, 21.511, 1], ['Hämeenlinna', 60.995, 24.464], ['Lappeenranta', 61.058, 28.188], ['Hanko', 59.823, 22.968, 1], ['Inari', 68.905, 27.030, 1], ['Mikkeli', 61.688, 27.273]]),
  ...town('Estonia', [['Tallinn', 59.437, 24.745, 2], ['Tartu', 58.380, 26.722], ['Pärnu', 58.385, 24.500], ['Narva', 59.377, 28.190], ['Haapsalu', 58.943, 23.541, 1], ['Kuressaare', 58.253, 22.486, 1], ['Rakvere', 59.347, 26.356, 1], ['Viljandi', 58.364, 25.597, 1], ['Valga', 57.777, 26.047, 1], ['Võru', 57.843, 27.005, 1], ['Kärdla', 58.998, 22.749, .8], ['Paide', 58.886, 25.557, .8]]),
];
export const PLACES = [...AREAS, ...TOWNS];

export const PLACE_SOURCES = {
  osm: { title: "OpenStreetMap", licence: "ODbL 1.0", url: "https://www.openstreetmap.org/copyright", read: "2026-12-23" },
  geonames: { title: "GeoNames", licence: "CC BY 4.0", url: "https://www.geonames.org/", read: "2026-12-23" }
} as const;

export type PlaceSource = keyof typeof PLACE_SOURCES;
export type Place = { name: string; latitude: number; longitude: number; source: PlaceSource; record: string };
export type Town = Place & { district: number; districtName: string; stateName: string };

function town(name: string, latitude: number, longitude: number, source: PlaceSource, record: string, district: number, districtName: string, stateName: string): Town {
  return { name, latitude, longitude, source, record, district, districtName, stateName };
}

export const TOWNS = {
  dhamadka: town("Dhamadka", 23.3297, 70.1672, "osm", "node/1587114771", 449, "Kachchh", "Gujarat"),
  bhujodi: town("Bhujodi", 23.2248, 69.7346, "osm", "node/1534318131", 449, "Kachchh", "Gujarat"),
  mandvi: town("Mandvi", 22.8314, 69.3508, "osm", "node/7006562357", 449, "Kachchh", "Gujarat"),
  jaipur: town("Jaipur", 26.9155, 75.819, "osm", "node/315734346", 102, "Jaipur", "Rajasthan"),
  sanganer: town("Sanganer", 26.8122, 75.7831, "geonames", "1257433", 102, "Jaipur", "Rajasthan"),
  bagru: town("Bagru", 26.8088, 75.5423, "osm", "node/2409936302", 102, "Jaipur", "Rajasthan"),
  akola: town("Akola", 24.7547, 74.1981, "osm", "node/8271320287", 95, "Chittorgarh", "Rajasthan"),
  bagh: town("Bagh", 22.3581, 74.7909, "osm", "node/245704369", 403, "Dhar", "Madhya Pradesh"),
  krishnanagar: town("Krishnanagar", 23.4058, 88.4959, "osm", "node/245713604", 320, "Nadia", "West Bengal"),
  raghurajpur: town("Raghurajpur", 19.8854, 85.8265, "osm", "node/4156997240", 369, "Puri", "Odisha"),
  kondagaon: town("Kondagaon", 19.5908, 81.664, "geonames", "1266216", 643, "Kondagaon", "Chhattisgarh"),
  agra: town("Agra", 27.1753, 78.0098, "osm", "node/567267943", 118, "Agra", "Uttar Pradesh"),
  firozabad: town("Firozabad", 27.1528, 78.3991, "osm", "node/1307089395", 143, "Firozabad", "Uttar Pradesh"),
  bareilly: town("Bareilly", 28.3551, 79.4179, "osm", "node/245765070", 130, "Bareilly", "Uttar Pradesh"),
  mamallapuram: town("Mamallapuram", 12.6196, 80.1936, "osm", "node/6187308686", 730, "Chengalpattu", "Tamil Nadu"),
  channapatna: town("Channapatna", 12.6514, 77.2067, "geonames", "1274641", 631, "Ramanagara", "Karnataka"),
  aranmula: town("Aranmula", 9.3268, 76.6857, "osm", "node/7804833861", 564, "Pathanamthitta", "Kerala"),
  konark: town("Konark", 19.8904, 86.0974, "osm", "node/481077178", 369, "Puri", "Odisha"),
  mysuru: town("Mysuru", 12.3052, 76.6554, "osm", "node/2068274800", 545, "Mysuru", "Karnataka"),
  bidar: town("Bidar", 17.9166, 77.5113, "osm", "node/245642463", 529, "Bidar", "Karnataka"),
  madhubani: town("Madhubani", 26.3578, 86.0693, "osm", "node/1266047148", 206, "Madhubani", "Bihar"),
  machilipatnam: town("Machilipatnam", 16.1817, 81.1348, "osm", "node/3478288118", 510, "Krishna", "Andhra Pradesh"),
  nizamabad: town("Nizamabad", 26.0553, 82.9931, "osm", "relation/10036368", 123, "Azamgarh", "Uttar Pradesh")
} as const satisfies Record<string, Town>;

export type TownKey = keyof typeof TOWNS;

export const CITIES = {
  bhuj: { name: "Bhuj", latitude: 23.2472, longitude: 69.6683, source: "osm", record: "node/567903581" },
  ahmedabad: { name: "Ahmedabad", latitude: 23.0215, longitude: 72.5801, source: "osm", record: "node/245711197" },
  udaipur: { name: "Udaipur", latitude: 24.5787, longitude: 73.6863, source: "osm", record: "node/2409551371" },
  indore: { name: "Indore", latitude: 22.7204, longitude: 75.8682, source: "osm", record: "node/245709027" },
  kolkata: { name: "Kolkata", latitude: 22.5726, longitude: 88.3639, source: "osm", record: "relation/9381363" },
  raipur: { name: "Raipur", latitude: 21.2381, longitude: 81.6337, source: "osm", record: "node/5308437250" },
  delhi: { name: "Delhi", latitude: 28.6139, longitude: 77.209, source: "osm", record: "relation/21180662" },
  lucknow: { name: "Lucknow", latitude: 26.8381, longitude: 80.9346, source: "osm", record: "node/245753718" },
  chennai: { name: "Chennai", latitude: 13.0801, longitude: 80.2808, source: "osm", record: "relation/1766358" },
  bengaluru: { name: "Bengaluru", latitude: 12.9768, longitude: 77.5901, source: "osm", record: "relation/7902476" },
  kochi: { name: "Kochi", latitude: 9.9679, longitude: 76.2444, source: "osm", record: "node/3862624198" }
} as const satisfies Record<string, Place>;

export type CityKey = keyof typeof CITIES;

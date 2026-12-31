import { describePlace } from "./geo.mjs";
import { jiangshanPeriods } from "./jiangshan-catalog.mjs";
import { clioYearSupported } from "./clio-world.mjs";
import { modernMaps } from "./geo-modern-catalog.mjs";
import { describeJiangshanPlace, jiangshanSource, selectJiangshanPhase, settlementsAt } from "./jiangshan-map.mjs";

const phases = jiangshanPeriods.flatMap(period => period.phases);

// Ordinary note maps retain the pinned Jiangshan-only policy. The history explorer
// additionally offers a clearly labelled geographic reference outside its coverage.
export function historyMapContext(note, year, explorer = false, hasPlaces = false, options = {}) {
  const china = note.id.startsWith("历史/中国史/") || note.geo?.scope === "china";
  const world = explorer && (options.world ?? !china) && clioYearSupported(year);
  const historical = explorer && (world || !china) ? null : selectJiangshanPhase(year);
  const reference = explorer && !world && !historical && year >= 1949
    ? modernMaps.find(map => map.scope === (china ? "china" : "world") && year >= map.from && year <= map.to) || null : null;
  const landPath = explorer ? "/geo/v1/atlas-land.geojson" : jiangshanSource.neighbors;
  const geometryPath = historical?.geometry || reference?.geometry;
  const paths = [];
  if (explorer || historical || (Number.isInteger(year) && year !== 0 && hasPlaces)) paths.push(landPath);
  if (geometryPath) paths.push(geometryPath);
  if (historical && options.hydro !== false) paths.push(jiangshanSource.hydro);
  return { historical, reference, world, landPath, geometryPath, paths, china };
}

export function preserveHistoryMapView({ explorer, hasRendered, year, focusYear, focusRequest, renderedFocusRequest }) {
  return Boolean(explorer && hasRendered &&
    (focusRequest === renderedFocusRequest || (focusYear !== undefined && focusYear !== year)));
}

// Warm only adjacent phases, rather than downloading the entire historical atlas.
export function historyMapNeighbors(note, year) {
  const current = historyMapContext(note, year, true).historical;
  if (!current) return [];
  const index = phases.findIndex(phase => phase.geometry === current.geometry);
  return [phases[index - 1], phases[index + 1]].filter(Boolean).map(phase => phase.geometry);
}

export function historyMapPlace(item, year, areas = [], variant, explorer = false) {
  const place = describeJiangshanPlace(item, year, areas, variant);
  if (!explorer || place.variant) return place;
  const sourced = describePlace(item, year, variant);
  // A dated point is an additional geographic reference, never an invented
  // occurrence or another year's polygon. Ambiguous or missing sites stay missing.
  return sourced.variant?.coordinates ? { ...sourced, candidates: [sourced.variant] } : place;
}

// Documented display corrections only. Keep upstream snapshots and capital
// periods unchanged so the audit continues to flag their original omissions.
export const zhengSource = "https://wwj.zhengzhou.gov.cn/wwyw/10104024.jhtml";
export function mapSettlementsAt(year) {
  return settlementsAt(year).map(city => {
    if (city.dynasty !== "zhanguo" || city.ancient !== "新郑") return city;
    if (year >= -403 && year <= -376) return { ...city, isCapital: true, seat: "郑", correction: zhengSource };
    return city.isCapital ? { ...city, seat: "韩" } : city;
  });
}

// Approximate earliest dates used for presentation, also checked against
// scripts/history/territory-rules.json. Do not infer predecessor territories.
export function phaseExclusions(phase, year) {
  if (phase?.id === "s_zhanguo_a2" && year < -323) return ["孔雀帝国"];
  if (phase?.id === "s_zhanguo_b0" && year < -312)
    return ["塞琉古王国", "巴克特里亚（塞琉古）", "塞琉古（条支）"];
  return [];
}

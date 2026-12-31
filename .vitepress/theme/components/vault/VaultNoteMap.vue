<script setup lang="ts">
import { reduced } from "./motion.mjs";
import { computed, inject, nextTick, onBeforeUnmount, onMounted, ref, shallowRef, watch } from "vue";
import { withBase } from "vitepress";
import type { VaultNote } from "../../../vault/types";
import { mapPlaces, noteGeoTime, timeLabel, yearLabel } from "../../../vault/geo.mjs";
import { historyMapContext, historyMapNeighbors, historyMapPlace, mapSettlementsAt, phaseExclusions, preserveHistoryMapView, zhengSource } from "../../../vault/history-map.mjs";
import { defaultMapPlace, initialJiangshanYear, selectJiangshanPhase, jiangshanYears, jiangshanSource, visibleAt } from "../../../vault/jiangshan-map.mjs";
import { clioSource, clioYearSupported, loadClioWorld } from "../../../vault/clio-world.mjs";
import { reviewedTerritory, territoryOutline, territoryAnchor, territoryKind, isCore, siteCoverage } from "../../../vault/territory-geometry.mjs";
import Icon from "./Icon.vue";
import "leaflet/dist/leaflet.css";
import { mapWorkspaceKey, type MapViewState } from "../../composables/useMapWorkspace";

const props = defineProps<{ note: VaultNote; notes: VaultNote[]; enabled: boolean; expanded?: boolean; explorer?: boolean; view?: MapViewState; focusRequest?: number; focusYear?: number; worldAtlas?: boolean }>();
const emit = defineEmits<{ "change-source": [world: boolean]; open: [note: VaultNote, event: MouseEvent]; "view-change": [view: MapViewState] }>();
const openMapWorkspace = inject(mapWorkspaceKey, undefined);
const showDetails = ref(false);
const host = ref<HTMLElement>();
const selectedYear = ref<number | null>(null);
const selectedVariants = ref<Record<string, string>>({});
const selectedPlace = ref("");
const selectedArea = ref("");
const DEFAULT_ZOOM = 4;
const POINT_ZOOM = 7;
const MAX_ZOOM = 12;
const FIT_PADDING: [number, number] = [4, 4];
const busy = ref(false);
const failures = ref<string[]>([]);
const territoryNames = shallowRef<{id: string; name: string; choose: () => void}[]>([]);
const showNeighbors = ref(true);
const showHydro = ref(true);
const compareSites = ref(false);
const capitals = shallowRef<{ name: string; choose: () => void }[]>([]);
const comparisons = shallowRef<{ city: string; local: string; world: string; choose: () => void }[]>([]);
const showEvents = ref(true);
const showNames = ref(true);
const hasRegions = ref(false);
const hasIndirect = ref(false);
const hasNeighbors = ref(false);
const rawPlaces = computed(() => mapPlaces(props.note, props.notes));
const time = computed(() => noteGeoTime(props.note));
const years = computed(() => [...new Set([...jiangshanYears(props.note),
  ...(Number.isInteger(selectedYear.value) && selectedYear.value !== 0 ? [selectedYear.value!] : [])])].sort((a, b) => a - b));
// GeoJSON is immutable input for Leaflet; avoid proxying every coordinate.
const areaFeatures = shallowRef<any[]>([]);
const showRegions = ref(true);
const showSettlements = ref(true);
const places = computed(() => rawPlaces.value.map((item: any) =>
  historyMapPlace(item, selectedYear.value, areaFeatures.value, selectedVariants.value[item.key], props.explorer)));
const mapContext = computed(() => historyMapContext(props.note, selectedYear.value, props.explorer, rawPlaces.value.length > 0,
  { world: props.worldAtlas, hydro: showHydro.value }));
const historical = computed(() => mapContext.value.historical);
const excluded = computed(() => phaseExclusions(historical.value, selectedYear.value));
const referenceMap = computed(() => mapContext.value.reference);
const visiblePlaces = computed(() => places.value.filter((p: any) => p.variant || p.candidates.length));
const hasGeometry = computed(() => visiblePlaces.value.length > 0);
const countLabel = computed(() => `${visiblePlaces.value.length} 处`);
const placeAccuracy = computed(() => [...new Set(visiblePlaces.value
  .filter((p: any) => p.variant).map((p: any) => p.variant.accuracy))]);
const canUseJiangshan = computed(() => Boolean(selectJiangshanPhase(selectedYear.value)));
const world = computed(() => mapContext.value.world);
const canCompare = computed(() => Boolean(historical.value && props.explorer && clioYearSupported(selectedYear.value)));
const snapshotNote = computed(() => world.value ? clioSource.accuracy : referenceMap.value ? referenceMap.value.accuracy : !historical.value
  ? selectedYear.value == null ? "选择年代后匹配江山地图" :
    !Number.isInteger(selectedYear.value) || selectedYear.value === 0 ? "请输入非零整数年份。" :
      "该年代暂无江山地图疆域图，仅显示有来源的地点参照。"
  : "江山地图阶段示意边界；阶段内共用轮廓，不表示逐年复原。聚落为代表点，数据以中国史及周边为主。");
const sourceList = computed(() => {
  const sources = referenceMap.value ? [referenceMap.value] : historical.value ? [jiangshanSource] : [];
  if (world.value || (canCompare.value && compareSites.value)) sources.push(clioSource);
  return sources;
});
function initialSelection() {
  selectedVariants.value = {};
  selectedPlace.value = "";
  if (!props.explorer) areaFeatures.value = [];
  selectedYear.value = props.view ? props.view.year : initialJiangshanYear(props.note);
  showRegions.value = props.view?.showRegions ?? true;
  showSettlements.value = props.view?.showSettlements ?? true;
  selectedVariants.value = { ...props.view?.variants };
  failures.value = [];
}
// Read the completed props update so a new note never emits the previous view year.
watch(() => props.note.id, initialSelection, { immediate: true });
watch(selectedYear, () => { selectedVariants.value = {}; }, { flush: "sync" });
function currentView(): MapViewState {
  return { year: selectedYear.value, showRegions: showRegions.value, showSettlements: showSettlements.value,
    variants: { ...selectedVariants.value } };
}
watch(() => props.view, (view) => {
  if (!view || JSON.stringify(view) === JSON.stringify(currentView())) return;
  selectedYear.value = view.year;
  showRegions.value = view.showRegions;
  showSettlements.value = view.showSettlements;
  selectedVariants.value = { ...view.variants };
}, { deep: true });
watch([selectedYear, showRegions, showSettlements, selectedVariants], () => {
  if (props.expanded) emit("view-change", currentView());
}, { deep: true });
function mapKeydown(event: KeyboardEvent) {
  if (event.key === "0" || event.key === "Home") { event.preventDefault(); clearSelection(); fit(); }
  if (event.key === "Escape") { clearSelection(); showDetails.value = false; }
}
function setYear(event: Event) {
  const value = (event.target as HTMLInputElement).value;
  selectedYear.value = value === "" ? null : Number(value);
}

let leaflet: any;
let map: any;
let landLayer: any;
let backgroundLayer: any;
let hydroLayer: any;
let settlementLayer: any;
let labelLayer: any;
let placeLayer: any;
let territoryBounds: any;
let coreBounds: any;
let hoverLayer: any;
let renderedWorld: boolean | undefined;
let renderedLand = "";
let renderedTerritory = "";
let renderedHydro = "";
let renderedSettlements = "";
let renderedEvents = "";
let eventBounds: any;
let renderFrame = 0;
let prefetchTimer: ReturnType<typeof setTimeout> | undefined;
let selectionLayer: any;
let observer: ResizeObserver | undefined;
let request: AbortController | undefined;
let generation = 0;
let alive = false;
let initializing = false;
let hasRendered = false;
let renderedFocusRequest: number | undefined;
const cache = new Map<string, any>();
const pendingResources = new Map<string, Promise<any>>();
const placeLayers = new Map<string, any>();
const labelMarkers: { marker: any; position: any; priority: number }[] = [];
let allBounds: any;
let contextTooltip: any;

function clearPlaceTooltips() {
  for (const layer of placeLayers.values()) layer.unbindTooltip();
  contextTooltip?.unbindTooltip();
  contextTooltip = undefined;
}

function textNode(text: string, className = "") {
  const el = document.createElement("span");
  el.textContent = text;
  if (className) el.className = className;
  return el;
}
function styleTokens() {
  const style = getComputedStyle(host.value!);
  return {
    mark: style.getPropertyValue("--map-mark").trim(),
    surface: style.getPropertyValue("--map-water").trim(),
    border: style.getPropertyValue("--map-boundary").trim(),
  };
}
function cachedGeojson(path: string) {
  const value = cache.get(path);
  if (value) { cache.delete(path); cache.set(path, value); }
  return value;
}
function geojson(path: string, signal: AbortSignal): Promise<any> {
  if (cache.has(path)) return Promise.resolve(cachedGeojson(path));
  const pending = pendingResources.get(path);
  if (pending) return pending;
  const loading = (async () => {
    const response = await fetch(withBase(path), { signal });
    if (!response.ok) throw new Error(`Map resource: ${response.status}`);
    const value = await response.json();
    if (path.endsWith(".geojson") && (value.type !== "FeatureCollection" || !Array.isArray(value.features))) throw new Error("Invalid GeoJSON");
    if (signal.aborted) throw new DOMException("Aborted", "AbortError");
    cache.set(path, value);
    // Bound memory when scrubbing through the whole atlas.
    if (cache.size > 24) cache.delete(cache.keys().next().value!);
    return value;
  })().finally(() => pendingResources.delete(path));
  pendingResources.set(path, loading);
  return loading;
}
function prefetchNeighbors() {
  if (!props.explorer || !request || !historical.value) return;
  clearTimeout(prefetchTimer);
  const paths = historyMapNeighbors(props.note, selectedYear.value);
  const signal = request.signal;
  prefetchTimer = setTimeout(() => {
    if (!alive || !props.enabled) return;
    for (const path of paths) void geojson(path, signal).catch(() => {});
  }, 0);
}
function clearAreaSelection() {
  selectionLayer?.clearLayers();
  selectedArea.value = "";
}
function clearSelection() {
  clearPlaceTooltips();
  clearAreaSelection();
  selectedPlace.value = "";
}
function drawOutline(feature: any, target: any, style: any, pane = "overlayPane") {
  const { geometry } = territoryOutline(feature);
  if (!geometry.coordinates.length) return;
  leaflet.geoJSON(geometry, { pane, interactive: false, smoothFactor: 0.35,
    style: { fill: false, ...style } }).addTo(target);
}
function selectArea(feature: any) {
  clearAreaSelection();
  hoverLayer.clearLayers();
  if (!feature?.geometry || !selectionLayer) return;
  selectedArea.value = String(feature.properties?.title || "关联区域");
  drawOutline(feature, selectionLayer, { color: styleTokens().mark, weight: 2.5, className: "note-map-selected-contour" }, "mapSelection");
}
// Keep the hit path closed and independent of both hover and selected contours.
// Gradients belong to the unclipped feature bounds, not the moving viewport.
function fadeCrop(layer: any, feature: any) {
  const { clipped } = territoryOutline(feature);
  if (!clipped.length) return;
  const path = layer.getElement();
  if (!path) return;
  const svg = path.ownerSVGElement;
  const ns = "http://www.w3.org/2000/svg";
  const defs = document.createElementNS(ns, "defs");
  const mask = document.createElementNS(ns, "mask");
  mask.id = "map-edge-" + leaflet.stamp(layer);
  mask.setAttribute("maskContentUnits", "objectBoundingBox");
  const cover = (fill: string) => {
    const rect = document.createElementNS(ns, "rect");
    rect.setAttribute("width", "1");
    rect.setAttribute("height", "1");
    rect.setAttribute("fill", fill);
    mask.appendChild(rect);
  };
  cover("white");
  for (const side of clipped) {
    const gradient = document.createElementNS(ns, "linearGradient");
    gradient.id = mask.id + "-" + side;
    const vertical = side === "north" || side === "south";
    const reverse = side === "south" || side === "east";
    const axis = vertical ? "y" : "x";
    gradient.setAttribute("x2", "0");
    gradient.setAttribute(axis + "1", reverse ? "100%" : "0%");
    gradient.setAttribute(axis + "2", reverse ? "86%" : "14%");
    for (const offset of [0, 1]) {
      const stop = document.createElementNS(ns, "stop");
      stop.setAttribute("offset", String(offset));
      stop.setAttribute("stop-color", "black");
      stop.setAttribute("stop-opacity", String(1 - offset));
      gradient.appendChild(stop);
    }
    defs.appendChild(gradient);
    cover("url(#" + gradient.id + ")");
  }
  defs.appendChild(mask);
  svg.prepend(defs);
  path.setAttribute("mask", "url(#" + mask.id + ")");
  layer.once("remove", () => defs.remove());
}
function bindAreaSelection(feature: any, layer: any, label: string, onChoose?: () => void) {
  const choose = () => {
    if (host.value!.clientWidth < 600) showDetails.value = false;
    if (onChoose) { onChoose(); return; }
    clearPlaceTooltips();
    selectedPlace.value = "";
    selectArea(feature);
    if (layer.getBounds?.().isValid()) fitBounds(layer.getBounds(), true);
    contextTooltip = layer;
    layer.bindTooltip(textNode(label), { permanent: true, direction: "center", className: "note-map-tooltip" }).openTooltip();
  };
  layer.on("click", choose);
  const highlight = () => {
    hoverLayer.clearLayers();
    if (feature && selectedArea.value !== feature.properties.title)
      drawOutline(feature, hoverLayer, { color: styleTokens().mark, weight: 1.6, opacity: 0.8 }, "mapSelection");
  };
  const leave = () => hoverLayer.clearLayers();
  if (feature) layer.on("mouseover", highlight).on("mouseout remove", leave);
  const decorate = () => {
    const element = layer.getElement();
    if (!element) return;
    if (feature) {
      element.dataset.territory = feature.properties.id || label;
      leaflet.DomEvent.on(element, "focus", highlight).on(element, "blur", leave);
    }
    element.setAttribute("tabindex", "0");
    element.setAttribute("role", "button");
    element.setAttribute("aria-label", `选择${label}`);
    leaflet.DomEvent.on(element, "keydown", (event: KeyboardEvent) => {
      if (event.key !== "Enter" && event.key !== " ") return;
      leaflet.DomEvent.stop(event);
      choose();
    });
  };
  layer.on("add", decorate);
  decorate();
  return { choose, highlight, leave };
}
function clearEventLayers() {
  clearPlaceTooltips();
  clearAreaSelection();
  placeLayer?.clearLayers();
  placeLayers.clear();
}
function clearLayers() {
  clearEventLayers();
  landLayer?.clearLayers();
  backgroundLayer?.clearLayers();
  hydroLayer?.clearLayers();
  settlementLayer?.clearLayers();
  labelLayer?.clearLayers();
  labelMarkers.length = 0;
  allBounds = territoryBounds = coreBounds = null;
  renderedLand = renderedTerritory = renderedHydro = renderedSettlements = renderedEvents = "";
  eventBounds = null;
  territoryNames.value = [];
  capitals.value = [];
  comparisons.value = [];
}
function detailsInset() {
  if (!props.expanded || !showDetails.value || !host.value || host.value.clientWidth < 600) return 0;
  const panel = host.value.closest(".note-map-section")?.querySelector(".note-map-details");
  return panel ? panel.getBoundingClientRect().width + 66 : 0;
}
function fitBounds(bounds: any, selected = false) {
  if (bounds.getSouthWest().equals(bounds.getNorthEast())) {
    map.setView(bounds.getCenter(), DEFAULT_ZOOM, { animate: false });
  } else {
    // Fit both dimensions without a fixed zoom ceiling or asymmetric margins.
    // Leaflet preserves the projection's aspect ratio; zoomSnap: 0 avoids rounding down.
    const size = map.getSize();
    const inset = selected ? detailsInset() : 0;
    const padding = selected ? [(size.x - inset) / 8, size.y / 8] : FIT_PADDING;
    map.fitBounds(bounds, { paddingTopLeft: padding,
      paddingBottomRight: [padding[0] + inset, padding[1]], animate: false });
  }
}
function fit(complete = false) {
  if (!map) return;
  if (!complete && coreBounds?.isValid()) {
    fitBounds(coreBounds, true);
    return;
  }
  if (allBounds?.isValid()) fitBounds(allBounds);
  else if (props.note.geo?.scope === "china" || props.note.historyTrack === "china" || props.note.id.startsWith("历史/中国史/"))
    map.setView([34, 108], DEFAULT_ZOOM, { animate: false });
  else map.fitWorld({ animate: false });
}
function arrangeLabels() {
  if (!map || !host.value) return;
  const boxes: { x: number; y: number; width: number }[] = [];
  const sorted = labelMarkers.toSorted((a, b) => b.priority - a.priority);
  const width = host.value.clientWidth;
  const height = host.value.clientHeight;
  const labels = sorted.map(item => ({ ...item, element: item.marker.getElement() })).filter(item => item.element);
  // Batch size writes, then measurements, then placement writes to avoid layout thrashing.
  for (const { element } of labels) element.firstElementChild.style.maxWidth = `${Math.min(150, width - 56)}px`;
  const measured = labels.map(item => ({ ...item, labelWidth: item.element.firstElementChild.getBoundingClientRect().width }));
  for (const { element, position, labelWidth } of measured) {
    const point = map.latLngToContainerPoint(position);
    if (point.x < 0 || point.x > width || point.y < 0 || point.y > height) {
      element.style.visibility = "hidden";
      continue;
    }
    const candidates = [
      { x: point.x - labelWidth / 2, y: point.y - 11 },
      { x: point.x + 9, y: point.y - 11 },
      { x: point.x - labelWidth - 9, y: point.y - 11 },
      { x: point.x - labelWidth / 2, y: point.y + 10 },
      { x: point.x - labelWidth / 2, y: point.y - 31 },
    ];
    const placement = candidates.find(({ x, y }) => x >= 4 && x + labelWidth <= width - 4 && y >= 4 && y < height - 25 &&
      // Leave the top-right map controls unobscured.
      !(x + labelWidth > width - 52 && y < 145) && !(props.explorer && x + labelWidth > width - 145 && y < 50) &&
      !boxes.some((b) => x < b.x + b.width + 5 && x + labelWidth + 5 > b.x && Math.abs(y - b.y) < 23));
    element.style.visibility = placement ? "visible" : "hidden";
    if (placement) {
      element.style.marginLeft = `${placement.x - point.x}px`;
      element.style.marginTop = `${placement.y - point.y}px`;
      boxes.push({ ...placement, width: labelWidth });
    }
  }
}
function labelAt(position: any, feature: any, actions: ReturnType<typeof bindAreaSelection>) {
  const p = feature.properties;
  const label = document.createElement("button");
  label.type = "button";
  label.textContent = p.title;
  label.title = p.sourceTitle ? "原图标作“" + p.sourceTitle + "”，名称与位置不符" : p.originalName || p.title;
  label.className = "note-map-label-text note-map-territory-label";
  label.dataset.territory = p.id;
  label.dataset.role = p.role || "world";
  leaflet.DomEvent.disableClickPropagation(label);
  label.addEventListener("click", event => { event.stopPropagation(); actions.choose(); });
  label.addEventListener("mouseenter", actions.highlight);
  label.addEventListener("focus", actions.highlight);
  label.addEventListener("mouseleave", actions.leave);
  label.addEventListener("blur", actions.leave);
  const marker = leaflet.marker(position, {
    icon: leaflet.divIcon({ html: label, className: "note-map-label", iconSize: [150, 22], iconAnchor: [0, 11] }),
    interactive: false, keyboard: false, pane: "mapLabels",
  }).addTo(labelLayer);
  labelMarkers.push({ marker, position, priority: isCore(feature) ? 2 : p.role === "neighbor" ? 0 : 1 });
}
function focusPlace(item: any, preserveView = false) {
  clearPlaceTooltips();
  selectedPlace.value = item.key;
  const layer = placeLayers.get(selectedPlace.value);
  if (!layer || !map) return;
  clearAreaSelection();
  if (layer.getLatLng) {
    if (!preserveView) {
      map.setView(layer.getLatLng(), props.explorer ? 5 : POINT_ZOOM, { animate: false });
      const inset = detailsInset();
      if (inset) map.panBy([inset / 2, 0], { animate: false });
    }
  } else if (layer.getBounds?.().isValid()) {
    selectArea(item.variant?.feature);
    if (!preserveView) fitBounds(layer.getBounds(), true);
  }
  layer.bindTooltip(textNode(props.explorer && props.note.historyId ? `${props.note.title} · ${item.label}` : item.label), { permanent: true, className: "note-map-tooltip", direction: layer.getLatLng ? "top" : "center" }).openTooltip();
}
async function render() {
  const serial = ++generation;
  const focusRequest = props.focusRequest;
  if (!alive || !map) return;
  if (!props.explorer) clearLayers();
  failures.value = [];
  busy.value = false;
  if (!props.enabled) return;
  // Share in-flight resources across years; generation checks discard stale renders.
  request ||= new AbortController();
  const signal = request.signal;
  const { historical: historicalMap, reference, landPath, geometryPath, paths, china } = mapContext.value;
  const year = selectedYear.value;
  busy.value = true;
  const resources = new Map<string, any>();
  const failed: string[] = [];
  const missing = [...new Set(paths)].filter(path => {
    if (!cache.has(path)) return true;
    resources.set(path, cachedGeojson(path));
    return false;
  });
  const useWorld = world.value;
  const loadWorld = useWorld || (canCompare.value && compareSites.value);
  const clio = loadWorld ? loadClioWorld(year, (path: string) => geojson(path, signal)).catch((error: any) => {
    if (error.name !== "AbortError") failed.push(clioSource.id);
    return null;
  }) : null;
  if (missing.length) await Promise.all(missing.map(async (path) => {
    try { resources.set(path, await geojson(path, signal)); }
    catch (error: any) { if (error.name !== "AbortError") failed.push(path); }
  }));
  if (serial !== generation || !alive || signal.aborted) return;
  const worldMap = await clio;
  if (serial !== generation || !alive || signal.aborted) return;
  const colors = styleTokens();
  const land = resources.get(landPath);
  if (renderedLand !== landPath || !land) {
    landLayer.clearLayers();
    if (land) leaflet.geoJSON(land, {
      interactive: false, className: "note-map-land", smoothFactor: 0.6,
      style: { weight: 0.7, fillOpacity: 1 },
    }).addTo(landLayer);
    renderedLand = land ? landPath : "";
  }
  allBounds = leaflet.latLngBounds([]);
  const loaded = useWorld ? worldMap : geometryPath && resources.get(geometryPath);
  const rawBackground = historicalMap && loaded ? { ...loaded, features: loaded.features.map(reviewedTerritory) } : loaded;
  const background = reference && rawBackground ? { ...rawBackground, features: rawBackground.features.map((feature: any) => ({ ...feature,
    properties: { ...feature.properties, title: feature.properties.displayName || feature.properties.NAME_ZH || feature.properties.NAME || feature.properties.shapeName,
      layer: china ? "region" : "polity" } })) } : rawBackground;
  const territoryKey = JSON.stringify([excluded.value, background ? useWorld ? ["clio", year] : geometryPath : null,
    showRegions.value, showNeighbors.value, colors.border]);
  const territoryChanged = territoryKey !== renderedTerritory;
  if (territoryChanged) {
    clearSelection();
    backgroundLayer.clearLayers();
    labelLayer.clearLayers();
    labelMarkers.length = 0;
    territoryBounds = null;
    coreBounds = leaflet.latLngBounds([]);
    // Names in the world and modern layers cannot establish Jiangshan event bindings.
    hasRegions.value = background?.features.some((f: any) => f.properties.layer === "region") ?? false;
    hasIndirect.value = background?.features.some((f: any) => f.properties.role === "protectorate") ?? false;
    hasNeighbors.value = background?.features.some((f: any) => f.properties.role === "neighbor") ?? false;
    const visible = (background?.features || []).filter(({properties: p}: any) =>
      !excluded.value.includes(p.title) && (showRegions.value || p.layer !== "region") && (showNeighbors.value || p.role !== "neighbor"));
    areaFeatures.value = historicalMap ? visible : [];
    const names: typeof territoryNames.value = [];
    if (background) {
      const order = (f: any) => f.properties.role === "neighbor" ? 0 : f.properties.layer === "region" ? 2 : 1;
      const territories = leaflet.geoJSON({type: "FeatureCollection", features: visible.toSorted((a: any, b: any) => order(a) - order(b))}, {
        bubblingMouseEvents: false, smoothFactor: 0.35,
        style: (feature: any) => {
          const p = feature.properties;
          const neighbor = p.role === "neighbor";
          const palette = ["#ba8152", "#789c89", "#ac8984", "#7a98ac", "#c1a063", "#9586a8", "#96a264"];
          const hue = [...p.title || ""].reduce((n, char) => n * 31 % 997 + char.charCodeAt(0), 0);
          return { stroke: false, fill: true, noClip: neighbor || (p.role === "rival" && territoryOutline(feature).clipped.length > 0),
            fillColor: isCore(feature) || useWorld ? palette[hue % palette.length] : colors.border,
            fillOpacity: neighbor ? 0.085 : p.layer === "region" ? 0.04 : p.role === "protectorate" ? 0.11 : 0.25,
            className: "note-map-territory" };
        },
        onEachFeature(feature: any, layer: any) {
          const p = feature.properties;
          const name = `${p.title} · ${territoryKind(p)}`;
          const actions = bindAreaSelection(feature, layer, name);
          const id = p.id ?? name;
          names.push({id, name, choose: actions.choose});
          if (isCore(feature)) coreBounds.extend(layer.getBounds());
          if (p.role === "neighbor" || p.role === "rival") layer.on("add", () => fadeCrop(layer, feature));
          if (p.role !== "neighbor") {
            const indirect = p.role === "protectorate" || p.layer === "region";
            drawOutline(feature, backgroundLayer, { color: colors.border,
              weight: indirect ? 0.85 : useWorld ? 0.95 : 1.35, opacity: indirect ? 0.8 : 1,
              dashArray: indirect ? "4 3" : undefined, className: "note-map-boundary" });
          }
          if (props.expanded && p.layer === "polity" && p.anchor) {
            const anchor = territoryAnchor(feature);
            if (anchor) labelAt(leaflet.latLng(anchor[1], anchor[0]), feature, actions);
          }
        },
      }).addTo(backgroundLayer);
      territoryBounds = territories.getBounds();
    }
    territoryNames.value = names;
    renderedTerritory = territoryKey;
  }
  if (territoryBounds?.isValid()) allBounds.extend(territoryBounds);
  map.getPane("mapLabels").hidden = !showNames.value;
  const hydro = resources.get(jiangshanSource.hydro);
  const hydroFeatures = hydro?.features.filter((f: any) => visibleAt(f.properties, year)) || [];
  const hydroKey = JSON.stringify([hydroFeatures.map((f: any) => hydro.features.indexOf(f)), colors.border, colors.surface]);
  if (hydroKey !== renderedHydro) {
    hydroLayer.clearLayers();
    if (hydroFeatures.length) leaflet.geoJSON({ type: "FeatureCollection", features: hydroFeatures }, {
      style: { color: "#6c9eb9", weight: 0.95, opacity: 0.72, fillColor: colors.surface, fillOpacity: 1 },
      pane: "mapHydro",
      interactive: false,
    }).addTo(hydroLayer);
    renderedHydro = hydroKey;
  }
  const cities = historicalMap && showSettlements.value ? mapSettlementsAt(year) : [];
  const comparing = Boolean(canCompare.value && compareSites.value && worldMap && background);
  const settlementKey = JSON.stringify([cities.map((city: any) => [city.coord, city.ancient, city.modern, city.isCapital, city.seat]),
    comparing ? year : null, colors.surface, colors.border]);
  if (settlementKey !== renderedSettlements) {
    clearPlaceTooltips();
    settlementLayer.clearLayers();
    const rows: typeof comparisons.value = [];
    const seats: typeof capitals.value = [];
    const comparisonFeatures = comparing ? background.features.filter((f: any) => !excluded.value.includes(f.properties.title)) : [];
    for (const city of cities) {
      const position = leaflet.latLng(city.coord[1], city.coord[0]);
      const name = city.ancient + (city.isCapital ? city.seat ? " · " + city.seat + "国都城" : " · 都城" : "") + (city.modern && city.modern !== city.ancient ? " · 今" + city.modern : "");
      const dot = leaflet.circleMarker(position, { pane: "mapCities", radius: city.isCapital ? 5 : 3,
        color: colors.surface, weight: 1.2, fillColor: city.isCapital ? "#a45b36" : colors.border,
        fillOpacity: 0.95, bubblingMouseEvents: false, className: "note-map-city" }).addTo(settlementLayer);
      const choose = () => {
        clearSelection();
        if (host.value!.clientWidth < 600) showDetails.value = false;
        contextTooltip = dot;
        map.setView(position, Math.max(map.getZoom(), 6), { animate: false });
        if (detailsInset()) map.panBy([detailsInset() / 2, 0], { animate: false });
        dot.bindTooltip(textNode(name), { permanent: true, direction: "top", className: "note-map-tooltip" }).openTooltip();
      };
      bindAreaSelection(null, dot, name, choose);
      if (city.isCapital) seats.push({ name: city.ancient, choose });
      if (comparing) rows.push({city: city.ancient, local: siteCoverage(comparisonFeatures, city.coord),
        world: siteCoverage(worldMap!.features, city.coord), choose });
    }
    comparisons.value = rows;
    capitals.value = seats;
    renderedSettlements = settlementKey;
  }
  const eventKey = JSON.stringify([props.note.id, showEvents.value, colors.mark, colors.surface, places.value.map((item: any) =>
    [item.key, item.label, item.variant?.id, item.variant?.coordinates, item.variant?.feature ? territoryKey : null])]);
  const eventsChanged = eventKey !== renderedEvents;
  if (eventsChanged) {
    clearEventLayers();
    eventBounds = leaflet.latLngBounds([]);
  }
  if (eventsChanged && showEvents.value) for (const item of places.value) {
    const v = item.variant;
    if (!v) continue;
    let layer: any;
    if (v.coordinates) {
      const labelPosition = leaflet.latLng(v.coordinates[1], v.coordinates[0]);
      // A transparent outer marker supplies a larger target than the visible dot.
      layer = leaflet.circleMarker(labelPosition, {
        pane: "mapEvents", radius: 13, weight: 0, fillOpacity: 0, fill: true, bubblingMouseEvents: false,
      }).addTo(placeLayer);
      leaflet.circleMarker(labelPosition, {
        pane: "mapEvents", radius: 4.5, color: colors.surface, weight: 2, fillColor: colors.mark,
        fillOpacity: 1, interactive: false,
      }).addTo(placeLayer);
      eventBounds.extend(labelPosition);
    } else if (v.feature) {
      layer = leaflet.geoJSON(v.feature, {
        bubblingMouseEvents: false,
        style: { stroke: false, fillColor: colors.mark, fillOpacity: 0.16, className: "note-map-territory" },
        onEachFeature(feature: any, featureLayer: any) {
          bindAreaSelection(feature, featureLayer, item.label, () => focusPlace(item));
          if (territoryOutline(feature).clipped.length) {
            featureLayer.options.noClip = true;
            featureLayer.on("add", () => fadeCrop(featureLayer, feature));
          }
        },
      }).addTo(placeLayer);
      drawOutline(v.feature, placeLayer, { color: colors.mark, weight: 2 }, "mapSelection");
      if (layer.getBounds().isValid()) {
        eventBounds.extend(layer.getBounds());
      }
    }
    if (!layer) continue;
    const key = item.key;
    placeLayers.set(key, layer);
    if (v.coordinates) bindAreaSelection(null, layer, item.label, () => focusPlace(item));
  }
  renderedEvents = eventKey;
  if (eventBounds?.isValid()) allBounds.extend(eventBounds);
  failures.value = failed;
  busy.value = false;
  await nextTick();
  if (serial !== generation || !alive) return;
  const selected = defaultMapPlace(places.value, props.note, selectedPlace.value);
  // Year changes update content only. Explicit event selection may reposition the map.
  const preserveView = renderedWorld === useWorld && preserveHistoryMapView({
    explorer: props.explorer, hasRendered, year, focusYear: props.focusYear, focusRequest, renderedFocusRequest,
  });
  renderedWorld = useWorld;
  if (selected && showEvents.value) {
    if (eventsChanged || territoryChanged || !preserveView) focusPlace(selected, preserveView);
  } else { selectedPlace.value = ""; if (!preserveView) fit(); }
  hasRendered = true;
  renderedFocusRequest = focusRequest;
  if (territoryChanged || !preserveView || showNames.value) arrangeLabels();
  if (territoryChanged) prefetchNeighbors();
}
function scheduleRender() {
  generation++;
  busy.value = props.enabled;
  if (renderFrame) return;
  renderFrame = requestAnimationFrame(() => {
    renderFrame = 0;
    if (alive) void render();
  });
}
watch([rawPlaces, selectedYear, selectedVariants, showRegions, showSettlements, showNeighbors, showHydro, compareSites, showNames, showEvents, world, () => props.enabled, () => props.focusRequest], () => {
  if (map) scheduleRender();
  else if (alive && host.value) void initializeMap();
}, { flush: "post", deep: true });

watch(showSettlements, value => { if (!value) compareSites.value = false; });
watch(showDetails, async () => {
  await nextTick();
  const selected = showEvents.value && places.value.find((p: any) => p.key === selectedPlace.value && p.variant);
  if (selected) focusPlace(selected, Boolean(props.explorer && hasRendered));
});
function retry() {
  if (map) void render();
  else void initializeMap();
}
async function initializeMap() {
  if (initializing || map || !alive || !host.value) return;
  initializing = true;
  busy.value = true;
  failures.value = [];
  try {
    leaflet = await import("leaflet");
    if (!alive || !host.value) return;
    map = leaflet.map(host.value, {
      zoomAnimation: !reduced(), markerZoomAnimation: !reduced(), inertia: !reduced(),
      zoomControl: false, attributionControl: false, fadeAnimation: false, scrollWheelZoom: Boolean(props.expanded),
      minZoom: -3, maxZoom: MAX_ZOOM, zoom: DEFAULT_ZOOM, zoomSnap: 0, worldCopyJump: false,
      maxBounds: [[-75, -180], [85, 180]], maxBoundsViscosity: 0.8,
    });
    map.setView([34, 108], DEFAULT_ZOOM);
    for (const [name, z] of [["mapHydro", "405"], ["mapCities", "410"], ["mapEvents", "420"]]) {
      map.createPane(name).style.zIndex = z;
    }
    map.createPane("mapSelection");
    map.getPane("mapSelection").style.zIndex = "430";
    map.getPane("mapSelection").style.pointerEvents = "none";
    map.createPane("mapLabels");
    map.getPane("mapLabels").style.zIndex = "450";
    landLayer = leaflet.layerGroup().addTo(map);
    backgroundLayer = leaflet.layerGroup().addTo(map);
    hydroLayer = leaflet.layerGroup().addTo(map);
    settlementLayer = leaflet.layerGroup().addTo(map);
    labelLayer = leaflet.layerGroup().addTo(map);
    placeLayer = leaflet.layerGroup().addTo(map);
    selectionLayer = leaflet.layerGroup().addTo(map);
    hoverLayer = leaflet.layerGroup().addTo(map);
    map.on("click", clearSelection);
    map.on("moveend zoomend", arrangeLabels);
    observer = new ResizeObserver(() => {
      if (props.enabled && host.value?.clientWidth) {
        map.invalidateSize();
        const selected = showEvents.value && places.value.find((p: any) => p.key === selectedPlace.value && p.variant);
        if (selected) focusPlace(selected, Boolean(props.explorer && hasRendered));
        else if (!props.explorer || !hasRendered) fit();
        arrangeLabels();
      }
    });
    observer.observe(host.value);
    await render();
  } catch {
    map?.remove(); map = undefined;
    if (alive) { busy.value = false; failures.value = ["map-engine"]; }
  } finally { initializing = false; }
}
onMounted(() => { alive = true; void initializeMap(); });
// CSS classes style the geographic layers; recreate JS-styled marks on theme changes.
let themeObserver: MutationObserver | undefined;
onMounted(() => {
  themeObserver = new MutationObserver(scheduleRender);
  themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
});
onBeforeUnmount(() => {
  alive = false; generation++; request?.abort(); observer?.disconnect(); themeObserver?.disconnect();
  cancelAnimationFrame(renderFrame); clearTimeout(prefetchTimer);
  map?.remove(); cache.clear(); pendingResources.clear();
});
</script>

<template>
  <section v-show="expanded || hasGeometry" :class="['note-map-section', { 'note-map-expanded': expanded, 'note-map-explorer': explorer }]" :aria-label="expanded ? note.title + '的大图地图' : '关联地点地图'">
    <h2 v-if="!expanded">关联地点</h2>
    <div class="note-map-time">
      <strong v-if="expanded && !explorer" class="note-map-workspace-title"><Icon name="locate" :size="16" />{{ note.title }} · 地图</strong>
      <span v-if="!explorer">{{ timeLabel(time) }}</span>
      <label v-if="!explorer && years.length > 1">
        <span class="note-map-sr-only">地图显示年代</span>
        <select v-model="selectedYear" aria-label="地图显示年代">
          <option v-if="!time" :value="null">选择年代</option>
          <option v-for="year in years" :key="year" :value="year">{{ yearLabel(year) }}</option>
        </select>
      </label>
      <label v-if="expanded && !explorer" class="note-map-year-input"><span>指定年份</span><input :value="selectedYear" type="number" step="1" aria-label="指定地图年份" placeholder="如 650" @input="setYear" /></label>
      <button v-if="expanded" type="button" class="note-map-details-toggle" :aria-pressed="showDetails" @click="showDetails = !showDetails"><Icon name="settings" :size="15" />地图详情</button>
    </div>
    <div class="note-map-frame" :aria-busy="busy">
      <div ref="host" class="note-map-canvas" role="region" aria-label="历史地点地图，可用方向键平移、加减号缩放，0 或 Home 适应视图；关联地点见地图详情" @keydown="mapKeydown" />
      <div class="note-map-controls" aria-label="地图操作">
        <button v-if="!expanded && openMapWorkspace" type="button" aria-label="查看大图" title="查看大图" @click="openMapWorkspace(note, currentView())"><Icon name="locate" :size="14" /></button>
        <button type="button" aria-label="放大地图" title="放大" @click="map?.zoomIn()"><Icon name="plus" :size="14" /></button>
        <button type="button" aria-label="缩小地图" title="缩小" @click="map?.zoomOut()"><Icon name="minus" :size="14" /></button>
        <button v-if="historical && expanded" type="button" aria-label="聚焦主要政权" title="聚焦主要政权（Home）" @click="clearSelection(); fit()"><Icon name="locate" :size="14" /></button>
        <button type="button" aria-label="显示完整疆域与全部关联地点" title="显示完整疆域与全部地点" @click="clearSelection(); fit(true)"><Icon name="fit" :size="14" /></button>
      </div>
      <div v-if="busy" class="note-map-loading" role="status">正在载入地理数据…</div>
      <div v-if="explorer && note.historyId" class="note-map-event-callout" aria-live="polite"><strong>{{ note.title }}</strong><span>{{ !showEvents ? '已隐藏事件地点' : visiblePlaces.length ? '已显示可定位的关联地点' : '当前事件暂无可定位地点' }}</span><button type="button" @click="emit('open', note, $event)">阅读事件笔记</button></div>
      <div class="note-map-attribution">
        <template v-if="world || (canCompare && compareSites)"><a :href="withBase(clioSource.documentation)" target="_blank" rel="noopener">Cliopatria · Seshat</a> · <a :href="clioSource.licenseUrl" target="_blank" rel="noopener">CC BY 4.0</a> · </template>
        <a :href="withBase(historical ? '/history/sources/jiangshan/SOURCES.md' : '/geo/SOURCES.md')" target="_blank" rel="noopener">地图资料</a> · <a href="https://leafletjs.com" target="_blank" rel="noopener">Leaflet</a>
      </div>
    </div>
    <div v-show="!expanded || showDetails" class="note-map-details" @keydown.esc.stop="showDetails = false">
    <div v-if="explorer && mapContext.china && clioYearSupported(selectedYear)" class="note-map-switch" aria-label="疆域图源">
      <button type="button" :aria-pressed="!world" @click="emit('change-source', false)">{{ historical || canUseJiangshan ? '江山地图' : selectedYear! >= 1949 ? '现代参照' : '地理底图' }}</button>
      <button type="button" :aria-pressed="world" @click="emit('change-source', true)">世界政权</button>
    </div>
    <div v-if="expanded && !hasGeometry && note.historyId" class="note-map-caption" role="status">
      <span>当前事件暂无可定位地点。</span>
    </div>
    <p v-if="failures.length" class="note-map-error" role="status">
      部分地图资源未载入，离线时可能尚未缓存。地点列表仍可使用。
      <button type="button" @click="retry">重试</button>
    </p>
    <div v-if="expanded && (historical || world || hasRegions || hasGeometry)" class="note-map-layers" aria-label="地图图层">
      <label v-if="historical || world"><input v-model="showNames" type="checkbox" />政权名称</label>
      <label v-if="hasNeighbors"><input v-model="showNeighbors" type="checkbox" />周边势力</label>
      <label v-if="hasRegions"><input v-model="showRegions" type="checkbox" />一级区划</label>
      <label v-if="historical"><input v-model="showHydro" type="checkbox" />河流与湖泊</label>
      <label v-if="historical"><input v-model="showSettlements" type="checkbox" />聚落与都城</label>
      <label v-if="hasGeometry"><input v-model="showEvents" type="checkbox" />事件地点</label>
      <label v-if="canCompare"><input v-model="compareSites" type="checkbox" @change="compareSites && (showSettlements = true)" />古城位置对照</label>
    </div>
    <div v-if="expanded" class="note-map-legend" aria-label="地图图例">
      <span v-if="historical || world"><i class="note-map-polity" />政权示意</span>
      <span v-if="hasNeighbors && showNeighbors"><i class="note-map-neighbor" />周边活动范围</span>
      <span v-if="hasIndirect"><i class="note-map-context" />间接管辖</span>
      <span v-if="hasRegions && showRegions"><i class="note-map-context" />一级区划</span>
      <span v-if="historical && showSettlements"><i class="note-map-capital" />都城</span>
      <span v-if="historical && showSettlements"><i class="note-map-settlement" />聚落</span>
      <span v-if="hasGeometry && showEvents"><i class="note-map-dot" />事件地点</span>
    </div>
    <div v-if="comparisons.length && canCompare && compareSites && showSettlements" class="note-map-comparison">
      <p>同一坐标在两套图上的落区，仅供对照。空白不代表无人管辖。</p>
      <table><thead><tr><th>古城</th><th>江山</th><th>世界政权</th></tr></thead>
        <tbody><tr v-for="(row, i) in comparisons" :key="i"><th><button type="button" @click="row.choose">{{ row.city }}</button></th><td>{{ row.local }}</td><td>{{ row.world }}</td></tr></tbody>
      </table>
    </div>
    <details v-if="expanded && capitals.length" class="note-map-territories">
      <summary>都城 · {{ capitals.length }}</summary>
      <ul aria-label="当前都城"><li v-for="(city, i) in capitals" :key="i"><button type="button" @click="city.choose">{{ city.name }}</button></li></ul>
    </details>
    <details v-if="expanded && territoryNames.length" class="note-map-territories">
      <summary>政权与区划 · {{ territoryNames.length }}</summary>
      <ul aria-label="地图区域名称"><li v-for="area in territoryNames" :key="area.id"><button type="button" @click="area.choose">{{ area.name }}</button></li></ul>
    </details>
    <ul v-if="showEvents" class="note-map-places" aria-label="关联地点列表">
      <li v-for="item in visiblePlaces" :key="item.key" :class="{ 'is-selected': selectedPlace === item.key }">
        <div class="note-map-place-row">
          <button type="button" class="note-map-place-focus" :disabled="!item.variant" :aria-pressed="selectedPlace === item.key" :aria-label="'在地图上定位' + item.label" @click="focusPlace(item)">
            <i :class="item.place?.kind === 'point' || !item.place ? 'note-map-dot' : 'note-map-area'" />
            <span>{{ item.label }}<small v-if="item.role === 'occurrence'" class="note-map-occurrence">发生地</small></span>
          </button>
          <button v-if="item.note" type="button" class="note-map-open" :aria-label="'打开' + item.note.title + '笔记'" title="打开地点笔记" @click="emit('open', item.note, $event)"><Icon name="forward" :size="14" /></button>
        </div>
        <label v-if="item.candidates.length > 1" class="note-map-variant">
          <span>同名地点</span>
          <select v-model="selectedVariants[item.key]" :aria-label="item.name + '的同名地点'">
            <option :value="undefined">请选择地点</option>
            <option v-for="variant in item.candidates" :key="variant.id" :value="variant.id">{{ variant.name }}{{ variant.modern ? ' · 今' + variant.modern : '' }}</option>
          </select>
        </label>
        <small v-if="item.missing" class="note-map-place-detail">{{ item.missing }}</small>
      </li>
    </ul>
    <details class="note-map-sources">
      <summary>数据来源与精度</summary>
      <p v-if="historical">{{ historical.title }}</p>
      <p>{{ snapshotNote }}</p>
      <p v-if="historical">实线表示主要政权的阶段轮廓。周边范围在图幅边缘淡出。空白处缺少资料，不能据此判定归属。河湖按来源的有效期显示。</p>
      <p v-if="historical?.id === 's_zhanguo_a'">新郑的郑都标记据<a :href="zhengSource" target="_blank" rel="noopener">郑州市文物局</a>补入。</p>
      <p v-if="historical?.id === 's_zhanguo_a1'">魏迁大梁有不同纪年。地图采用前 364 年，事件笔记以公元前 361 年为检索节点。</p>
      <p v-if="areaFeatures.some(feature => feature.properties.sourceTitle)">南印度区域的上游名称与位置不符，仅作地理参照。</p>
      <p v-if="excluded.length">已隐藏早于参考年代的政权。{{ excluded.join("、") }}</p>
      <p v-if="explorer"><a :href="withBase('/geo/SOURCES.md')" target="_blank" rel="noopener">Natural Earth 1:5000 万</a> · 现代海岸参考</p>
      <p v-if="world || (canCompare && compareSites)"><a :href="withBase(clioSource.documentation)" target="_blank" rel="noopener">Cliopatria 分期、处理与许可</a></p>
      <p v-for="accuracy in placeAccuracy" :key="accuracy">{{ accuracy }}</p>
      <p v-if="note.geo?.bindingStatus === 'uncertain'">地点或古址存在考证，具体范围以笔记说明为准。</p>
      <p v-if="note.geo?.locationNote"><strong>笔记中的地点说明</strong><span>{{ note.geo.locationNote }}</span></p>
      <p v-for="source in sourceList" :key="source.source.url"><a :href="source.source.url" target="_blank" rel="noopener">{{ source.source.title }}</a></p>
      <a v-if="historical || hasGeometry" :href="withBase('/history/sources/jiangshan/SOURCES.md')" target="_blank" rel="noopener">数据版本、许可与处理说明</a>
    </details>
    </div>
    <div v-if="expanded" class="note-map-workspace-caption"><span>{{ hasGeometry ? countLabel + "关联地点" : territoryNames.length ? territoryNames.length + " 个地图区域" : "地理参照" }}</span><span>拖动平移 · 滚轮缩放 · 方向键移动</span><span v-if="failures.length" role="status">部分资源未载入 <button type="button" @click="retry">重试</button></span></div>
  </section>
</template>

<style>
.note-map-expanded { position: relative; display: grid; grid-template: auto minmax(0, 1fr) auto / minmax(0, 1fr); height: 100%; min-height: 0; margin: 0 !important; }
.note-map-expanded .note-map-time { grid-area: 1 / 1; justify-content: flex-start; gap: 10px; margin: 0; padding: 10px 14px; border-bottom: 1px solid var(--vault-border); }
.note-map-workspace-title { display: inline-flex; align-items: center; gap: 6px; margin-right: auto; color: var(--vault-text); font-size: 12px; font-weight: 500; }
.note-map-details-toggle { display: inline-flex; align-items: center; gap: 5px; padding: 5px 7px; border: 1px solid var(--vault-border); border-radius: var(--notes-radius-sm); }
.note-map-details-toggle[aria-pressed="true"] { background: var(--notes-selected); color: var(--notes-accent); }
.note-map-expanded .note-map-frame { grid-area: 2 / 1; height: auto; min-height: 0; border: 0; border-radius: 0; }
.note-map-expanded .note-map-details { grid-area: 2 / 1; position: relative; z-index: 3; justify-self: end; align-self: start; max-height: calc(100% - 24px); min-height: 0; margin: 12px 54px 12px 12px; width: min(300px, calc(100% - 80px)); overflow: auto; padding: var(--notes-space-4); box-shadow: var(--notes-drawer-shadow); border: 1px solid var(--vault-border); border-radius: var(--notes-radius-md); background: var(--vault-bg); }
.note-map-workspace-caption { grid-area: 3 / 1; display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 6px 16px; padding: 8px 14px; border-top: 1px solid var(--vault-border); color: var(--vault-detail-muted); font-size: 11px; }
.note-map-workspace-caption button { text-decoration: underline; }
.note-map-layers { display: flex; flex-wrap: wrap; gap: 12px; padding: 0 8px 10px; font-size: 11px; color: var(--vault-detail-muted); }
.note-map-layers label { display: inline-flex; align-items: center; gap: 5px; }
.note-map-year-input { display: inline-flex; align-items: center; gap: 5px; }
.note-map-year-input input { width: 76px; border: 1px solid var(--vault-border, var(--vp-c-divider)); border-radius: var(--notes-radius-sm); padding: 3px 5px; background: var(--vault-bg, var(--vp-c-bg)); color: inherit; font: inherit; }
.note-map-layers input { accent-color: var(--map-mark); }
.note-map-section {
  --map-water: #edf0f2;
  --map-land: #f8f7f3;
  --map-coast: #c2c5c0;
  --map-boundary: #918575;
  --map-mark: #7852ee;
  margin: 0 0 22px;
  color: var(--vault-text);
}
.dark .note-map-section {
  --map-water: #252c32;
  --map-land: #333631;
  --map-coast: #626961;
  --map-boundary: #a79983;
  --map-mark: #9085e9;
}
.note-map-time {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 5px;
  margin: 0 8px 9px;
  color: var(--vault-detail-muted);
  font-size: 11px;
  font-variant-numeric: tabular-nums;
}
.vault-shell .note-map-section select {
  min-width: 0;
  max-width: 100%;
  padding: 3px 5px;
  border: 1px solid var(--vault-border);
  border-radius: var(--notes-radius-sm);
  background: var(--vault-bg);
  color: var(--vault-text);
  font-size: 11px;
}
.note-map-frame {
  position: relative;
  height: 218px;
  overflow: hidden;
  border: 1px solid var(--vault-border);
  border-radius: var(--notes-radius-md);
  isolation: isolate;
}
.note-map-canvas {
  width: 100%;
  height: 100%;
  background: var(--map-water);
  font-family: var(--vp-font-family-base);
  z-index: 0;
}
.note-map-land { fill: var(--map-land); stroke: var(--map-coast); }
/* SVG outlines use the element's bounding rectangle; use the geographic path instead. */
.note-map-section .leaflet-interactive:focus { outline: none; }
.note-map-section .leaflet-interactive:not(.note-map-territory):focus-visible { stroke: var(--map-mark); stroke-width: 3px; }
.note-map-selected-contour { pointer-events: none; stroke-linejoin: round; stroke-linecap: round; }
.note-map-controls {
  position: absolute;
  top: 8px;
  right: 8px;
  display: grid;
  z-index: 1;
  padding: 2px;
  border: 1px solid var(--vault-border);
  border-radius: var(--notes-radius-sm);
  background: var(--vault-bg);
}
.vault-shell .note-map-controls button {
  display: grid;
  place-items: center;
  width: var(--notes-control-sm);
  height: var(--notes-control-sm);
  border-radius: var(--notes-radius-sm);
}
.vault-shell .note-map-controls button:hover { background: var(--vault-hover); }
.note-map-attribution {
  position: absolute;
  bottom: 0;
  right: 0;
  z-index: 1;
  padding: 2px 5px;
  background: var(--vault-bg);
  color: var(--vault-detail-muted);
  font-size: 9px;
}
.note-map-attribution a { color: inherit; }
.note-map-loading {
  position: absolute;
  bottom: 24px;
  left: 8px;
  right: 8px;
  z-index: 1;
  padding: 5px 7px;
  border-radius: var(--notes-radius-sm);
  background: var(--vault-bg);
  color: var(--vault-detail-muted);
  font-size: 11px;
  pointer-events: none;
}
.note-map-label { pointer-events: none; }
.note-map-label-text {
  display: inline-block;
  max-width: 150px;
  padding: 2px 4px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  border-radius: var(--notes-radius-sm);
  background: color-mix(in srgb, var(--vault-bg) 92%, transparent);
  color: var(--vault-text);
  font-size: 10px;
  line-height: 16px;
}
.note-map-territory-label { pointer-events: auto; cursor: pointer; font-weight: 600; letter-spacing: 0.04em; }
.note-map-section .note-map-territory-label { padding: 2px 5px; font-size: 12px; line-height: 17px; background: color-mix(in srgb, var(--map-land) 85%, transparent); border-radius: 6px; }
.note-map-territory-label[data-role="neighbor"] { color: var(--vault-detail-muted); font-weight: 400; font-size: 10px; }
.note-map-section .note-map-territory-label:is(:hover,:focus-visible) { color: var(--map-mark); background: var(--vault-bg); }
.note-map-switch { display: flex; margin: 0 6px 14px; padding: 3px; border-radius: 8px; background: var(--vault-hover); }
.note-map-section .note-map-switch button { flex: 1; padding: 6px; font-size: 12px; border-radius: 6px; }
.note-map-switch button[aria-pressed="true"] { color: var(--vault-text); background: var(--vault-bg); box-shadow: 0 1px 3px #0001; }
.note-map-polity { width: 12px; height: 10px; border: 1px solid var(--map-boundary); background: #789c893f; }
.note-map-capital, .note-map-settlement { width: 9px; height: 9px; border-radius: 50%; background: #a45b36; }
.note-map-settlement { width: 6px; height: 6px; background: var(--map-boundary); }
.note-map-neighbor { display: inline-block; width: 15px; height: 9px; background: linear-gradient(to right, transparent, var(--map-boundary)); opacity: 0.6; }
.note-map-comparison { margin: 6px 8px 16px; font-size: 11px; line-height: 1.6; }
.note-map-comparison table { width: 100%; table-layout: fixed; border-collapse: collapse; text-align: left; }
.note-map-comparison td, .note-map-comparison th { padding: 4px 2px; border-bottom: 1px solid var(--vault-border); overflow-wrap: anywhere; }
.note-map-comparison button, .note-map-territories button:hover { color: var(--map-mark); text-decoration: underline; }
.note-map-section .note-map-details { overscroll-behavior: contain; }
.note-map-explorer.note-map-expanded .note-map-details { max-height: calc(100% - 68px); }

.note-map-territories { margin: 0 8px 9px; font-size: 11px; color: var(--vault-detail-muted); }
.note-map-territories summary { cursor: pointer; }
.vault-shell .note-map-territories ul { display: flex; flex-wrap: wrap; gap: 5px 12px; margin: 7px 0; padding: 0; list-style: none; }
.note-map-section .leaflet-tooltip {
  background: var(--vault-bg);
  color: var(--vault-text);
  border-color: var(--vault-border);
  box-shadow: none;
  width: max-content;
  max-width: min(200px, calc(100vw - 100px));
  white-space: normal;
  overflow-wrap: anywhere;
  text-align: center;
  font-size: 11px;
}
.note-map-caption {
  display: grid;
  gap: 3px;
  padding: 9px 8px 0;
  color: var(--vault-detail-muted);
  font-size: 11px;
  line-height: 1.6;
}
.note-map-caption strong { font-weight: 500; color: var(--vault-text); }
.note-map-legend {
  display: flex;
  gap: 12px;
  flex-wrap: wrap;
  padding: 9px 8px;
  color: var(--vault-detail-muted);
  font-size: 10px;
}
.note-map-legend > span { display: inline-flex; align-items: center; gap: 5px; }
.note-map-dot,
.note-map-area,
.note-map-context { display: inline-block; flex-shrink: 0; }
.note-map-dot { width: 8px; height: 8px; border-radius: 50%; background: var(--map-mark); }
.note-map-area { width: 11px; height: 9px; border: 1.5px solid var(--map-mark); background: color-mix(in srgb, var(--map-mark) 16%, transparent); }
.note-map-context { width: 11px; height: 0; border-top: 1.5px dashed var(--map-boundary); }
.vault-shell .note-map-places { margin: 0; padding: 0; list-style: none; }
.note-map-places > li { margin-top: 3px; padding: 5px 8px; border-radius: var(--notes-radius-sm); }
.note-map-places > li.is-selected { background: var(--vault-hover); }
.note-map-occurrence { display: block; color: var(--vault-detail-muted); font-size: 10px; line-height: 1.4; }
.note-map-section :is(button, select, input, summary):focus-visible { outline: 2px solid var(--map-mark); outline-offset: 2px; }
.note-map-section ::selection { background: var(--vault-accent-bg); color: var(--vault-text); }
.note-map-place-row { display: flex; align-items: flex-start; gap: 4px; }
.vault-shell .note-map-place-focus {
  display: flex;
  align-items: flex-start;
  gap: 7px;
  flex: 1;
  min-width: 0;
  padding: 3px 0;
  text-align: left;
  font-size: 12px;
  line-height: 1.6;
}
.note-map-place-focus i { margin-top: 6px; }
.note-map-place-focus span { overflow-wrap: anywhere; }
.vault-shell .note-map-place-focus:disabled { opacity: 1; }
.vault-shell .note-map-place-focus:hover:not(:disabled) { color: var(--vault-accent); }
.vault-shell .note-map-open { display: grid; place-items: center; flex-shrink: 0; width: 26px; height: 26px; }
.vault-shell .note-map-open:hover { background: var(--vault-hover); }
.note-map-place-detail { display: block; margin-left: 15px; color: var(--vault-detail-muted); font-size: 10px; line-height: 1.6; }
.note-map-variant { display: flex; align-items: center; flex-wrap: wrap; gap: 4px; margin: 4px 0 5px 15px; font-size: 10px; color: var(--vault-detail-muted); }
.note-map-sources { padding: 9px 8px 0; font-size: 11px; color: var(--vault-detail-muted); }
.note-map-sources summary { cursor: pointer; width: fit-content; }
.note-map-sources p { margin: 10px 0; line-height: 1.6; }
.note-map-sources span { display: block; margin-top: 3px; }
.note-map-sources a { color: var(--vault-text); text-decoration: underline; text-underline-offset: 3px; overflow-wrap: anywhere; }
.note-map-error { margin: 8px; font-size: 11px; color: var(--vault-detail-muted); line-height: 1.6; }
.vault-shell .note-map-error button { margin-left: 4px; padding: 2px 5px; text-decoration: underline; }
.note-map-sr-only { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
@media (pointer: coarse) {
  .vault-shell .note-map-controls button,
  .vault-shell .note-map-open { width: 44px; height: 44px; }
  .vault-shell .note-map-place-focus { min-height: 44px; }
  .vault-shell .note-map-section select { font-size: 16px; }
}
@media (max-width: 599px) {
  .note-map-expanded { grid-template-rows: auto minmax(160px, 1fr) auto auto; }
  .note-map-expanded .note-map-details {
    grid-area: 3 / 1;
    justify-self: stretch;
    align-self: stretch;
    width: auto;
    max-height: min(36dvh, 280px);
    margin: 0;
    padding: 10px 14px;
    border: 0;
    border-top: 1px solid var(--vault-border);
    border-radius: 0;
  }
  .note-map-expanded .note-map-workspace-caption { grid-area: 4 / 1; }
}
@media (forced-colors: active) {
  .note-map-dot { background: CanvasText; }
  .note-map-area, .note-map-context { border-color: CanvasText; }
  .note-map-label-text { background: Canvas; color: CanvasText; }
}
/* The history explorer owns the year controls and event rail around this map. */
.note-map-explorer.note-map-expanded { grid-template-rows: minmax(0, 1fr) auto; }
.note-map-explorer.note-map-expanded .note-map-frame { grid-area: 1 / 1; }
.note-map-explorer.note-map-expanded .note-map-time { grid-area: 1 / 1; position: absolute; top: 12px; right: 52px; z-index: 3; padding: 0; border: 0; background: var(--vault-bg); border-radius: var(--notes-radius-sm); }
.note-map-explorer.note-map-expanded .note-map-details { grid-area: 1 / 1; margin-top: 56px; }
.note-map-explorer.note-map-expanded .note-map-workspace-caption { grid-area: 2 / 1; font-size: 10px; }
.note-map-event-callout { position: absolute; bottom: 34px; left: 14px; z-index: 2; max-width: min(340px, calc(100% - 76px)); padding: 12px 14px; border: 1px solid var(--vault-border); border-radius: var(--notes-radius-sm); background: var(--vault-bg); color: var(--vault-text); }
.note-map-event-callout strong { display: block; font-size: 15px; line-height: 1.5; overflow-wrap: anywhere; }
.note-map-event-callout span { display: block; margin-top: 5px; font-size: 11px; color: var(--vault-detail-muted); }
.vault-shell .note-map-event-callout button { margin-top: 7px; padding: 3px 0; min-height: 26px; font-size: 11px; text-decoration: underline; text-underline-offset: 3px; }
@media (max-width: 640px) {
  .note-map-explorer.note-map-expanded .note-map-time { top: 8px; right: 48px; }
  .note-map-explorer.note-map-expanded .note-map-workspace-caption { display: none; }
  .note-map-explorer.note-map-expanded .note-map-details { margin: 46px 45px 8px 8px; width: min(300px, calc(100% - 56px)); max-height: calc(100% - 54px); }
  .note-map-event-callout { left: 8px; bottom: 22px; max-width: calc(100% - 76px); padding: 7px 9px; }
  .note-map-event-callout strong { font-size: 13px; }
  .note-map-event-callout span, .vault-shell .note-map-event-callout button { font-size: 10px; }
}
</style>

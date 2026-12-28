import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import clsx from 'clsx';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import 'leaflet/dist/images/marker-shadow.png';
import { MapContainer, Marker, Popup, TileLayer } from 'react-leaflet';
import { useShallow } from 'zustand/react/shallow';

import MapClickReset from './MapControls/MapClickReset';
import NoRefocusZoomControl from './MapControls/NoRefocusZoomControl';
import RemoveLeafletAttributionPrefix from './MapControls/RemoveLeafletAttributionPrefix';
import ViewportGuards from './MapControls/ViewportGuards';
import { getMarkerIcon } from './mapMarkerIcon';
import MarkerPopup from './MarkerPopup';
import { useStore } from '../../../store';
import {
  basemapAttribution,
  basemapUrl,
  groupCoursesByBuilding,
} from '../../../utilities/map';
import { SurfaceComponent } from '../../Typography';
import WorksheetCalendarList from '../Calendar/CalendarList/WorksheetCalendarList';
import { ColorPickerModal } from '../ColorPicker/ColorPickerModal';
import FriendsDropdown from '../Dropdowns/FriendsDropdown/FriendsDropdown';
import SeasonDropdown from '../Dropdowns/SeasonDropdown/SeasonDropdown';
import WorksheetNumDropdown from '../Dropdowns/WorksheetNumberDropdown/WorksheetNumberDropdown';
import WorksheetStats from '../Stats/WorksheetStats';

// eslint-disable-next-line css-modules/no-unused-class -- Shared by the WorksheetMap components.
import styles from './WorksheetMap.module.css';

const defaultCenter: [number, number] = [41.313389, -72.925];
const HIGHLIGHT_DURATION_MS = 1800;

function WorksheetMap() {
  const {
    courses,
    hoverCourse,
    isMobile,
    isExoticWorksheet,
    setOpenColorPickerEvent,
  } = useStore(
    useShallow((state) => ({
      courses: state.courses,
      hoverCourse: state.hoverCourse,
      isMobile: state.isMobile,
      isExoticWorksheet: state.worksheetMemo.getIsExoticWorksheet(state),
      setOpenColorPickerEvent: state.setOpenColorPickerEvent,
    })),
  );

  const { markers, missing } = useMemo(
    () => groupCoursesByBuilding(courses),
    [courses],
  );
  const [highlightedCode, setHighlightedCode] = useState<string | null>(null);
  const highlightTimeout = useRef<number | null>(null);
  const [mapLoading, setMapLoading] = useState(true);
  const [showSpinner, setShowSpinner] = useState(false);
  const hasLoadedOnce = useRef(false);
  const spinnerTimeoutRef = useRef<number | null>(null);

  // Only show spinner after 0.5s of loading to avoid flash on cached loads
  useEffect(() => {
    if (mapLoading) {
      spinnerTimeoutRef.current = window.setTimeout(() => {
        setShowSpinner(true);
      }, 500);
    } else {
      if (spinnerTimeoutRef.current) {
        window.clearTimeout(spinnerTimeoutRef.current);
        spinnerTimeoutRef.current = null;
      }
      setShowSpinner(false);
    }
    return () => {
      if (spinnerTimeoutRef.current)
        window.clearTimeout(spinnerTimeoutRef.current);
    };
  }, [mapLoading]);

  const setTemporaryHighlight = useCallback((code: string | null) => {
    if (highlightTimeout.current) {
      window.clearTimeout(highlightTimeout.current);
      highlightTimeout.current = null;
    }
    setHighlightedCode(code);
    if (code) {
      highlightTimeout.current = window.setTimeout(() => {
        setHighlightedCode(null);
        highlightTimeout.current = null;
      }, HIGHLIGHT_DURATION_MS);
    }
  }, []);

  useEffect(
    () => () => {
      if (highlightTimeout.current)
        window.clearTimeout(highlightTimeout.current);
    },
    [],
  );

  useEffect(() => {
    if (
      highlightedCode &&
      !markers.some((marker) => marker.code === highlightedCode)
    )
      setHighlightedCode(null);
  }, [markers, highlightedCode]);

  const missingBuildingCodes = useMemo(
    () => new Set(missing.map((entry) => entry.code)),
    [missing],
  );

  const bounds = useMemo(() => {
    if (!markers.length) return null;
    return L.latLngBounds(markers.map((marker) => [marker.lat, marker.lng]));
  }, [markers]);
  const markerLatLngs = useMemo(
    () => markers.map((marker) => L.latLng(marker.lat, marker.lng)),
    [markers],
  );

  const [tileUrl, setTileUrl] = useState(() =>
    basemapUrl(document.documentElement.dataset.theme),
  );

  useEffect(() => {
    const root = document.documentElement;
    const observer = new MutationObserver(() => {
      const nextTheme = root.dataset.theme;
      setTileUrl(basemapUrl(nextTheme));
    });
    observer.observe(root, {
      attributes: true,
      attributeFilter: ['data-theme'],
    });
    return () => observer.disconnect();
  }, []);

  return (
    <div className={styles.container}>
      {isMobile && !isExoticWorksheet && (
        <div className={styles.dropdowns}>
          <WorksheetNumDropdown mobile />
          <div className="d-flex">
            <SeasonDropdown mobile />
            <FriendsDropdown mobile />
          </div>
        </div>
      )}
      <SurfaceComponent className={styles.mapCard}>
        {markers.length ? (
          <>
            <div
              className={clsx(
                styles.mapWrapper,
                mapLoading && styles.mapBlurred,
              )}
            >
              <MapContainer
                className={styles.map}
                center={defaultCenter}
                zoom={15}
                bounds={bounds ?? undefined}
                scrollWheelZoom
                preferCanvas
                zoomControl={false}
              >
                <TileLayer
                  key={tileUrl}
                  url={tileUrl}
                  attribution={basemapAttribution}
                  subdomains={['a', 'b', 'c', 'd']}
                  maxZoom={19}
                  eventHandlers={{
                    load() {
                      if (!hasLoadedOnce.current) {
                        hasLoadedOnce.current = true;
                        setMapLoading(false);
                      }
                    },
                  }}
                />
                {markers.map((group) => {
                  const isHovered =
                    hoverCourse &&
                    group.courses.some((course) => course.crn === hoverCourse);
                  const isSelected = highlightedCode === group.code;
                  const variant =
                    (isSelected ? 'selected' : '') +
                    (isHovered ? '-hovered' : '');
                  return (
                    <Marker
                      key={group.code}
                      position={[group.lat, group.lng]}
                      icon={getMarkerIcon(variant || 'default')}
                      eventHandlers={{
                        click: () => setTemporaryHighlight(group.code),
                      }}
                    >
                      <Popup>
                        <MarkerPopup group={group} />
                      </Popup>
                    </Marker>
                  );
                })}
                <ViewportGuards bounds={bounds} markerLatLngs={markerLatLngs} />
                <MapClickReset onReset={() => setTemporaryHighlight(null)} />
                <RemoveLeafletAttributionPrefix />
                <NoRefocusZoomControl />
              </MapContainer>
            </div>
            {showSpinner && (
              <div
                className={clsx(
                  styles.mapLoadingOverlay,
                  !mapLoading && styles.mapLoadingOverlayHidden,
                )}
              >
                <div className={styles.mapLoadingSpinner} />
                <span className={styles.mapLoadingText}>Loading map...</span>
              </div>
            )}
          </>
        ) : (
          <div className={styles.mapEmptyState}>
            <p>No mappable course locations yet.</p>
            <p className="mb-0 text-muted">
              Add courses with meeting locations to see them on the map.
            </p>
          </div>
        )}
      </SurfaceComponent>

      <div className={styles.sidebar}>
        <WorksheetStats />
        <WorksheetCalendarList
          showLocation
          showMissingLocationIcon
          highlightBuilding={highlightedCode}
          controlsMode="map"
          hideTooltipContext="map"
          missingBuildingCodes={missingBuildingCodes}
        />
      </div>
      <ColorPickerModal onClose={() => setOpenColorPickerEvent(null)} />
    </div>
  );
}

export default WorksheetMap;

import { useCallback, useEffect, useRef } from 'react';
import L from 'leaflet';
import { useMap } from 'react-leaflet';
import ResetViewControl from './ResetViewControl';

const PAN_BOUNDS_PAD = 0.35;
const MAX_BOUNDS_VISCOSITY = 0.9;
const ALLOW_ZOOM_OUT_STEPS = 1;
const INITIAL_RELAX_MS = 1000;

function ViewportGuards({
  bounds,
  markerLatLngs,
}: {
  readonly bounds: L.LatLngBounds | null;
  readonly markerLatLngs: L.LatLng[];
}) {
  const map = useMap();
  const correctingRef = useRef(false);
  const skipCorrectionRef = useRef(false);
  const initialBoundsRef = useRef<L.LatLngBounds | null>(null);
  const initialOptionsRef = useRef<L.FitBoundsOptions | null>(null);
  const priorMinZoomRef = useRef<number | null>(null);
  const priorViscosityRef = useRef<number | undefined>(undefined);
  const fitTimeoutRef = useRef<number | null>(null);
  const relaxTimeoutRef = useRef<number | null>(null);
  const relaxGuardsRef = useRef(false);
  const pendingFitRef = useRef(true);

  const getPadding = useCallback(() => {
    const size = map.getSize();
    return [Math.max(size.x * 0.08, 40), Math.max(size.y * 0.08, 40)] as [
      number,
      number,
    ];
  }, [map]);

  const applyFitBounds = useCallback(
    (animate: boolean) => {
      if (!bounds) return;
      const padding = getPadding();
      initialBoundsRef.current = bounds;
      initialOptionsRef.current = { padding, maxZoom: 17 };

      map.fitBounds(bounds, { padding, maxZoom: 17, animate });
      map.setMaxBounds(bounds.pad(PAN_BOUNDS_PAD));
      if (priorViscosityRef.current === undefined)
        priorViscosityRef.current = map.options.maxBoundsViscosity;

      L.Util.setOptions(map, { maxBoundsViscosity: MAX_BOUNDS_VISCOSITY });

      if (priorMinZoomRef.current === null)
        priorMinZoomRef.current = map.getMinZoom();
      if (fitTimeoutRef.current) window.clearTimeout(fitTimeoutRef.current);

      fitTimeoutRef.current = window.setTimeout(() => {
        const currentZoom = map.getZoom();
        map.setMinZoom(Math.max(0, currentZoom - ALLOW_ZOOM_OUT_STEPS));
      }, 0);
      skipCorrectionRef.current = true;
    },
    [bounds, getPadding, map],
  );

  const startRelax = useCallback((onFinish?: () => void) => {
    relaxGuardsRef.current = true;
    if (relaxTimeoutRef.current) window.clearTimeout(relaxTimeoutRef.current);

    relaxTimeoutRef.current = window.setTimeout(() => {
      relaxGuardsRef.current = false;
      onFinish?.();
    }, INITIAL_RELAX_MS);
  }, []);

  useEffect(() => {
    if (!bounds) {
      if (fitTimeoutRef.current) {
        window.clearTimeout(fitTimeoutRef.current);
        fitTimeoutRef.current = null;
      }
      if (relaxTimeoutRef.current) {
        window.clearTimeout(relaxTimeoutRef.current);
        relaxTimeoutRef.current = null;
      }
      if (priorMinZoomRef.current !== null)
        map.setMinZoom(priorMinZoomRef.current);

      if (priorViscosityRef.current !== undefined) {
        L.Util.setOptions(map, {
          maxBoundsViscosity: priorViscosityRef.current,
        });
      }
      map.setMaxBounds(undefined);
      return () => {};
    }

    const size = map.getSize();
    if (size.x > 0 && size.y > 0) {
      applyFitBounds(false);
      pendingFitRef.current = false;
      startRelax();
    } else {
      pendingFitRef.current = true;
      startRelax();
    }
    const handleResize = () => {
      const nextSize = map.getSize();
      if (nextSize.x > 0 && nextSize.y > 0 && pendingFitRef.current) {
        startRelax(() => {
          applyFitBounds(false);
          pendingFitRef.current = false;
        });
        return;
      }
      if (nextSize.x > 0 && nextSize.y > 0) {
        applyFitBounds(false);
        startRelax();
      }
    };
    map.on('resize', handleResize);

    return () => {
      map.off('resize', handleResize);
      if (fitTimeoutRef.current) {
        window.clearTimeout(fitTimeoutRef.current);
        fitTimeoutRef.current = null;
      }
      if (relaxTimeoutRef.current) {
        window.clearTimeout(relaxTimeoutRef.current);
        relaxTimeoutRef.current = null;
      }
    };
  }, [applyFitBounds, bounds, map, startRelax]);

  useEffect(() => {
    if (!bounds || !markerLatLngs.length) return () => {};

    const handleViewChange = () => {
      if (relaxGuardsRef.current) return;
      if (skipCorrectionRef.current) {
        skipCorrectionRef.current = false;
        return;
      }
      if (correctingRef.current) {
        correctingRef.current = false;
        return;
      }
      const view = map.getBounds();
      if (markerLatLngs.some((latLng) => view.contains(latLng))) return;

      const center = map.getCenter();
      const nearest = markerLatLngs.reduce((closest, current) =>
        center.distanceTo(current) < center.distanceTo(closest)
          ? current
          : closest,
      );
      correctingRef.current = true;
      map.panInside(nearest, { padding: getPadding(), animate: true });
    };

    map.on('moveend', handleViewChange);
    map.on('zoomend', handleViewChange);
    return () => {
      map.off('moveend', handleViewChange);
      map.off('zoomend', handleViewChange);
    };
  }, [bounds, getPadding, map, markerLatLngs]);

  useEffect(
    () => () => {
      if (fitTimeoutRef.current) {
        window.clearTimeout(fitTimeoutRef.current);
        fitTimeoutRef.current = null;
      }
      if (relaxTimeoutRef.current) {
        window.clearTimeout(relaxTimeoutRef.current);
        relaxTimeoutRef.current = null;
      }
      if (priorMinZoomRef.current !== null)
        map.setMinZoom(priorMinZoomRef.current);

      if (priorViscosityRef.current !== undefined) {
        L.Util.setOptions(map, {
          maxBoundsViscosity: priorViscosityRef.current,
        });
      }
      map.setMaxBounds(undefined);
    },
    [map],
  );

  return (
    <ResetViewControl
      initialBoundsRef={initialBoundsRef}
      initialOptionsRef={initialOptionsRef}
    />
  );
}

export default ViewportGuards;

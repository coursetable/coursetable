import { type MutableRefObject, useEffect } from 'react';
import L from 'leaflet';
import { useMap } from 'react-leaflet';

function ResetViewControl({
  initialBoundsRef,
  initialOptionsRef,
}: {
  readonly initialBoundsRef: MutableRefObject<L.LatLngBounds | null>;
  readonly initialOptionsRef: MutableRefObject<L.FitBoundsOptions | null>;
}) {
  const map = useMap();

  useEffect(() => {
    const control = new L.Control({ position: 'topleft' });
    control.onAdd = () => {
      const container = L.DomUtil.create('div', 'leaflet-bar leaflet-control');
      const button = L.DomUtil.create('a', '', container);
      button.setAttribute('href', '#');
      button.setAttribute('role', 'button');
      button.setAttribute('aria-label', 'Reset view');
      button.innerHTML = `
  <svg
    viewBox="0 0 24 24"
    width="18"
    height="18"
    aria-hidden="true"
    focusable="false"
  >
    <circle
      cx="12"
      cy="12"
      r="6.5"
      fill="none"
      stroke="currentColor"
      stroke-width="2"
    />

    <path
      d="
        M12 3v3.2
        M12 17.8v3.2
        M3 12h3.2
        M17.8 12h3.2
      "
      stroke="currentColor"
      stroke-width="2"
      stroke-linecap="round"
    />
  </svg>
`;
      button.style.fontSize = '18px';
      button.style.lineHeight = '26px';
      button.style.width = '30px';
      button.style.height = '30px';
      button.style.textAlign = 'center';
      button.style.display = 'grid';
      button.style.placeItems = 'center';
      button.style.textDecoration = 'none';
      button.style.color = '#2c3e50';
      button.style.background = '#fff';
      button.style.cursor = 'pointer';

      L.DomEvent.disableClickPropagation(container);
      L.DomEvent.on(button, 'click', L.DomEvent.stop);
      L.DomEvent.on(button, 'click', () => {
        if (!initialBoundsRef.current || !initialOptionsRef.current) return;
        map.fitBounds(initialBoundsRef.current, initialOptionsRef.current);
      });
      return container;
    };
    map.addControl(control);
    return () => {
      map.removeControl(control);
    };
  }, [map, initialBoundsRef, initialOptionsRef]);

  return null;
}

export default ResetViewControl;

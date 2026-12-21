import { useMapEvent } from 'react-leaflet';

function MapClickReset({ onReset }: { readonly onReset: () => void }) {
  useMapEvent('click', () => onReset());
  return null;
}

export default MapClickReset;

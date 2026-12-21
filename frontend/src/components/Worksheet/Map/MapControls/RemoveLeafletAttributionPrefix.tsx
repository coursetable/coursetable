import { useEffect } from 'react';
import { useMap } from 'react-leaflet';

function RemoveLeafletAttributionPrefix() {
  const map = useMap();

  useEffect(() => {
    map.attributionControl.setPrefix('');
  }, [map]);

  return null;
}

export default RemoveLeafletAttributionPrefix;

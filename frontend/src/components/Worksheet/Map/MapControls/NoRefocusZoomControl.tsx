import { useEffect } from 'react';
import L from 'leaflet';
import { useMap } from 'react-leaflet';

function NoRefocusZoomControl() {
  const map = useMap();

  useEffect(() => {
    class ZoomNoRefocus extends L.Control.Zoom {
      _refocusOnMap() {}
    }
    const control = new ZoomNoRefocus({ position: 'topleft' });
    map.addControl(control);
    return () => {
      map.removeControl(control);
    };
  }, [map]);

  return null;
}

export default NoRefocusZoomControl;

import { useEffect, useRef, useState } from 'react';
import { OverlayTrigger, Popover } from 'react-bootstrap';
import { HiExternalLink } from 'react-icons/hi';

import buildingCoordinates from '../../../../data/buildingCoordinates';
import type { Season } from '../../../../queries/graphql-types';
import { suspended } from '../../../../utilities/display';

// eslint-disable-next-line css-modules/no-unused-class -- Shared by the OverviewInfo components.
import styles from './OverviewInfo.module.css';

const BuildingMapPreview = suspended(() => import('../BuildingMapPreview'));

const MAP_HIDE_DELAY_MS = 200;

function LocationText({
  buildingCode,
  seasonCode,
  url,
  children,
}: {
  readonly buildingCode: string;
  readonly seasonCode: Season;
  readonly url: string | null | undefined;
  readonly children: string;
}) {
  const coords = buildingCoordinates[buildingCode];
  const [showMap, setShowMap] = useState(false);
  const [triggerElement, setTriggerElement] = useState<HTMLElement | null>(
    null,
  );
  const isOverMap = useRef(false);
  const hideTimeout = useRef<number | null>(null);

  const cancelHide = () => {
    if (hideTimeout.current) window.clearTimeout(hideTimeout.current);
    hideTimeout.current = null;
  };
  // Delayed so the cursor can cross the gap between the text and the popover
  const scheduleHide = () => {
    cancelHide();
    hideTimeout.current = window.setTimeout(() => {
      // Keep the preview open while focus is on the location or map controls.
      if (
        !isOverMap.current &&
        !triggerElement?.parentElement?.contains(document.activeElement)
      )
        setShowMap(false);
    }, MAP_HIDE_DELAY_MS);
  };

  useEffect(() => cancelHide, []);

  useEffect(() => {
    if (!showMap) return undefined;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      cancelHide();
      isOverMap.current = false;
      setShowMap(false);
      // Capture phase, so this runs before the course modal closes itself
      e.stopPropagation();
    };
    document.addEventListener('keydown', onKeyDown, true);
    return () => document.removeEventListener('keydown', onKeyDown, true);
  }, [showMap]);

  const content = url ? (
    <a
      ref={setTriggerElement}
      target="_blank"
      rel="noopener noreferrer"
      href={url}
    >
      {children}
      <HiExternalLink size={18} className="ms-1 my-auto" />
    </a>
  ) : (
    // Focusable so keyboard users can open the map popover
    // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex
    <span ref={setTriggerElement} tabIndex={coords ? 0 : undefined}>
      {children}
    </span>
  );
  if (!coords) return content;
  return (
    <OverlayTrigger
      // Keep controls inside the modal and next to the location in tab order.
      container={triggerElement?.parentElement}
      // Escape clipping by the scrollable modal body.
      popperConfig={{ strategy: 'fixed' }}
      placement="top"
      // The map is tall, so open below when there's no room above
      flip
      trigger={['hover', 'focus']}
      delay={{ show: showMap ? 0 : 250, hide: 0 }}
      show={showMap}
      onToggle={(nextShow) => {
        if (nextShow) {
          cancelHide();
          setShowMap(true);
        } else {
          scheduleHide();
        }
      }}
      overlay={(props) => (
        <Popover
          id={`overview-location-map-${buildingCode}`}
          {...props}
          className={styles.mapPopover}
          onFocus={cancelHide}
          onBlur={scheduleHide}
          onMouseEnter={() => {
            isOverMap.current = true;
            cancelHide();
          }}
          onMouseLeave={() => {
            isOverMap.current = false;
            scheduleHide();
          }}
        >
          <Popover.Body className="p-1">
            {/* Fixed size so the popover is positioned correctly while the
                map is still loading */}
            <div className={styles.mapContainer}>
              <BuildingMapPreview
                buildingCode={buildingCode}
                seasonCode={seasonCode}
              />
            </div>
          </Popover.Body>
        </Popover>
      )}
    >
      {content}
    </OverlayTrigger>
  );
}

export default LocationText;

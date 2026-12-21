import React, {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
import clsx from 'clsx';
import chroma from 'chroma-js';
import WalkBadge from './WalkBadge';
import WalkDetailsModal from './WalkDetailsModal';
import { useStore } from '../../../../store';
import type { CourseRBCEvent } from '../../../../utilities/calendar';
import { formatSectionSuffix } from '../../../../utilities/course';

// eslint-disable-next-line css-modules/no-unused-class -- Shared by the CalendarEvent components.
import styles from './CalendarEvent.module.css';

export type WalkModalInteraction = 'press' | 'open' | 'close';

export function CalendarEventBody({
  event,
  onWalkModalInteraction,
}: {
  readonly event: CourseRBCEvent;
  readonly onWalkModalInteraction?: (interaction: WalkModalInteraction) => void;
}) {
  const { walkBefore } = event;
  const walkBaseColor = chroma(event.color);
  const textColor =
    chroma.contrast(event.color, 'white') > 2 ? 'white' : 'black';
  const walkColor = walkBaseColor.css();
  const connectorOffset = 4;
  const eventRef = useRef<HTMLDivElement | null>(null);
  const eventContentRef = useRef<HTMLDivElement | null>(null);
  const walkBadgeRef = useRef<HTMLButtonElement | null>(null);
  const [connectorHeight, setConnectorHeight] = useState<number | null>(null);
  const [walkBadgeTop, setWalkBadgeTop] = useState(0);
  const [isWalkModalOpen, setIsWalkModalOpen] = useState(false);
  const [hideFromLineIndex, setHideFromLineIndex] = useState<number | null>(
    null,
  );

  const isMobile = useStore((state) => state.isMobile);
  const hoverCourse = useStore((state) => state.hoverCourse);
  const isCalendarViewLocked = useStore((state) => state.isCalendarViewLocked);
  const calendarLockStart = useStore((state) => state.calendarLockStart);
  const calendarLockEnd = useStore((state) => state.calendarLockEnd);

  // This splits the title into separate lines for mobile!
  const formattedTitle = isMobile
    ? event.title.split(' ').map((word, index) => (
        <React.Fragment key={index}>
          {word}
          {index < event.title.split(' ').length - 1 && <br />}
        </React.Fragment>
      ))
    : event.title;

  const lastMod = event.listing.course.last_updated as string | undefined;

  useLayoutEffect(() => {
    if (!walkBefore) {
      setConnectorHeight(null);
      setWalkBadgeTop(0);
      return undefined;
    }
    const node = eventRef.current;
    if (!node) return undefined;
    const durationMinutes = Math.max(
      1,
      (event.end.getTime() - event.start.getTime()) / 60000,
    );
    const { gapMinutes } = walkBefore;
    const updateConnector = () => {
      let gapPx = 0;
      const eventNode = node.closest('.rbc-event');
      const daySlotNode = node.closest('.rbc-day-slot');
      const eventHeightPercent =
        eventNode instanceof HTMLElement
          ? Number.parseFloat(eventNode.style.height)
          : Number.NaN;
      const eventTopPercent =
        eventNode instanceof HTMLElement
          ? Number.parseFloat(eventNode.style.top)
          : Number.NaN;
      if (
        daySlotNode instanceof HTMLElement &&
        Number.isFinite(eventHeightPercent) &&
        eventHeightPercent > 0
      ) {
        const daySlotHeight = daySlotNode.getBoundingClientRect().height;
        const gapPercent = (gapMinutes / durationMinutes) * eventHeightPercent;
        if (Number.isFinite(daySlotHeight) && daySlotHeight > 0) {
          gapPx = (daySlotHeight * gapPercent) / 100;
          if (Number.isFinite(eventTopPercent)) {
            // Never draw above the visible top of the current event slot.
            const maxGapPx = Math.max(
              0,
              (daySlotHeight * eventTopPercent) / 100 - connectorOffset,
            );
            gapPx = Math.min(gapPx, maxGapPx);
          }
        }
      }

      if (gapPx <= 0) {
        const { height } = node.getBoundingClientRect();
        if (Number.isFinite(height) && height > 0) {
          const pxPerMinute = height / durationMinutes;
          gapPx = Math.max(0, gapMinutes * pxPerMinute);
        }
      }
      const badgeHeight =
        walkBadgeRef.current?.getBoundingClientRect().height ?? 0;
      const badgeTopNudge = 2;
      const nextWalkBadgeTop =
        badgeHeight > 0 && gapPx < badgeHeight ? (badgeHeight - gapPx) / 2 : 0;
      setWalkBadgeTop(nextWalkBadgeTop - badgeTopNudge);

      const nextHeight = Math.max(0, gapPx - connectorOffset);
      setConnectorHeight(nextHeight);
    };
    updateConnector();
    // Recompute after layout settles; RBC adjusts inline styles during render.
    const frame = window.requestAnimationFrame(updateConnector);
    if (typeof ResizeObserver === 'undefined')
      return () => window.cancelAnimationFrame(frame);
    const observer = new ResizeObserver(() => updateConnector());
    observer.observe(node);
    if (walkBadgeRef.current) observer.observe(walkBadgeRef.current);
    const observedEventNode = node.closest('.rbc-event');
    const observedDaySlotNode = node.closest('.rbc-day-slot');
    if (observedEventNode instanceof HTMLElement)
      observer.observe(observedEventNode);
    if (observedDaySlotNode instanceof HTMLElement)
      observer.observe(observedDaySlotNode);
    return () => {
      window.cancelAnimationFrame(frame);
      observer.disconnect();
    };
  }, [
    event.end,
    event.start,
    walkBefore,
    // Calendar lock changes can alter RBC inline positioning
    // without changing the event data.
    // Keep these as deps so we recompute connector/badge pixel offsets.
    isCalendarViewLocked,
    calendarLockStart,
    calendarLockEnd,
  ]);

  const walkChipOpacity =
    !isMobile && hoverCourse && hoverCourse !== event.listing.crn ? 0.3 : 1;
  const suppressClassModalOpen = useCallback(() => {
    onWalkModalInteraction?.('press');
  }, [onWalkModalInteraction]);
  const openWalkModal = useCallback(() => {
    onWalkModalInteraction?.('open');
    setIsWalkModalOpen(true);
  }, [onWalkModalInteraction]);
  const hideWalkModal = useCallback(() => {
    onWalkModalInteraction?.('close');
    setIsWalkModalOpen(false);
  }, [onWalkModalInteraction]);

  useEffect(() => {
    if (!walkBefore && isWalkModalOpen) {
      setIsWalkModalOpen(false);
      onWalkModalInteraction?.('close');
    }
  }, [walkBefore, isWalkModalOpen, onWalkModalInteraction]);

  useLayoutEffect(() => {
    const contentNode = eventContentRef.current;
    if (!contentNode) return undefined;

    let frame = 0;
    const measureLineHeight = (lineNode: HTMLElement) => {
      const clone = lineNode.cloneNode(true) as HTMLElement;
      if (styles.eventLineHidden)
        clone.classList.remove(styles.eventLineHidden);
      clone.style.position = 'absolute';
      clone.style.visibility = 'hidden';
      clone.style.pointerEvents = 'none';
      clone.style.left = '0';
      clone.style.top = '0';
      clone.style.width = `${contentNode.clientWidth}px`;
      clone.style.height = 'auto';
      clone.style.maxHeight = 'none';
      clone.style.overflow = 'visible';
      contentNode.appendChild(clone);
      const isHiddenByStyles =
        window.getComputedStyle(clone).display === 'none';
      const { height } = clone.getBoundingClientRect();
      clone.remove();
      if (isHiddenByStyles) return null;
      return Number.isFinite(height) && height > 0 ? height : null;
    };

    const updateVisibleLines = () => {
      const eventLineNodes = Array.from(
        contentNode.querySelectorAll<HTMLElement>('[data-event-line="true"]'),
      );
      if (eventLineNodes.length === 0) return;
      const [codeLineNode] = eventLineNodes;
      if (!codeLineNode) return;
      const availableHeight = contentNode.clientHeight;
      const codeHeight = measureLineHeight(codeLineNode) ?? 0;
      let usedHeight = codeHeight;
      let nextHideFromLine: number | null = null;

      for (const [index, lineNode] of eventLineNodes.entries()) {
        if (index === 0) continue;
        const lineHeight = measureLineHeight(lineNode);
        if (lineHeight === null) continue;
        if (usedHeight + lineHeight <= availableHeight + 0.5) {
          usedHeight += lineHeight;
          continue;
        }
        nextHideFromLine = index;
        break;
      }
      setHideFromLineIndex((prev) =>
        prev === nextHideFromLine ? prev : nextHideFromLine,
      );
    };

    const scheduleUpdate = () => {
      window.cancelAnimationFrame(frame);
      frame = window.requestAnimationFrame(updateVisibleLines);
    };

    scheduleUpdate();

    if (typeof ResizeObserver === 'undefined')
      return () => window.cancelAnimationFrame(frame);

    const observer = new ResizeObserver(() => scheduleUpdate());
    observer.observe(contentNode);
    const lineNodes = contentNode.querySelectorAll<HTMLElement>(
      '[data-event-line="true"]',
    );
    for (const lineNode of lineNodes) observer.observe(lineNode);

    return () => {
      window.cancelAnimationFrame(frame);
      observer.disconnect();
    };
  }, [formattedTitle, event.description, event.location, lastMod, isMobile]);

  return (
    <div
      ref={eventRef}
      className={styles.event}
      style={
        {
          color: textColor,
          '--walk-chip-opacity': walkChipOpacity,
        } as React.CSSProperties
      }
    >
      {walkBefore && (
        <>
          <span
            className={styles.walkBadgeDots}
            style={
              {
                '--walk-connector': walkColor,
                '--walk-connector-height':
                  connectorHeight !== null ? `${connectorHeight}px` : undefined,
                '--walk-connector-offset': `${connectorOffset}px`,
              } as React.CSSProperties
            }
            aria-hidden
          />
          <WalkBadge
            walk={walkBefore}
            accentColor={walkColor}
            badgeTop={walkBadgeTop}
            badgeRef={walkBadgeRef}
            onPressStart={suppressClassModalOpen}
            onClick={openWalkModal}
          />
          <WalkDetailsModal
            walk={walkBefore}
            show={isWalkModalOpen}
            onHide={hideWalkModal}
          />
        </>
      )}
      <div ref={eventContentRef} className={styles.eventContent}>
        <strong
          data-event-line="true"
          className={clsx(styles.eventLine, styles.courseCodeText)}
        >
          {formattedTitle}
          {formatSectionSuffix(event.listing.course)}
        </strong>
        <div
          data-event-line="true"
          className={clsx(
            styles.eventLine,
            hideFromLineIndex !== null &&
              hideFromLineIndex <= 1 &&
              styles.eventLineHidden,
          )}
        >
          <span className={styles.courseNameText}>{event.description}</span>
        </div>
        <small
          data-event-line="true"
          className={clsx(
            styles.eventLine,
            styles.locationText,
            hideFromLineIndex !== null &&
              hideFromLineIndex <= 2 &&
              styles.eventLineHidden,
          )}
        >
          {event.location}
        </small>
        {lastMod && (
          <div
            data-event-line="true"
            data-calendar-export-omit=""
            className={clsx(
              styles.eventLine,
              hideFromLineIndex !== null &&
                hideFromLineIndex <= 3 &&
                styles.eventLineHidden,
            )}
          >
            <span className={styles.lastUpdatedText}>
              Last updated: {new Date(lastMod).toLocaleDateString()}
            </span>
          </div>
        )}
      </div>
    </div>
  );
}

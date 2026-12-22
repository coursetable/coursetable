import React, { useEffect, useId, useState } from 'react';
import clsx from 'clsx';
import { Modal } from 'react-bootstrap';
import { BsExclamationTriangleFill } from 'react-icons/bs';
import chroma from 'chroma-js';
import WalkClassDetails from './WalkClassDetails';
import { useStore } from '../../../../store';
import type { WalkBefore } from '../../../../utilities/calendar';

// eslint-disable-next-line css-modules/no-unused-class -- Shared by the CalendarEvent components.
import styles from './CalendarEvent.module.css';

const weekdayFormatter = new Intl.DateTimeFormat('en-US', {
  weekday: 'long',
});
const timeFormatter = new Intl.DateTimeFormat('en-US', {
  hour: 'numeric',
  minute: '2-digit',
});

function formatMeetingTime(start: Date, end: Date) {
  return `${weekdayFormatter.format(start)}, ${timeFormatter.format(start)}-${timeFormatter.format(end)}`;
}

function formatMinutes(minutes: number) {
  const rounded = Math.max(0, Math.round(minutes));
  return `${rounded} minute${rounded === 1 ? '' : 's'}`;
}

function WalkDetailsModal({
  walk,
  show,
  onHide,
}: {
  readonly walk: WalkBefore;
  readonly show: boolean;
  readonly onHide: () => void;
}) {
  const availableMinutes = Math.max(0, walk.gapMinutes);
  const hasEnoughTime = walk.minutes <= availableMinutes;
  const routeColor = chroma(walk.toClass.color).css();
  const isMobile = useStore((state) => state.isMobile);
  const howItWorksContentId = useId();
  const [isHowItWorksExpanded, setIsHowItWorksExpanded] = useState(!isMobile);
  const isHowItWorksCollapsible = isMobile;
  const showHowItWorksContent =
    !isHowItWorksCollapsible || isHowItWorksExpanded;

  useEffect(() => {
    if (!show) return;
    setIsHowItWorksExpanded(!isMobile);
  }, [isMobile, show]);

  return (
    <Modal
      show={show}
      onHide={onHide}
      centered
      dialogClassName={styles.walkModalDialog}
      contentClassName={styles.walkModalContent}
    >
      <Modal.Header closeButton className={styles.walkModalHeader}>
        <Modal.Title className={styles.walkModalTitle}>
          Walking time
          <span className={styles.walkModalBetaPill}>Beta</span>
        </Modal.Title>
      </Modal.Header>
      <Modal.Body className={styles.walkModalBody}>
        <div className={styles.walkModalLayout}>
          <WalkClassDetails
            className={styles.walkModalFromClass}
            accentColor={walk.fromClass.color}
            courseCode={walk.fromClass.courseCode}
            courseTitle={walk.fromClass.courseTitle}
            location={walk.fromClass.location}
            time={formatMeetingTime(walk.fromClass.start, walk.fromClass.end)}
          />
          <div className={styles.walkModalHowItWorks}>
            <h3 className={styles.walkModalHowItWorksHeading}>
              {isHowItWorksCollapsible ? (
                <button
                  type="button"
                  className={styles.walkModalHowItWorksToggle}
                  onClick={() =>
                    setIsHowItWorksExpanded((prevExpanded) => !prevExpanded)
                  }
                  aria-expanded={showHowItWorksContent}
                  aria-controls={howItWorksContentId}
                >
                  <span>How it works</span>
                  <span
                    className={clsx(
                      styles.walkModalHowItWorksChevron,
                      showHowItWorksContent &&
                        styles.walkModalHowItWorksChevronExpanded,
                    )}
                    aria-hidden
                  >
                    ▾
                  </span>
                </button>
              ) : (
                'How it works'
              )}
            </h3>
            <div id={howItWorksContentId} hidden={!showHowItWorksContent}>
              <p className={styles.walkModalDisclaimer}>
                CourseTable uses Google Maps to predict walking times between
                your classes. Estimates are pre-calculated and not definitive.
              </p>
              <p className={styles.walkModalDisclaimer}>
                When multiple classes share the same gap, CourseTable shows the
                combination with the longest estimated walk. You can hide or
                remove classes to change which are used for walking-time
                estimates. To hide walking times entirely, visit Worksheet
                Settings.
              </p>
              <p className={styles.walkModalDisclaimer}>
                Actual walking times may vary depending on route choice,
                in-building travel, individual walk speed, traffic, weather,
                construction, and other factors. Check important information.
              </p>
            </div>
          </div>
          <div className={styles.walkModalMiddle}>
            <span
              className={styles.walkModalRouteLine}
              style={
                {
                  '--walk-route-color': routeColor,
                } as React.CSSProperties
              }
              aria-hidden
            />
            <div className={styles.walkModalEta}>
              <span className={styles.walkModalEtaLabel}>
                Estimated walking time
              </span>
              <strong className={styles.walkModalMinutes}>
                {!hasEnoughTime && (
                  <BsExclamationTriangleFill
                    className={styles.walkWarningIconModal}
                    aria-hidden
                  />
                )}
                {walk.minutes} minutes
              </strong>
              <p className={styles.walkModalTimingMessage}>
                {hasEnoughTime
                  ? `You have ${formatMinutes(
                      availableMinutes,
                    )} between these classes, so you probably have enough time for this walk.`
                  : `You only have ${formatMinutes(
                      availableMinutes,
                    )} between these classes, so you probably don't have enough time for this walk.`}
              </p>
            </div>
          </div>
          <WalkClassDetails
            className={styles.walkModalToClass}
            accentColor={walk.toClass.color}
            courseCode={walk.toClass.courseCode}
            courseTitle={walk.toClass.courseTitle}
            location={walk.toClass.location}
            time={formatMeetingTime(walk.toClass.start, walk.toClass.end)}
          />
        </div>
      </Modal.Body>
    </Modal>
  );
}

export default WalkDetailsModal;

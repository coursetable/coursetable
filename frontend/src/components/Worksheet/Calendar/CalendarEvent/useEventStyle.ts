import type React from 'react';
import { useCallback } from 'react';
import chroma from 'chroma-js';
import { useStore } from '../../../../store';
import type { CourseRBCEvent } from '../../../../utilities/calendar';

export function useEventStyle() {
  const hoverCourse = useStore((state) => state.hoverCourse);
  // A hovered hidden course is only on the calendar as a preview
  const isHoverCourseHidden = useStore((state) =>
    state.courses.some(
      (course) => course.hidden && course.crn === state.hoverCourse,
    ),
  );
  const isMobile = useStore((state) => state.isMobile);
  // Custom styling for the calendar events
  const eventStyleGetter = useCallback(
    (event: CourseRBCEvent) => {
      const color = chroma(event.color);
      let backgroundColor = color.alpha(0.85).css();
      let borderColor = color.css();

      if (!isMobile && hoverCourse) {
        if (hoverCourse === event.listing.crn) {
          // The course's own color, at full opacity
          backgroundColor = color.css();
        } else {
          backgroundColor = color.alpha(0.3).css();
          borderColor = color.alpha(0.3).css();
        }
      }

      const style: React.CSSProperties = {
        backgroundColor,
        borderColor,
        borderWidth: '2px',
      };
      if (isHoverCourseHidden && hoverCourse === event.listing.crn) {
        // Diagonal stripes of the same color mark a hidden course preview
        const stripeColor = chroma(backgroundColor);
        style.backgroundColor = 'transparent';
        style.backgroundImage = `repeating-linear-gradient(-45deg, ${stripeColor.css()} 0 24px, ${stripeColor.alpha(stripeColor.alpha() * 0.7).css()} 24px 48px)`;
      }
      // Hover management is too hard on mobile and not very useful
      if (isMobile) return { style };
      if (hoverCourse && hoverCourse === event.listing.crn) style.zIndex = 2;
      return {
        style,
      };
    },
    [isMobile, hoverCourse, isHoverCourseHidden],
  );
  return eventStyleGetter;
}

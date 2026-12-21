import React from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Modal, OverlayTrigger, Tooltip } from 'react-bootstrap';
import { IoMdArrowRoundBack } from 'react-icons/io';

import type {
  CourseSectionsQuery,
  CourseModalPrefetchListingDataFragment,
} from '../../../generated/graphql-types';
import { useLastUpdated } from '../../../hooks/useLastUpdated';
import { useCourseSectionsQuery } from '../../../queries/graphql-queries';
import type { Option } from '../../../search/searchTypes';
import { useStore } from '../../../store';
import {
  extraInfo,
  sectionFullTooltip,
  subjects,
} from '../../../utilities/constants';
import {
  isSectionFull,
  to12HourTime,
  toSeasonString,
  toWeekdaysDisplayString,
  truncatedText,
} from '../../../utilities/course';
import { createCourseModalLink } from '../../../utilities/display';
import { Popout } from '../../Search/Controls/Popout';
import { PopoutSelect } from '../../Search/Controls/PopoutSelect';
import SkillBadge from '../../SkillBadge';
import { TextComponent } from '../../Typography';
import type { ModalNavigationFunction } from '../CourseModal';
import styles from './InfoRow.module.css';

function SectionLink({
  section,
  hasDifferentTitles,
  onNavigation,
}: {
  readonly section: CourseSectionsQuery['listings'][number];
  readonly hasDifferentTitles: boolean;
  readonly onNavigation: ModalNavigationFunction;
}) {
  const [searchParams] = useSearchParams();
  const updated = useLastUpdated();
  const full = isSectionFull(section);
  const timeString = section.course.course_meetings
    .map(
      (session) =>
        `${toWeekdaysDisplayString(session.days_of_week)} ${to12HourTime(session.start_time)}–${to12HourTime(session.end_time)}`,
    )
    .join(', ');
  const professors =
    section.course.course_professors
      .map((professor) => professor.professor.name)
      .join(' • ') || 'TBA';
  return (
    <Link
      to={createCourseModalLink(section, searchParams)}
      onClick={() => {
        onNavigation('replace', section, 'overview');
      }}
      className={styles.sectionLink}
    >
      <span>
        {full ? (
          <OverlayTrigger
            placement="top"
            overlay={(props) => (
              <Tooltip
                id={`section-full-option-${section.course.season_code}-${section.crn}`}
                {...props}
              >
                <small>{sectionFullTooltip(updated?.relative ?? null)}</small>
              </Tooltip>
            )}
          >
            <b className={styles.fullSection}>
              {section.course.section.padStart(2, '0')}
              <span className="visually-hidden">, full</span>
            </b>
          </OverlayTrigger>
        ) : (
          <b>{section.course.section.padStart(2, '0')}</b>
        )}{' '}
        {hasDifferentTitles && (
          <>
            <span title={section.course.title}>
              {truncatedText(section.course.title, 40, '')}
            </span>
            <br />
          </>
        )}
        <small>
          {professors}
          {timeString ? ' - ' : ''}
          {timeString}
        </small>
      </span>
    </Link>
  );
}

function SectionsDropdown({
  listing,
  sections,
  onNavigation,
}: {
  readonly listing: CourseModalPrefetchListingDataFragment;
  readonly sections: CourseSectionsQuery['listings'];
  readonly onNavigation: ModalNavigationFunction;
}) {
  const updated = useLastUpdated();
  const hasDifferentTitles =
    new Set(sections.map((section) => section.course.title)).size > 1;
  const full = isSectionFull(listing);
  const sectionsOptions: Map<string, Option> = new Map<string, Option>(
    // @ts-expect-error: TODO it actually works to have a ReactNode as label
    sections.map((section) => [
      section.course.section,
      {
        value: section.course.section.padStart(2, '0'),
        label: (
          <SectionLink
            section={section}
            hasDifferentTitles={hasDifferentTitles}
            onNavigation={onNavigation}
          />
        ),
      },
    ]),
  );
  return (
    <Popout
      buttonText={listing.course.section.padStart(2, '0')}
      selectedOptions={sectionsOptions.get(listing.course.section)}
      clearIcon={false}
      className={styles.sectionsDropdownButton}
      wrapperClassName={styles.sectionsDropdown}
      tooltipText={
        full ? sectionFullTooltip(updated?.relative ?? null) : undefined
      }
      buttonTextColor={full ? 'var(--color-section-full)' : undefined}
      ariaLabel={
        full
          ? `Section ${listing.course.section.padStart(2, '0')}, full`
          : undefined
      }
    >
      <PopoutSelect<Option, false>
        className={styles.sectionsDropdownSelect}
        value={sectionsOptions.get(listing.course.section)}
        options={[...sectionsOptions.values()]}
        isSearchable={false}
        showControl={false}
      />
    </Popout>
  );
}

function CourseCode({ code }: { readonly code: string }) {
  // It seems that course code will always contain exactly one space
  const [subject, number] = code.split(' ');
  const tooltipId = `modal-course-code-${code.replace(/\s/gu, '-')}-tooltip`;
  return (
    <>
      <OverlayTrigger
        placement="top"
        overlay={(props) => {
          const subjectName = subjects[subject!];
          return (
            <Tooltip id={tooltipId} {...props}>
              <small>{subjectName ?? '[unknown]'}</small>
            </Tooltip>
          );
        }}
      >
        <span>{subject!}</span>
      </OverlayTrigger>{' '}
      {number}
    </>
  );
}

export default function ModalHeaderInfo({
  listing,
  onNavigation,
}: {
  readonly listing: CourseModalPrefetchListingDataFragment;
  readonly onNavigation: ModalNavigationFunction;
}) {
  const user = useStore((state) => state.user);
  const [searchParams] = useSearchParams();
  const backTarget = useStore((state) => state.backTarget);
  const { data, loading, error } = useCourseSectionsQuery({
    variables: {
      courseCode: listing.course_code,
      seasonCode: listing.course.season_code,
      hasEvals: Boolean(user?.hasEvals),
    },
  });
  const sections =
    loading || error || !data?.listings
      ? []
      : data.listings.toSorted((a, b) =>
          a.course.section.localeCompare(b.course.section, 'en-US', {
            numeric: true,
          }),
        );

  return (
    <div className={styles.modalTop}>
      {backTarget && (
        <Link
          to={backTarget}
          onClick={() => {
            onNavigation('pop', undefined, 'overview');
          }}
          className={styles.backArrow}
        >
          <IoMdArrowRoundBack size={30} />
        </Link>
      )}
      <div>
        <Modal.Title>
          <div className={styles.modalTitle}>
            {listing.course.extra_info !== 'ACTIVE' ? (
              <span className={styles.cancelledText}>
                {extraInfo[listing.course.extra_info]}{' '}
              </span>
            ) : (
              ''
            )}
            {listing.course.title}{' '}
            <TextComponent type="tertiary">
              ({toSeasonString(listing.course.season_code)})
            </TextComponent>
            <SectionsDropdown
              listing={listing}
              sections={sections}
              onNavigation={onNavigation}
            />
          </div>
        </Modal.Title>

        <div className={styles.badges}>
          <p className={styles.courseCodes}>
            <TextComponent type="tertiary">
              {listing.course.listings.map((l, i) => (
                <React.Fragment key={l.crn}>
                  {i > 0 && ' • '}
                  {l.crn === listing.crn ? (
                    // Make current listing appear more important in case
                    // of cross-listings; otherwise other links are
                    // underlined and are more prominent than this one
                    listing.course.listings.length > 1 ? (
                      <b aria-current="page">
                        <CourseCode code={l.course_code} />
                      </b>
                    ) : (
                      <CourseCode code={l.course_code} />
                    )
                  ) : (
                    <Link
                      className={styles.crossListingLink}
                      to={createCourseModalLink(
                        { crn: l.crn, course: listing.course },
                        searchParams,
                      )}
                      // We replace instead of pushing to history. I don't
                      // think navigating between cross-listings should be
                      // treated as an actual navigation
                      onClick={() => {
                        onNavigation(
                          'replace',
                          { ...listing, ...l },
                          'overview',
                        );
                      }}
                    >
                      <CourseCode code={l.course_code} />
                    </Link>
                  )}
                </React.Fragment>
              ))}
            </TextComponent>
          </p>
          {[...listing.course.skills, ...listing.course.areas].map((skill) => (
            <SkillBadge skill={skill} key={skill} />
          ))}
        </div>
      </div>
    </div>
  );
}

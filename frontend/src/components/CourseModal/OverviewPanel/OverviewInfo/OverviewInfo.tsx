import DataField from './DataField';
import Description from './Description';
import Prereqs from './Prereqs';
import Professors from './Professors';
import Syllabus from './Syllabus';
import TimeLocation from './TimeLocation';
import type { CourseModalOverviewDataQuery } from '../../../../generated/graphql-types';
import { useWorksheetDemand } from '../../../../hooks/useWorksheetDemand';
import { useStore } from '../../../../store';
import { schools } from '../../../../utilities/constants';
import { getEnrolled } from '../../../../utilities/course';
import type { ModalNavigationFunction } from '../../CourseModal';

// eslint-disable-next-line css-modules/no-unused-class -- Shared by the OverviewInfo components.
import styles from './OverviewInfo.module.css';

function OverviewInfo({
  onNavigation,
  listing,
  sameCourse,
}: {
  readonly onNavigation: ModalNavigationFunction;
  readonly listing: NonNullable<CourseModalOverviewDataQuery['self']>;
  readonly sameCourse: CourseModalOverviewDataQuery['sameCourse'];
}) {
  const numFriends = useStore((state) => state.numFriends);
  const user = useStore((state) => state.user);
  const alsoTaking = [
    ...(numFriends[`${listing.season_code}${listing.crn}`] ?? []),
  ];
  const { demand, loading: demandLoading } = useWorksheetDemand(
    listing.crn,
    listing.season_code,
    Boolean(user),
  );
  const { course } = listing;
  const [enrollment, isRealData] = getEnrolled(course, 'modal');
  return (
    <>
      <Description course={course} />
      <Prereqs
        course={course}
        season={listing.season_code}
        onNavigation={onNavigation}
      />
      <Syllabus course={course} sameCourse={sameCourse} />
      <Professors course={course} />
      <TimeLocation
        course={course}
        seasonCode={listing.season_code}
        hasEvals={Boolean(user?.hasEvals)}
      />
      <DataField name="Section" value={course.section} />
      <DataField
        name="Info"
        value={
          course.course_flags.length ? (
            <ul className={styles.flagInfo}>
              {course.course_flags.map(({ flag: { flag_text: text } }) => (
                <li key={text}>{text}</li>
              ))}
            </ul>
          ) : null
        }
      />
      <DataField
        name="In main worksheets"
        value={demandLoading ? '…' : demand}
        tooltip={
          <span>
            How many students have added this course to their Main Worksheet
            (not marked as hidden)
          </span>
        }
      />
      <DataField
        name="Enrollment"
        value={enrollment}
        tooltip={
          isRealData ? (
            <span>
              Actual number of students enrolled for this season's offering,
              sourced from evaluations data
            </span>
          ) : (
            <span>
              How many students took this class the last time it was offered
            </span>
          )
        }
      />
      <DataField name="Credits" value={course.credits} />
      <DataField name="School" value={schools[listing.school]} />
      <DataField name="Class notes" value={course.classnotes} />
      <DataField name="Registrar notes" value={course.regnotes} />
      <DataField name="Reading period" value={course.rp_attr} />
      <DataField
        name="Final exam"
        value={course.final_exam === 'HTBA' ? null : course.final_exam}
      />
      <DataField
        name="Date added"
        value={
          course.time_added
            ? new Date(course.time_added as string).toLocaleDateString()
            : null
        }
        tooltip={<span>When this course was added to our catalog.</span>}
      />
      <DataField
        name="Last updated"
        value={
          course.last_updated
            ? new Date(course.last_updated as string).toLocaleDateString()
            : null
        }
        tooltip={
          <span>
            The last time the course details (e.g., syllabus, location) were
            modified.
          </span>
        }
      />
      <DataField
        name="Friends"
        value={
          alsoTaking.length ? (
            <ul className={styles.friendsList}>
              {alsoTaking.map((friend, index) => (
                <li key={index}>
                  {friend + (index === alsoTaking.length - 1 ? '' : ',')}
                </li>
              ))}
            </ul>
          ) : null
        }
      />
    </>
  );
}

export default OverviewInfo;

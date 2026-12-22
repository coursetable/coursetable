import type { CatalogListing } from '../../queries/api/catalog';
import { isDiscussionSection, isGraduate } from '../../utilities/course';
import type { BooleanAttributes } from '../searchTypes';

export function applyIntersectableFilter<T extends string | number>(
  filterValue: T[],
  value: T[],
  isIntersecting: boolean,
) {
  if (isIntersecting)
    return filterValue.every((option) => value.includes(option));
  return filterValue.some((option) => value.includes(option));
}

export function applyBooleanAttributes(
  course: CatalogListing,
  includeAttributes: BooleanAttributes[],
  excludeAttributes: BooleanAttributes[],
) {
  const courseAttributes: BooleanAttributes[] = [];
  if (isGraduate(course)) courseAttributes.push('graduate');
  if (isDiscussionSection(course.course)) courseAttributes.push('discussion');
  if (course.course.fysem) courseAttributes.push('fysem');
  if (course.course.colsem) courseAttributes.push('colsem');
  if (course.course.sysem) courseAttributes.push('sysem');
  // If non-zero attributes should be included, we join them with OR
  if (
    includeAttributes.length > 0 &&
    !includeAttributes.some((attr) => courseAttributes.includes(attr))
  )
    return false;
  // If non-zero attributes should be excluded, we join them with AND
  if (
    excludeAttributes.length > 0 &&
    excludeAttributes.some((attr) => courseAttributes.includes(attr))
  )
    return false;
  return true;
}

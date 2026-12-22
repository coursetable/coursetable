import z from 'zod';
import { fetchAPI } from './fetchAPI';

const courseNoteSchema = z.object({ content: z.string() });

export async function fetchCourseNote(sameCourseId: number) {
  return await fetchAPI('/notes/lookup', {
    body: { sameCourseId },
    schema: courseNoteSchema,
    breadcrumb: {
      category: 'notes',
      message: 'Fetching course note',
    },
  });
}

const courseNotesSchema = z.object({
  notes: z.array(
    z.object({
      sameCourseId: z.number(),
      content: z.string(),
      updatedAt: z.number(),
    }),
  ),
});

export type CourseNote = z.infer<typeof courseNotesSchema>['notes'][number];

export async function fetchCourseNotes() {
  const res = await fetchAPI('/notes/list', {
    schema: courseNotesSchema,
    breadcrumb: {
      category: 'notes',
      message: 'Fetching course notes',
    },
  });
  return res?.notes;
}

export async function saveCourseNote(
  sameCourseId: number,
  content: string,
): Promise<boolean> {
  return await fetchAPI('/notes/save', {
    body: { sameCourseId, content },
    sensitiveBody: true,
    breadcrumb: {
      category: 'notes',
      message: 'Saving course note',
    },
    handleErrorCode: () => true,
  });
}

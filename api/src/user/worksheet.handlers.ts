import type express from 'express';
import chroma from 'chroma-js';
import { and, count, eq } from 'drizzle-orm';
import z from 'zod';
import { worksheetCourses, worksheets } from '../../drizzle/schema.js';
import { getWorksheetThemeColors } from '../colorThemes/colorThemes.utils.js';
import { db } from '../config.js';

// Position in the worksheet's theme; null for a custom color
export const ColorIndexSchema = z.number().int().min(0).max(9).nullable();

const UpdateWorksheetCourseReqItemSchema = z.intersection(
  z.object({
    season: z.string().transform((val) => parseInt(val, 10)),
    worksheetNumber: z.number(),
    crn: z.number(),
  }),
  z.union([
    z.object({
      action: z.literal('add'),
      color: z.string().refine((val) => chroma.valid(val)),
      colorIndex: ColorIndexSchema.optional(),
      hidden: z.boolean(),
    }),
    z.object({
      action: z.literal('remove'),
      // We still allow these because the frontend sends them (it just sends
      // everything about the course for both add and remove)
      color: z
        .string()
        .refine((val) => chroma.valid(val))
        .optional(), // Ignored
      hidden: z.boolean().optional(), // Ignored
    }),
    z.object({
      action: z.literal('update'),
      color: z
        .string()
        .refine((val) => chroma.valid(val))
        .optional(),
      colorIndex: ColorIndexSchema.optional(),
      hidden: z.boolean().optional(),
    }),
  ]),
);

const UpdateWorksheetCoursesReqBodySchema = z.union([
  UpdateWorksheetCourseReqItemSchema,
  z.array(UpdateWorksheetCourseReqItemSchema),
]);

async function updateWorksheetCourse(
  body: z.infer<typeof UpdateWorksheetCourseReqItemSchema>,
  netId: string,
): Promise<string | undefined> {
  const { action, season, crn, worksheetNumber, color, hidden } = body;
  // A color sent without a position (e.g. from an older client) is custom
  const colorIndex =
    'colorIndex' in body && body.colorIndex !== undefined
      ? body.colorIndex
      : color === undefined
        ? undefined
        : null;
  let existingMeta = await db.query.worksheets.findFirst({
    where: and(
      eq(worksheets.netId, netId),
      eq(worksheets.season, season),
      eq(worksheets.worksheetNumber, worksheetNumber),
    ),
    columns: { id: true, colorThemeId: true },
  });
  // Only the main worksheet can be implicitly created
  if (!existingMeta && action === 'add' && worksheetNumber === 0) {
    [existingMeta] = await db
      .insert(worksheets)
      .values({
        netId,
        season,
        worksheetNumber,
        name: 'Main Worksheet',
      })
      .onConflictDoUpdate({
        target: [
          worksheets.netId,
          worksheets.season,
          worksheets.worksheetNumber,
        ],
        set: { worksheetNumber },
      })
      .returning({ id: worksheets.id, colorThemeId: worksheets.colorThemeId });
  }
  if (!existingMeta) return 'WORKSHEET_NOT_FOUND';
  const existing = await db.query.worksheetCourses.findFirst({
    where: and(
      eq(worksheetCourses.worksheetId, existingMeta.id),
      eq(worksheetCourses.crn, crn),
    ),
  });

  if (action === 'add') {
    if (existing) return 'ALREADY_BOOKMARKED';
    // A theme color takes this worksheet's color for its slot, e.g. when a
    // course moves in from a worksheet with a different theme
    let addedColor = color;
    if (colorIndex !== null && colorIndex !== undefined) {
      const themeColors = await getWorksheetThemeColors(
        netId,
        existingMeta.colorThemeId,
      );
      addedColor = themeColors?.[colorIndex] ?? color;
    }
    // Concurrent double-adds can both pass the existence check above; treat
    // unique conflicts as the same already-bookmarked outcome.
    const [created] = await db
      .insert(worksheetCourses)
      .values({
        worksheetId: existingMeta.id,
        crn,
        color: addedColor,
        colorIndex,
        hidden,
      })
      .onConflictDoNothing({
        target: [worksheetCourses.worksheetId, worksheetCourses.crn],
      })
      .returning({ id: worksheetCourses.id });
    if (!created) return 'ALREADY_BOOKMARKED';
  } else if (action === 'remove') {
    if (!existing) return 'NOT_BOOKMARKED';
    await db
      .delete(worksheetCourses)
      .where(
        and(
          eq(worksheetCourses.worksheetId, existingMeta.id),
          eq(worksheetCourses.crn, crn),
        ),
      );

    const courseCountRes = await db
      .select({ courseCount: count() })
      .from(worksheetCourses)
      .where(eq(worksheetCourses.worksheetId, existingMeta.id));

    const numCoursesInCurWorksheet = courseCountRes[0]?.courseCount ?? 0;
    // Only implicitly delete the main worksheet if it's empty
    if (numCoursesInCurWorksheet === 0 && worksheetNumber === 0) {
      await db
        .delete(worksheets)
        .where(
          and(
            eq(worksheets.id, existingMeta.id),
            eq(worksheets.personalBlocks, []),
          ),
        );
    }
  } else {
    if (!existing) return 'NOT_BOOKMARKED';
    await db
      .update(worksheetCourses)
      .set({ color, colorIndex, hidden })
      .where(
        and(
          eq(worksheetCourses.worksheetId, existingMeta.id),
          eq(worksheetCourses.crn, crn),
        ),
      );
  }
  return undefined;
}

export const updateWorksheetCourses = async (
  req: express.Request,
  res: express.Response,
): Promise<void> => {
  const { netId } = req.user!;

  const bodyParseRes = UpdateWorksheetCoursesReqBodySchema.safeParse(req.body);
  if (!bodyParseRes.success) {
    res.status(400).json({ error: 'INVALID_REQUEST' });
    return;
  }
  if (!Array.isArray(bodyParseRes.data)) {
    const result = await updateWorksheetCourse(bodyParseRes.data, netId);
    if (result) {
      res.status(400).json({ error: result });
      return;
    }
  } else {
    const results = await Promise.all(
      bodyParseRes.data.map((item) => updateWorksheetCourse(item, netId)),
    );
    if (results.some((r) => r !== undefined)) {
      res.status(400).json({
        error: Object.fromEntries(
          [...results.entries()].filter((x) => x[1] !== undefined),
        ),
      });
      return;
    }
  }
  res.sendStatus(200);
};

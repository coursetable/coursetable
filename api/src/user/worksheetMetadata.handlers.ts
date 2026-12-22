import type express from 'express';
import chroma from 'chroma-js';
import { and, eq, inArray } from 'drizzle-orm';
import z from 'zod';
import { personalBlocksSchema } from './personalBlock.js';
import { getNextAvailableWsNumber } from './user.utils.js';
import { ColorIndexSchema } from './worksheet.handlers.js';
import {
  colorThemes,
  worksheetCourses,
  worksheets,
} from '../../drizzle/schema.js';
import { db } from '../config.js';

const AddWorksheetSchema = z.object({
  action: z.literal('add'),
  season: z.string().transform((val) => parseInt(val, 10)),
  name: z.string().max(64),
});

const DeleteWorksheetSchema = z.object({
  action: z.literal('delete'),
  season: z.string().transform((val) => parseInt(val, 10)),
  worksheetNumber: z.number().int().min(1),
});

const RenameWorksheetSchema = z.object({
  action: z.literal('rename'),
  season: z.string().transform((val) => parseInt(val, 10)),
  worksheetNumber: z.number().int().min(1),
  name: z.string().max(64),
});

const SetPrivateWorksheetSchema = z.object({
  action: z.literal('setPrivate'),
  season: z.string().transform((val) => parseInt(val, 10)),
  worksheetNumber: z.number().int().min(0),
  private: z.boolean(),
});

const SetLockCustomColorsWorksheetSchema = z.object({
  action: z.literal('setLockCustomColors'),
  season: z.string().transform((val) => parseInt(val, 10)),
  worksheetNumber: z.number().int().min(0),
  lockCustomColors: z.boolean(),
});

const SetColorThemeWorksheetSchema = z.object({
  action: z.literal('setColorTheme'),
  season: z.string().transform((val) => parseInt(val, 10)),
  worksheetNumber: z.number().int().min(0),
  colorThemeId: z.number().int().positive(),
  // Courses recolored for the new theme, saved together with it
  courses: z.array(
    z.object({
      crn: z.number(),
      color: z.string().refine((val) => chroma.valid(val)),
      colorIndex: ColorIndexSchema,
    }),
  ),
});

const SetPersonalBlocksSchema = z.object({
  action: z.literal('setPersonalBlocks'),
  season: z
    .string()
    .regex(/^\d{6}$/u)
    .transform(Number),
  worksheetNumber: z.number().int().min(0),
  personalBlocks: personalBlocksSchema,
});

const UpdateWorksheetMetadataSchema = z.union([
  SetPersonalBlocksSchema,
  AddWorksheetSchema,
  DeleteWorksheetSchema,
  RenameWorksheetSchema,
  SetPrivateWorksheetSchema,
  SetLockCustomColorsWorksheetSchema,
  SetColorThemeWorksheetSchema,
]);

export const updateWorksheetMetadata = async (
  req: express.Request,
  res: express.Response,
): Promise<void> => {
  const { netId } = req.user!;

  const bodyParseRes = UpdateWorksheetMetadataSchema.safeParse(req.body);
  if (!bodyParseRes.success) {
    res.status(400).json({ error: 'INVALID_REQUEST' });
    return;
  }

  const { action, season } = bodyParseRes.data;

  if (action === 'setPersonalBlocks') {
    const { worksheetNumber, personalBlocks } = bodyParseRes.data;
    if (worksheetNumber === 0) {
      await db
        .insert(worksheets)
        .values({
          netId,
          season,
          worksheetNumber,
          name: 'Main Worksheet',
          personalBlocks,
        })
        .onConflictDoUpdate({
          target: [
            worksheets.netId,
            worksheets.season,
            worksheets.worksheetNumber,
          ],
          set: { personalBlocks },
        });
    } else {
      const updated = await db
        .update(worksheets)
        .set({ personalBlocks })
        .where(
          and(
            eq(worksheets.netId, netId),
            eq(worksheets.season, season),
            eq(worksheets.worksheetNumber, worksheetNumber),
          ),
        )
        .returning({ id: worksheets.id });
      if (!updated.length) {
        res.status(400).json({ error: 'WORKSHEET_NOT_FOUND' });
        return;
      }
    }
    res.sendStatus(200);
  } else if (action === 'add') {
    const { name } = bodyParseRes.data;

    const worksheetNumbersRes = await db.query.worksheets.findMany({
      where: and(eq(worksheets.netId, netId), eq(worksheets.season, season)),
      columns: { worksheetNumber: true },
    });

    const worksheetNumbers = worksheetNumbersRes.map(
      (row) => row.worksheetNumber,
    );

    const nextAvailableWsNumber = getNextAvailableWsNumber(worksheetNumbers);

    await db.insert(worksheets).values({
      netId,
      season,
      worksheetNumber: nextAvailableWsNumber,
      name,
    });
    res.json({
      worksheetNumber: nextAvailableWsNumber,
    });
  } else if (action === 'delete') {
    const { worksheetNumber } = bodyParseRes.data;

    await db.delete(worksheetCourses).where(
      inArray(
        worksheetCourses.worksheetId,
        db
          .select({ id: worksheets.id })
          .from(worksheets)
          .where(
            and(
              eq(worksheets.netId, netId),
              eq(worksheets.season, season),
              eq(worksheets.worksheetNumber, worksheetNumber),
            ),
          ),
      ),
    );

    const deletedWorksheets = await db
      .delete(worksheets)
      .where(
        and(
          eq(worksheets.netId, netId),
          eq(worksheets.season, season),
          eq(worksheets.worksheetNumber, worksheetNumber),
        ),
      )
      .returning({ worksheetNumber: worksheets.worksheetNumber });

    if (deletedWorksheets.length === 0) {
      res.status(400).json({ error: 'WORKSHEET_NOT_FOUND' });
      return;
    }
    res.sendStatus(200);
  } else if (action === 'rename') {
    const { worksheetNumber, name } = bodyParseRes.data;

    const renamedWorksheets = await db
      .update(worksheets)
      .set({ name })
      .where(
        and(
          eq(worksheets.netId, netId),
          eq(worksheets.season, season),
          eq(worksheets.worksheetNumber, worksheetNumber),
        ),
      )
      .returning({ worksheetNumber: worksheets.worksheetNumber });

    if (renamedWorksheets.length === 0) {
      res.status(400).json({ error: 'WORKSHEET_NOT_FOUND' });
      return;
    }
    res.sendStatus(200);
  } else if (action === 'setColorTheme') {
    const { worksheetNumber, colorThemeId, courses } = bodyParseRes.data;

    const theme = await db.query.colorThemes.findFirst({
      where: and(
        eq(colorThemes.id, colorThemeId),
        eq(colorThemes.netId, netId),
      ),
      columns: { colors: true },
    });
    if (!theme) {
      res.status(400).json({ error: 'THEME_NOT_FOUND' });
      return;
    }

    // One transaction, so the worksheet never ends up with the new theme but
    // the old colors (or the reverse)
    const updated = await db.transaction(async (tx) => {
      const [worksheet] = await tx
        .update(worksheets)
        .set({ colorThemeId })
        .where(
          and(
            eq(worksheets.netId, netId),
            eq(worksheets.season, season),
            eq(worksheets.worksheetNumber, worksheetNumber),
          ),
        )
        .returning({
          id: worksheets.id,
          lockCustomColors: worksheets.lockCustomColors,
        });
      if (!worksheet) return false;
      // Courses added since the client loaded (e.g. in another tab) weren't
      // sent, so recolor them the way the frontend's applyTheme does
      const sentCrns = new Set(courses.map((c) => c.crn));
      const current = await tx
        .select({
          crn: worksheetCourses.crn,
          colorIndex: worksheetCourses.colorIndex,
        })
        .from(worksheetCourses)
        .where(eq(worksheetCourses.worksheetId, worksheet.id));
      const unsent = current.flatMap(({ crn, colorIndex }) => {
        if (sentCrns.has(crn)) return [];
        if (worksheet.lockCustomColors && colorIndex === null) return [];
        const slot = colorIndex ?? crn % theme.colors.length;
        return { crn, color: theme.colors[slot]!, colorIndex: slot };
      });
      // A course that's no longer in the worksheet just matches nothing
      await Promise.all(
        [...courses, ...unsent].map(({ crn, color, colorIndex }) =>
          tx
            .update(worksheetCourses)
            .set({ color, colorIndex })
            .where(
              and(
                eq(worksheetCourses.worksheetId, worksheet.id),
                eq(worksheetCourses.crn, crn),
              ),
            ),
        ),
      );
      return true;
    });

    if (!updated) {
      res.status(400).json({ error: 'WORKSHEET_NOT_FOUND' });
      return;
    }
    res.sendStatus(200);
  } else if (action === 'setLockCustomColors') {
    const { worksheetNumber, lockCustomColors } = bodyParseRes.data;

    const updatedWorksheets = await db
      .update(worksheets)
      .set({ lockCustomColors })
      .where(
        and(
          eq(worksheets.netId, netId),
          eq(worksheets.season, season),
          eq(worksheets.worksheetNumber, worksheetNumber),
        ),
      )
      .returning({ worksheetNumber: worksheets.worksheetNumber });

    if (updatedWorksheets.length === 0) {
      res.status(400).json({ error: 'WORKSHEET_NOT_FOUND' });
      return;
    }
    res.sendStatus(200);
  } else {
    const { worksheetNumber, private: isPrivate } = bodyParseRes.data;

    const updatedWorksheets = await db
      .update(worksheets)
      .set({ private: isPrivate })
      .where(
        and(
          eq(worksheets.netId, netId),
          eq(worksheets.season, season),
          eq(worksheets.worksheetNumber, worksheetNumber),
        ),
      )
      .returning({ worksheetNumber: worksheets.worksheetNumber });

    if (updatedWorksheets.length === 0) {
      res.status(400).json({ error: 'WORKSHEET_NOT_FOUND' });
      return;
    }
    res.sendStatus(200);
  }
};

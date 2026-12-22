import type express from 'express';
import { eq } from 'drizzle-orm';
import { getSdk } from './user.queries.js';
import { worksheetListToMap, fetchSameCourseIdMappings } from './user.utils.js';
import { studentBluebookSettings, worksheets } from '../../drizzle/schema.js';
import { ensureColorThemesSeeded } from '../colorThemes/colorThemes.utils.js';
import { db, graphqlClient } from '../config.js';

export const getUserInfo = async (
  req: express.Request,
  res: express.Response,
): Promise<void> => {
  const { netId } = req.user!;

  const studentProfile = await db.query.studentBluebookSettings.findFirst({
    where: eq(studentBluebookSettings.netId, netId),
    columns: {
      netId: true,
      firstName: true,
      lastName: true,
      preferredFirstName: true,
      preferredLastName: true,
      email: true,
      evaluationsEnabled: true,
      evaluationsRevoked: true,
      year: true,
      school: true,
      major: true,
    },
  });

  res.json({
    netId,
    firstName:
      studentProfile?.preferredFirstName ?? studentProfile?.firstName ?? null,
    lastName:
      studentProfile?.preferredLastName ?? studentProfile?.lastName ?? null,
    email: studentProfile?.email ?? null,
    hasEvals:
      Boolean(studentProfile?.evaluationsEnabled) &&
      !studentProfile?.evaluationsRevoked,
    year: studentProfile?.year ?? null,
    school: studentProfile?.school ?? null,
    major: studentProfile?.major ?? null,
  });
};

export const getUserWorksheet = async (
  req: express.Request,
  res: express.Response,
): Promise<void> => {
  const { netId } = req.user!;

  await ensureColorThemesSeeded(netId);
  const userWorksheets = await db.query.worksheets.findMany({
    where: eq(worksheets.netId, netId),
    columns: {
      netId: true,
      season: true,
      worksheetNumber: true,
      name: true,
      private: true,
      lockCustomColors: true,
      colorThemeId: true,
      personalBlocks: true,
    },
    with: {
      courses: {
        columns: {
          crn: true,
          color: true,
          colorIndex: true,
          hidden: true,
        },
      },
    },
  });

  const allWorksheets = worksheetListToMap(userWorksheets);

  // Collect all unique CRNs grouped by season
  const seasonCrnMap = new Map<string, Set<number>>();
  for (const worksheetsBySeason of Object.values(allWorksheets)) {
    for (const [seasonCode, worksheetsByNum] of Object.entries(
      worksheetsBySeason,
    )) {
      if (!seasonCrnMap.has(seasonCode))
        seasonCrnMap.set(seasonCode, new Set());

      for (const worksheet of Object.values(worksheetsByNum)) {
        for (const course of worksheet.courses)
          seasonCrnMap.get(seasonCode)!.add(course.crn);
      }
    }
  }

  // Fetch sameCourseId mappings
  const { sameCourseIdToCrns } = await fetchSameCourseIdMappings(
    seasonCrnMap,
    graphqlClient,
    getSdk,
  );

  // Build worksheet data without sameCourseId on individual courses
  const worksheetData = allWorksheets[netId] ?? {};

  // Convert sameCourseIdToCrns Map to plain object
  const sameCourseIdToCrnsObj: { [key: string]: number[] } = {};
  for (const [sameCourseId, crns] of sameCourseIdToCrns.entries())
    sameCourseIdToCrnsObj[String(sameCourseId)] = crns;

  res.json({
    data: worksheetData,
    sameCourseIdToCrns: sameCourseIdToCrnsObj,
  });
};

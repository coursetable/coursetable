import type express from 'express';
import { and, eq } from 'drizzle-orm';
import z from 'zod';

import {
  studentBluebookSettings,
  studentFriends,
  wishlistCourses,
  worksheets,
} from '../../drizzle/schema.js';
import { db } from '../config.js';
import {
  getVisibleDisplayName,
  normalizeVisibility,
} from '../profile/profile.utils.js';

export const getFriends = async (
  req: express.Request,
  res: express.Response,
): Promise<void> => {
  const netId = res.locals.netId as string;
  const friends = await db
    .select({
      netId: studentFriends.friendNetId,
      firstName: studentBluebookSettings.firstName,
      lastName: studentBluebookSettings.lastName,
      preferredFirstName: studentBluebookSettings.preferredFirstName,
      preferredLastName: studentBluebookSettings.preferredLastName,
      nameVisibility: studentBluebookSettings.nameVisibility,
    })
    .from(studentFriends)
    .leftJoin(
      studentBluebookSettings,
      eq(studentBluebookSettings.netId, studentFriends.friendNetId),
    )
    .where(eq(studentFriends.netId, netId));

  res.json({
    friends: friends.map((friend) => ({
      netId: friend.netId,
      name: getVisibleDisplayName(
        friend,
        'friend',
        normalizeVisibility(friend.nameVisibility, 'public'),
      ),
    })),
  });
};

const WorksheetQuerySchema = z.object({
  season: z.string().regex(/^\d{6}$/u),
});

export const getWorksheet = async (
  req: express.Request,
  res: express.Response,
): Promise<void> => {
  const query = WorksheetQuerySchema.safeParse(req.query);
  if (!query.success) {
    res.status(400).json({ error: 'INVALID_REQUEST' });
    return;
  }
  const { season } = query.data;

  const worksheet = await db.query.worksheets.findFirst({
    where: and(
      eq(worksheets.netId, res.locals.netId as string),
      eq(worksheets.season, Number(season)),
      eq(worksheets.worksheetNumber, 0),
      eq(worksheets.private, false),
    ),
    columns: {},
    with: { courses: { columns: { crn: true } } },
  });

  res.json({ season, crns: worksheet?.courses.map((c) => c.crn) ?? [] });
};

export const getWishlist = async (
  req: express.Request,
  res: express.Response,
): Promise<void> => {
  const courses = await db
    .select({ season: wishlistCourses.season, crn: wishlistCourses.crn })
    .from(wishlistCourses)
    .where(eq(wishlistCourses.netId, res.locals.netId as string));

  res.json({
    courses: courses.map(({ season, crn }) => ({
      season: String(season),
      crn,
    })),
  });
};

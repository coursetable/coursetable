import { relations, sql } from 'drizzle-orm';
import {
  jsonb,
  pgTable,
  pgEnum,
  boolean,
  varchar,
  bigint,
  uniqueIndex,
  index,
  bigserial,
  serial,
  integer,
  smallint,
  text,
} from 'drizzle-orm/pg-core';
import type { PersonalBlock } from '../src/user/personalBlock.js';

/** Shared by name / email / year / school / major visibility columns. */
export const profileVisibilityEnum = pgEnum('profile_visibility', [
  'self',
  'friends',
  'public',
]);

export const studentBluebookSettings = pgTable('studentBluebookSettings', {
  netId: varchar('netId', { length: 8 }).primaryKey().notNull(),
  evaluationsEnabled: boolean('evaluationsEnabled').notNull(),
  evaluationsRevoked: boolean('evaluationsRevoked').notNull().default(false),
  // Whether the default color themes have been copied to this user
  colorThemesSeeded: boolean('colorThemesSeeded').notNull().default(false),
  firstName: varchar('firstName', { length: 256 }).default(sql`NULL`),
  lastName: varchar('lastName', { length: 256 }).default(sql`NULL`),
  preferredFirstName: varchar('preferredFirstName', { length: 256 }).default(
    sql`NULL`,
  ),
  preferredLastName: varchar('preferredLastName', { length: 256 }).default(
    sql`NULL`,
  ),
  nameVisibility: profileVisibilityEnum('nameVisibility')
    .notNull()
    .default('public'),
  emailVisibility: profileVisibilityEnum('emailVisibility')
    .notNull()
    .default('friends'),
  yearVisibility: profileVisibilityEnum('yearVisibility')
    .notNull()
    .default('friends'),
  schoolVisibility: profileVisibilityEnum('schoolVisibility')
    .notNull()
    .default('friends'),
  majorVisibility: profileVisibilityEnum('majorVisibility')
    .notNull()
    .default('friends'),
  profilePageEnabled: boolean('profilePageEnabled').notNull().default(true),
  allowAnonymousProfileView: boolean('allowAnonymousProfileView')
    .notNull()
    .default(false),
  email: varchar('email', { length: 256 }).default(sql`NULL`),
  upi: bigint('upi', { mode: 'number' }),
  school: varchar('school', { length: 256 }).default(sql`NULL`),
  year: bigint('year', { mode: 'number' }),
  college: varchar('college', { length: 256 }).default(sql`NULL`),
  major: varchar('major', { length: 256 }).default(sql`NULL`),
  curriculum: varchar('curriculum', { length: 256 }).default(sql`NULL`),
  // You can use { mode: "bigint" }
  // if numbers are exceeding js number limitations
  challengeTries: bigint('challengeTries', { mode: 'number' })
    .default(0)
    .notNull(),
});

export const studentFriendRequests = pgTable(
  'studentFriendRequests',
  {
    id: bigserial('id', { mode: 'bigint' }).primaryKey().notNull(),
    netId: varchar('netId', { length: 8 }).notNull(),
    friendNetId: varchar('friendNetId', { length: 8 }).notNull(),
  },
  (table) => ({
    friendRequestsUniqueIdx: uniqueIndex('friend_requests_unique_idx').on(
      table.netId,
      table.friendNetId,
    ),
    friendRequestsNetidIdx: index('friend_requests_netid_idx').on(table.netId),
  }),
);

export const studentFriends = pgTable(
  'studentFriends',
  {
    id: bigserial('id', { mode: 'bigint' }).primaryKey().notNull(),
    netId: varchar('netId', { length: 8 }).notNull(),
    friendNetId: varchar('friendNetId', { length: 8 }).notNull(),
  },
  (table) => ({
    friendsUniqueIdx: uniqueIndex('friends_unique_idx').on(
      table.netId,
      table.friendNetId,
    ),
    friendsNetidIdx: index('friends_netid_idx').on(table.netId),
  }),
);

export const colorThemes = pgTable(
  'colorThemes',
  {
    id: serial('id').primaryKey().notNull(),
    netId: varchar('netId', { length: 8 }).notNull(),
    name: varchar('name', { length: 32 }).notNull(),
    // Always 10 hex codes; courses refer to them by position (colorIndex)
    colors: varchar('colors', { length: 7 }).array().notNull(),
    // Each user's Classic, which can't be edited or deleted
    isDefault: boolean('isDefault').notNull().default(false),
  },
  (table) => ({
    colorThemesNetidIdx: index('color_themes_netid_idx').on(table.netId),
  }),
);

export const worksheetCourses = pgTable(
  'worksheetCourses',
  {
    id: serial('id').primaryKey().notNull(),
    worksheetId: integer('worksheetId')
      .notNull()
      // eslint-disable-next-line no-use-before-define
      .references(() => worksheets.id),
    crn: integer('crn').notNull(),
    color: varchar('color', { length: 32 }).notNull(),
    // Position of the color in the worksheet's theme; null for custom colors
    colorIndex: smallint('colorIndex'),
    // Hidden can be null, which means the hidden status is unknown.
    // In the past hidden status was stored in client side, so unless
    // the user has synced hidden state with the server, it will be null.
    hidden: boolean('hidden'),
  },
  (table) => ({
    worksheetIdIdx: index('worksheet_id_idx').on(table.worksheetId),
    worksheetCoursesUniqueIdx: uniqueIndex('worksheet_courses_unique_idx').on(
      table.worksheetId,
      table.crn,
    ),
  }),
);

export const worksheets = pgTable(
  'worksheets',
  {
    id: serial('id').primaryKey().notNull(),
    netId: varchar('netId', { length: 8 }).notNull(),
    season: integer('season').notNull(),
    worksheetNumber: integer('worksheetNumber').notNull(),
    personalBlocks: jsonb('personalBlocks')
      .$type<PersonalBlock[]>()
      .notNull()
      .default([]),
    name: varchar('name', { length: 64 }).notNull(),
    private: boolean('private').notNull().default(false),
    // Theme changes, randomizing and resets leave custom colors alone
    lockCustomColors: boolean('lockCustomColors').notNull().default(false),
    // Null means the user's default theme (Classic)
    colorThemeId: integer('colorThemeId').references(() => colorThemes.id, {
      onDelete: 'set null',
    }),
  },
  (table) => ({
    worksheetsUniqueIdx: uniqueIndex('worksheets_unique_idx').on(
      table.netId,
      table.season,
      table.worksheetNumber,
    ),
  }),
);

export const worksheetToCourses = relations(worksheets, ({ many }) => ({
  courses: many(worksheetCourses),
}));

export const coursesToWorksheet = relations(worksheetCourses, ({ one }) => ({
  worksheet: one(worksheets, {
    fields: [worksheetCourses.worksheetId],
    references: [worksheets.id],
  }),
}));

export const wishlistCourses = pgTable(
  'wishlistCourses',
  {
    id: serial('id').primaryKey().notNull(),
    netId: varchar('netId', { length: 8 }).notNull(),
    // Although wishlist is technically season-agnostic, we still store the
    // exact course that was wishlisted. This ensures that no matter how our
    // algorithm changes (same-course, cross-listing, etc.), the data always
    // stays interpretable. For example, same_course_id is purely generated by
    // us and susceptible to change if we change the Ferry algorithm; course
    // code is more resilient but the same course code may still represent
    // different courses in different seasons. In the end, we will just let
    // frontend decide the most sensible thing to display.
    season: integer('season').notNull(),
    crn: integer('crn').notNull(),
  },
  (table) => ({
    wishlistNetidIdx: index('wishlist_netid_idx').on(table.netId),
    wishlistUniqueIdx: uniqueIndex('wishlist_unique_idx').on(
      table.netId,
      table.season,
      table.crn,
    ),
  }),
);

export const savedSearches = pgTable(
  'savedSearches',
  {
    id: serial('id').primaryKey().notNull(),
    netId: varchar('netId', { length: 8 }).notNull(),
    name: varchar('name', { length: 64 }).notNull(),
    queryString: varchar('queryString', { length: 2048 }).notNull(),
    createdAt: bigint('createdAt', { mode: 'number' }).notNull(),
  },
  (table) => ({
    savedSearchesNetidIdx: index('saved_searches_netid_idx').on(table.netId),
    savedSearchesNameUniqueIdx: uniqueIndex(
      'saved_searches_name_unique_idx',
    ).on(table.netId, table.name),
  }),
);

export const courseNotes = pgTable(
  'courseNotes',
  {
    id: serial('id').primaryKey().notNull(),
    netId: varchar('netId', { length: 8 }).notNull(),
    sameCourseId: integer('sameCourseId').notNull(),
    content: text('content').notNull(),
    updatedAt: bigint('updatedAt', { mode: 'number' }).notNull(),
  },
  (table) => ({
    courseNotesUniqueIdx: uniqueIndex('course_notes_unique_idx').on(
      table.netId,
      table.sameCourseId,
    ),
  }),
);

import z from 'zod';

// These types are branded because they represent opaque identifiers. You would
// never dynamically generate them or manipulate them.
export const seasonSchema = z.string().brand('season');
export const netIdSchema = z.string().brand('netid');
export const crnSchema = z.number().brand('crn');

export type Season = z.infer<typeof seasonSchema>;
export type NetId = z.infer<typeof netIdSchema>;
export type Crn = z.infer<typeof crnSchema>;

export type ExtraInfo =
  | 'ACTIVE'
  | 'MOVED_TO_SPRING_TERM'
  | 'CANCELLED'
  | 'MOVED_TO_FALL_TERM'
  | 'CLOSED'
  | 'NUMBER_CHANGED';
// All event types are documented in the ferry repo: ferry/database/models.py
export type AcademicCalendarEventType =
  | 'classes'
  | 'reading_period'
  | 'final_exams'
  | 'transfer'
  | 'labor_day'
  | 'mlk_day'
  | 'october_recess'
  | 'november_recess'
  | 'spring_recess'
  | 'no_classes';
export type StringArr = string[];
export type NumberArr = number[];

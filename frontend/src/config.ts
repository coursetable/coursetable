import type { Season } from './queries/graphql-types';

export const isDev = import.meta.env.DEV;

export const API_ENDPOINT = import.meta.env.VITE_API_ENDPOINT;

export const CARTO_API_KEY = import.meta.env.VITE_CARTO_API_KEY;

export const GRAPHQL_API_ENDPOINT = isDev
  ? 'https://localhost:8085'
  : `${import.meta.env.VITE_API_ENDPOINT}/ferry`;

// Used for which season to show by default in catalog and worksheet
export const CUR_SEASON = '202701' as Season;

// Courses in the current year have no evaluations yet. Also: if both the
// listing and the API "latest" term are in this set, we skip the worksheet
// "add latest offering?" modal (avoids false "past semester" across that
// window).
export const CUR_YEAR = ['202602', '202603', '202701'] as Season[];

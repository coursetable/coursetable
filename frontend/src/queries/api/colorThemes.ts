import { toast } from 'sonner';
import z from 'zod';
import { fetchAPI } from './fetchAPI';

const colorThemeSchema = z.object({
  id: z.number(),
  name: z.string(),
  colors: z.array(z.string()),
  // Classic, which can't be edited or deleted
  isDefault: z.boolean(),
});

export type ColorTheme = z.infer<typeof colorThemeSchema>;

function handleColorThemeError(err: string) {
  switch (err) {
    case 'TOO_MANY_THEMES':
      toast.error('You can have up to 32 themes');
      return true;
    case 'THEME_NOT_FOUND':
      toast.error('Theme not found');
      return true;
    default:
      return false;
  }
}

export async function fetchColorThemes() {
  return await fetchAPI(`/colorThemes?_=${Date.now()}`, {
    schema: z.object({ data: z.array(colorThemeSchema) }),
    breadcrumb: {
      category: 'colorThemes',
      message: 'Fetching color themes',
    },
  });
}

export async function createColorTheme(name: string, colors: string[]) {
  return await fetchAPI('/colorThemes/create', {
    body: { name, colors },
    schema: colorThemeSchema,
    breadcrumb: {
      category: 'colorThemes',
      message: 'Creating color theme',
    },
    handleErrorCode: handleColorThemeError,
  });
}

export async function updateColorTheme(
  id: number,
  name: string,
  colors: string[],
) {
  return await fetchAPI('/colorThemes/update', {
    body: { id, name, colors },
    schema: colorThemeSchema,
    breadcrumb: {
      category: 'colorThemes',
      message: 'Updating color theme',
    },
    handleErrorCode: handleColorThemeError,
  });
}

// `keepColors`: whether worksheets using the theme keep their courses' current
// colors, instead of switching them to the default theme's
export async function deleteColorTheme(id: number, keepColors: boolean) {
  return await fetchAPI('/colorThemes/delete', {
    body: { id, keepColors },
    breadcrumb: {
      category: 'colorThemes',
      message: 'Deleting color theme',
    },
    handleErrorCode: handleColorThemeError,
  });
}

import type express from 'express';
import LZString from 'lz-string';
import { renderCoursePreviewImage } from './link-preview.image.js';
import { getSdk } from './link-preview.queries.js';
import { getReleaseOgMetadata } from './releases-manifest.js';
import { FRONTEND_ENDPOINT, graphqlClient } from '../config.js';
import winston from '../logging/winston.js';

const SITE_ORIGIN = new URL(FRONTEND_ENDPOINT).origin;

// Escapes special HTML characters to prevent XSS when interpolating
// user-controlled values into HTML strings
function escapeHtml(value: unknown): string {
  return String(value)
    .replace(/&/gu, '&amp;')
    .replace(/</gu, '&lt;')
    .replace(/>/gu, '&gt;')
    .replace(/"/gu, '&quot;')
    .replace(/'/gu, '&#39;');
}

const defaultMetadata = {
  title: 'CourseTable',
  description:
    'CourseTable offers a clean and effective way for Yale students to find the courses they want, bringing together course information, student evaluations, and course demand statistics in an intuitive interface. It is run by a small team of volunteers within the Yale Computer Society and is completely open source.',
  image: `${SITE_ORIGIN}/favicon.png`,
};

type JsonLdObject = { [key: string]: unknown };

type PageModel = {
  title: string;
  description: string;
  image: string;
  // Whether the image is a wide card rather than a small logo
  largeImage?: boolean;
  canonicalUrl: string;
  jsonLd?: JsonLdObject;
};

function webPageJsonLd(
  url: string,
  name: string,
  description: string,
): JsonLdObject {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebPage',
    url,
    name,
    description,
    isPartOf: {
      '@type': 'WebSite',
      name: 'CourseTable',
      url: SITE_ORIGIN,
    },
  };
}

function jsonLdScript(data: JsonLdObject): string {
  return `<script type="application/ld+json">${JSON.stringify(data).replace(/</gu, '\\u003c')}</script>`;
}

function renderTemplate(page: PageModel): string {
  const { title, description, image, largeImage, canonicalUrl, jsonLd } = page;
  const ld = jsonLd ? jsonLdScript(jsonLd) : '';
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<link rel="canonical" href="${escapeHtml(canonicalUrl)}" />
<title>${escapeHtml(title)}</title>
<meta name="description" content="${escapeHtml(description)}" />
<meta property="og:title" content="${escapeHtml(title)}" />
<meta property="og:description" content="${escapeHtml(description)}" />
<meta property="og:locale" content="en_US" />
<meta property="og:image" content="${escapeHtml(image)}" />
<meta property="og:type" content="website" />
<meta property="og:url" content="${escapeHtml(canonicalUrl)}" />
<meta name="twitter:card" content="${largeImage ? 'summary_large_image' : 'summary'}" />
<meta name="twitter:title" content="${escapeHtml(title)}" />
<meta name="twitter:description" content="${escapeHtml(description)}" />
<meta name="twitter:image" content="${escapeHtml(image)}" />
${ld}
</head>
<body>
<h1>${escapeHtml(title)}</h1>
<p>${escapeHtml(description)}</p>
</body>
</html>`;
}

/** Null when `urlOrPath` is not a valid URL against SITE_ORIGIN. */
function toAbsoluteCoursetableUrl(urlOrPath: string): string | null {
  try {
    const u = new URL(urlOrPath, SITE_ORIGIN);
    if (u.origin !== SITE_ORIGIN)
      return `${SITE_ORIGIN}${u.pathname}${u.search}`;
    return `${u.origin}${u.pathname}${u.search}`;
  } catch {
    return null;
  }
}

function pathnameFromCanonicalUrl(canonicalUrl: string): string | null {
  try {
    return new URL(canonicalUrl).pathname;
  } catch {
    return null;
  }
}

function normalizedCanonicalUrl(
  pathname: string,
  originalCanonicalUrl: string,
): string {
  // Worksheet previews depend on the `ws` query param.
  if (pathname === '/worksheet') return originalCanonicalUrl;
  return `${SITE_ORIGIN}${pathname}`;
}

// The course-modal query looks like 202403-10471 (season code-CRN)
async function fetchListing(query: unknown) {
  if (!/^\d{6}-\d{5}$/u.test(String(query))) return null;
  const [seasonCode, crn] = String(query).split('-');
  if (!seasonCode || !crn) return null;
  const data = await getSdk(graphqlClient).courseMetadata({
    listingId:
      (Number.parseInt(seasonCode, 10) - 200000) * 100000 +
      Number.parseInt(crn, 10),
  });
  return data.listings_by_pk;
}

async function getCourseLinkPreviewPage(
  courseModalParam: string,
  apiOrigin: string,
): Promise<PageModel | null> {
  try {
    const listing = await fetchListing(courseModalParam);
    if (!listing) return null;
    const title = `${listing.course_code} ${listing.section.padStart(2, '0')} ${listing.course.title} | CourseTable`;
    const description = truncatedText(
      listing.course.description,
      300,
      'No description available',
    );
    const canonicalUrl = `${SITE_ORIGIN}/catalog?course-modal=${courseModalParam}`;
    const courseName = `${listing.course_code} ${listing.section.padStart(2, '0')}: ${listing.course.title}`;
    const jsonLd: JsonLdObject = {
      '@context': 'https://schema.org',
      '@type': 'Course',
      name: courseName,
      description: truncatedText(listing.course.description, 500, description),
      url: canonicalUrl,
      provider: {
        '@type': 'Organization',
        name: 'CourseTable',
        url: SITE_ORIGIN,
      },
    };
    return {
      title,
      description,
      image: `${apiOrigin}/api/link-preview/image?course-modal=${encodeURIComponent(courseModalParam)}`,
      largeImage: true,
      canonicalUrl,
      jsonLd,
    };
  } catch (err) {
    winston.warn(`courseMetadata link-preview failed: ${String(err)}`);
    return null;
  }
}

async function getProfessorLinkPreviewPage(
  professorId: number,
  rawProfParam: string,
): Promise<PageModel | null> {
  try {
    const data = await getSdk(graphqlClient).professorMetadata({
      professorId,
    });
    const [prof] = data.professors;
    if (!prof) return null;
    const canonicalUrl = `${SITE_ORIGIN}/catalog?prof-modal=${rawProfParam}`;
    const title = `${prof.name} | CourseTable`;
    const description =
      prof.courses_taught > 0
        ? `View ${prof.name}'s courses and teaching history on CourseTable (${prof.courses_taught} courses).`
        : `View ${prof.name}'s courses on CourseTable.`;
    const jsonLd: JsonLdObject = {
      '@context': 'https://schema.org',
      '@type': 'Person',
      name: prof.name,
      url: canonicalUrl,
      jobTitle: 'Instructor',
      worksFor: { '@type': 'Organization', name: 'Yale University' },
    };
    return {
      title,
      description,
      image: defaultMetadata.image,
      canonicalUrl,
      jsonLd,
    };
  } catch (err) {
    winston.warn(`professorMetadata link-preview failed: ${String(err)}`);
    return null;
  }
}

function getWorksheetMetadata(url: string) {
  try {
    const urlObj = new URL(url, SITE_ORIGIN);
    if (urlObj.pathname !== '/worksheet') return null;

    const wsParam = urlObj.searchParams.get('ws');
    if (!wsParam) return null;

    try {
      const decompressed = LZString.decompressFromEncodedURIComponent(wsParam);
      if (!decompressed) return null;

      const parsed = JSON.parse(decompressed) as {
        name?: string;
        creatorName?: string;
      };

      if (!parsed.name) return null;

      const title = parsed.creatorName
        ? `${parsed.name} by ${parsed.creatorName} | CourseTable Worksheet`
        : `${parsed.name} | CourseTable Worksheet`;
      const description = parsed.creatorName
        ? `View ${parsed.creatorName}'s worksheet: ${parsed.name}`
        : `View worksheet: ${parsed.name}`;

      return {
        title,
        description,
        image: defaultMetadata.image,
      };
    } catch {
      return null;
    }
  } catch {
    return null;
  }
}

/**
 * @param pathname - Path only (e.g. `/releases/quist`); used for static release
 *   pages so query strings on the original `url` param do not break matching.
 * @param worksheetSourceUrl - Full canonical URL; worksheet previews need
 *   `?ws=`.
 */
async function getPageMetadata(pathname: string, worksheetSourceUrl: string) {
  const worksheetMetadata = getWorksheetMetadata(worksheetSourceUrl);
  if (worksheetMetadata) return worksheetMetadata;

  const releaseOg = await getReleaseOgMetadata(pathname);
  if (releaseOg) {
    return {
      title: releaseOg.title,
      description: releaseOg.description,
      image: releaseOg.image,
    };
  }

  return defaultMetadata;
}

async function pageFromUrlQueryParam(urlParam: string): Promise<PageModel> {
  const originalCanonicalUrl = toAbsoluteCoursetableUrl(urlParam);
  if (originalCanonicalUrl === null) return defaultPageModel();

  const pathname = pathnameFromCanonicalUrl(originalCanonicalUrl);
  if (pathname === null) return defaultPageModel();

  const canonicalUrl = normalizedCanonicalUrl(pathname, originalCanonicalUrl);
  const metadata = await getPageMetadata(pathname, canonicalUrl);
  return {
    ...metadata,
    canonicalUrl,
    jsonLd: webPageJsonLd(canonicalUrl, metadata.title, metadata.description),
  };
}

function defaultPageModel(canonicalUrl: string = SITE_ORIGIN): PageModel {
  return {
    ...defaultMetadata,
    canonicalUrl,
    jsonLd: webPageJsonLd(
      canonicalUrl,
      defaultMetadata.title,
      defaultMetadata.description,
    ),
  };
}

function firstQueryValue(q: unknown): string {
  if (typeof q === 'string') return q;
  if (Array.isArray(q) && typeof q[0] === 'string') return q[0];
  return '';
}

async function resolveLinkPreviewPage(
  req: express.Request,
): Promise<PageModel> {
  const courseQ = req.query['course-modal'];
  const profQ = req.query['prof-modal'];
  const urlQ = req.query.url;
  if (firstQueryValue(urlQ))
    return await pageFromUrlQueryParam(firstQueryValue(urlQ));
  if (typeof courseQ === 'string') {
    const parsed = await getCourseLinkPreviewPage(
      courseQ,
      // The image is served by this same API
      `${req.protocol}://${req.get('host') ?? 'api.coursetable.com'}`,
    );
    return (
      parsed ??
      defaultPageModel(
        `${SITE_ORIGIN}/catalog?course-modal=${encodeURIComponent(courseQ)}`,
      )
    );
  }
  if (typeof profQ === 'string') {
    const trimmed = profQ.trim();
    const id = Number.parseInt(trimmed, 10);
    if (!/^\d+$/u.test(trimmed) || !Number.isInteger(id) || id < 1) {
      return defaultPageModel(
        `${SITE_ORIGIN}/catalog?prof-modal=${encodeURIComponent(trimmed)}`,
      );
    }
    const parsed = await getProfessorLinkPreviewPage(id, trimmed);
    return (
      parsed ??
      defaultPageModel(
        `${SITE_ORIGIN}/catalog?prof-modal=${encodeURIComponent(trimmed)}`,
      )
    );
  }
  return defaultPageModel();
}

export async function generateLinkPreview(
  req: express.Request,
  res: express.Response,
): Promise<void> {
  const courseQ = req.query['course-modal'];
  const profQ = req.query['prof-modal'];
  const urlQ = req.query.url;
  const hasCourseModal = typeof courseQ === 'string' && courseQ.length > 0;
  const hasProfModal = typeof profQ === 'string' && profQ.length > 0;
  const hasUrl = Boolean(firstQueryValue(urlQ));
  winston.info(
    `Link preview request: hasCourseModal=${String(hasCourseModal)} hasProfModal=${String(hasProfModal)} hasUrl=${String(hasUrl)}, UA=${String(req.headers['user-agent'] ?? '')}`,
  );

  let page = defaultPageModel();
  try {
    page = await resolveLinkPreviewPage(req);
  } catch (err) {
    winston.warn(`Link preview resolve failed: ${String(err)}`);
  }

  const pagePath = pathnameFromCanonicalUrl(page.canonicalUrl) ?? 'unknown';
  winston.info(`Generated link preview for path=${pagePath}`);

  res
    .header('Content-Type', 'text/html; charset=utf-8')
    .send(renderTemplate(page));
}

// Rendered images by course-modal value. Bounded so it can't grow without
// limit, expiring with the same lifetime as the Cache-Control header, and
// storing the promise so concurrent requests for a course share one render.
const IMAGE_CACHE_MAX_ENTRIES = 200;
const IMAGE_CACHE_TTL_MS = 24 * 60 * 60 * 1000;
const imageCache = new Map<
  string,
  { expiresAt: number; image: Promise<Buffer | null> }
>();

function getCoursePreviewImage(query: string): Promise<Buffer | null> {
  const cached = imageCache.get(query);
  if (cached && cached.expiresAt > Date.now()) return cached.image;
  imageCache.delete(query);

  const image = fetchListing(query).then((listing) =>
    listing ? renderCoursePreviewImage(listing) : null,
  );
  imageCache.set(query, { expiresAt: Date.now() + IMAGE_CACHE_TTL_MS, image });
  // Maps iterate in insertion order, so the first key is the oldest entry
  if (imageCache.size > IMAGE_CACHE_MAX_ENTRIES)
    imageCache.delete(imageCache.keys().next().value!);

  // Only keep successful renders; unknown courses and failures are retried
  const evict = () => {
    if (imageCache.get(query)?.image === image) imageCache.delete(query);
  };
  image.then((png) => {
    if (!png) evict();
  }, evict);
  return image;
}

export async function generateLinkPreviewImage(
  req: express.Request,
  res: express.Response,
): Promise<void> {
  const query = req.query['course-modal'];
  const image =
    typeof query === 'string' ? await getCoursePreviewImage(query) : null;
  if (!image) {
    res.status(404).send('Course not found');
    return;
  }
  res
    .header('Content-Type', 'image/png')
    // Crawlers cache previews anyway, and course info rarely changes
    .header('Cache-Control', 'public, max-age=86400')
    .send(image);
}

function truncatedText(
  text: string | null | undefined,
  max: number,
  defaultStr: string,
): string {
  if (!text) return defaultStr;
  else if (text.length > max) return `${text.slice(0, max)}...`;
  return text;
}

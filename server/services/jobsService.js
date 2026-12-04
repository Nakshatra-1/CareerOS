const CACHE_TTL_MS = 10 * 60 * 1000; // 10 minutes
const providerCache = new Map();

export const GREENHOUSE_BOARDS = [
  { slug: 'databricks', company: 'Databricks', careersUrl: 'https://www.databricks.com/company/careers' },
  { slug: 'stripe', company: 'Stripe', careersUrl: 'https://stripe.com/jobs' },
  { slug: 'coinbase', company: 'Coinbase', careersUrl: 'https://www.coinbase.com/careers' },
  { slug: 'gitlab', company: 'GitLab', careersUrl: 'https://about.gitlab.com/jobs' },
  { slug: 'figma', company: 'Figma', careersUrl: 'https://www.figma.com/careers' },
];

export const LEVER_BOARDS = [
  { slug: 'palantir', company: 'Palantir', careersUrl: 'https://www.palantir.com/careers/' },
];

export const ASHBY_BOARDS = [
  { slug: 'notion', company: 'Notion', careersUrl: 'https://www.notion.so/careers' },
];

const ALLOWED_GREENHOUSE_SLUGS = new Set(GREENHOUSE_BOARDS.map((b) => b.slug));

function getCached(key) {
  const entry = providerCache.get(key);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    providerCache.delete(key);
    return null;
  }
  return entry.value;
}

function setCached(key, value) {
  if (providerCache.size > 60) {
    const oldest = providerCache.keys().next().value;
    if (oldest) providerCache.delete(oldest);
  }
  providerCache.set(key, {
    value,
    expiresAt: Date.now() + CACHE_TTL_MS,
  });
}

export function validateExternalUrl(rawUrl) {
  const trimmed = typeof rawUrl === 'string' ? rawUrl.trim() : '';
  if (!trimmed) return '';
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return '';
    }
    return parsed.href;
  } catch {
    return '';
  }
}

export function stripHtmlToText(input) {
  if (typeof input !== 'string' || !input.trim()) return '';

  const entities = {
    '&amp;': '&',
    '&lt;': '<',
    '&gt;': '>',
    '&quot;': '"',
    '&#39;': "'",
    '&apos;': "'",
    '&nbsp;': ' ',
    '&ndash;': '–',
    '&mdash;': '—',
    '&hellip;': '...',
    '&#8217;': "'",
    '&#8216;': "'",
    '&#8220;': '"',
    '&#8221;': '"',
    '&#8211;': '–',
    '&#8212;': '—',
  };

  const decodeEntities = (str) =>
    str
      .replace(/&#(\d+);/g, (_, num) => {
        const code = Number(num);
        return code >= 32 && code <= 126 ? String.fromCharCode(code) : ' ';
      })
      .replace(/&[a-z0-9#]+;/gi, (m) => entities[m.toLowerCase()] ?? ' ');

  // Decode twice to handle entity-encoded HTML (e.g., Greenhouse &lt;div&gt;)
  let text = decodeEntities(decodeEntities(input));

  text = text
    .replace(/<\s*(br|\/p|\/div|\/li|\/h[1-6]|\/tr)\s*>/gi, '\n')
    .replace(/<\s*li[^>]*>/gi, '\n• ')
    .replace(/<[^>]+>/g, ' ');

  return decodeEntities(text)
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .replace(/[ \t]{2,}/g, ' ')
    .trim();
}

function toIsoDateOrNull(raw) {
  if (!raw) return null;
  const d = new Date(raw);
  if (Number.isNaN(d.getTime())) return null;
  return d.toISOString();
}

function inferEmploymentType(title, rawType = '') {
  const combined = `${title || ''} ${rawType || ''}`.toLowerCase();
  if (/\b(intern|internship|trainee|apprentice|co-op|coop)\b/.test(combined)) {
    return 'Internship';
  }
  if (/\bpart[- ]?time\b/.test(combined)) {
    return 'Part-time';
  }
  if (/\bcontract|freelance|temporary\b/.test(combined)) {
    return 'Contract';
  }
  if (/\bfull[- ]?time|fulltime\b/.test(combined)) {
    return 'Full-time';
  }
  return 'Not specified';
}

function inferExperienceLevel(title, rawLevel = '', employmentType = '') {
  if (employmentType === 'Internship') return 'Internship';
  const combined = `${title || ''} ${rawLevel || ''}`.toLowerCase();
  if (/\b(intern|internship|trainee|apprentice)\b/.test(combined)) {
    return 'Internship';
  }
  if (/\b(new grad|graduate|entry[- ]?level|junior|fresher|university|campus)\b/.test(combined)) {
    return 'Entry-level / Graduate';
  }
  if (/\b(senior|staff|principal|lead|director|manager|vp|head of)\b/.test(combined)) {
    return 'Experienced';
  }
  return 'Not specified';
}

function inferDomain(title, rawCategory = '') {
  const combined = `${title || ''} ${rawCategory || ''}`.toLowerCase();
  if (/\b(data|ml|ai|machine learning|analytics|scientist|llm|deep learning)\b/.test(combined)) {
    return 'Data & AI';
  }
  if (/\b(security|cloud|devops|sre|infrastructure|platform|network|sysadmin)\b/.test(combined)) {
    return 'Cloud & Security';
  }
  if (/\b(design|ux|ui|product manager|product management|figma)\b/.test(combined)) {
    return 'Product & Design';
  }
  if (/\b(software|engineer|developer|frontend|backend|full[- ]?stack|mobile|ios|android|web|qa|test)\b/.test(combined)) {
    return 'Software Engineering';
  }
  return rawCategory ? String(rawCategory).trim().slice(0, 50) : 'General';
}

function inferWorkMode({ explicitMode, isRemoteFlag, locationText, titleText }) {
  if (explicitMode) {
    const m = String(explicitMode).toLowerCase();
    if (m.includes('remote')) return 'Remote';
    if (m.includes('hybrid')) return 'Hybrid';
    if (m.includes('on-site') || m.includes('onsite') || m.includes('office')) {
      return 'On-site';
    }
  }
  if (isRemoteFlag === true) return 'Remote';
  const combined = `${locationText || ''} ${titleText || ''}`.toLowerCase();
  if (/\bremote\b/.test(combined) && !/\bnon-remote\b/.test(combined)) {
    return 'Remote';
  }
  if (/\bhybrid\b/.test(combined)) {
    return 'Hybrid';
  }
  if (/\bon-?site\b/.test(combined)) {
    return 'On-site';
  }
  return 'Not specified';
}

function formatAdzunaSalary(item) {
  const min = Number(item?.salary_min);
  const max = Number(item?.salary_max);
  if (!Number.isFinite(min) && !Number.isFinite(max)) return 'Not specified';
  if (min <= 0 && max <= 0) return 'Not specified';
  const fmt = (n) => `₹${Math.round(n).toLocaleString('en-IN')}`;
  if (min > 0 && max > 0 && min !== max) {
    return `${fmt(min)} – ${fmt(max)} / yr`;
  }
  const val = max > 0 ? max : min;
  return `${fmt(val)} / yr`;
}

function formatJobicySalary(job) {
  const min = Number(job?.annualSalaryMin || job?.salaryMin);
  const max = Number(job?.annualSalaryMax || job?.salaryMax);
  const currency = job?.salaryCurrency || 'USD';
  if ((!Number.isFinite(min) || min <= 0) && (!Number.isFinite(max) || max <= 0)) {
    return 'Not specified';
  }
  if (min > 0 && max > 0 && min !== max) {
    return `${currency} ${Math.round(min).toLocaleString('en-US')} – ${Math.round(max).toLocaleString('en-US')} / yr`;
  }
  const val = max > 0 ? max : min;
  return `${currency} ${Math.round(val).toLocaleString('en-US')} / yr`;
}

async function fetchAdzunaIndia({ q = '', location = '', page = 1 }) {
  const appId = process.env.ADZUNA_APP_ID?.trim();
  const appKey = process.env.ADZUNA_APP_KEY?.trim();

  if (!appId || !appKey) {
    return {
      status: {
        id: 'adzuna_in',
        name: 'Adzuna India',
        configured: false,
        ok: false,
        count: 0,
        message:
          'Adzuna India feed is not configured yet (set ADZUNA_APP_ID and ADZUNA_APP_KEY on the server).',
      },
      jobs: [],
    };
  }

  const cleanQ = (q || 'internship trainee graduate fresher software').trim();
  const cleanWhere = location.trim();
  const cacheKey = `adzuna:${cleanQ}:${cleanWhere}:${page}`;
  const cached = getCached(cacheKey);
  if (cached) return cached;

  try {
    const params = new URLSearchParams({
      app_id: appId,
      app_key: appKey,
      results_per_page: '25',
      what: cleanQ,
      sort_by: 'date',
      'content-type': 'application/json',
    });
    if (cleanWhere && cleanWhere.toLowerCase() !== 'remote') {
      params.set('where', cleanWhere);
    }

    const url = `https://api.adzuna.com/v1/api/jobs/in/search/${Math.max(1, page)}?${params.toString()}`;
    const res = await fetch(url, {
      headers: { 'User-Agent': 'CareerOS/1.0' },
      signal: AbortSignal.timeout(8000),
    });

    if (!res.ok) {
      return {
        status: {
          id: 'adzuna_in',
          name: 'Adzuna India',
          configured: true,
          ok: false,
          count: 0,
          message: `Adzuna India returned status ${res.status}.`,
        },
        jobs: [],
      };
    }

    const json = await res.json();
    const rawList = Array.isArray(json?.results) ? json.results : [];

    const jobs = rawList
      .map((item) => {
        const applyUrl = validateExternalUrl(item?.redirect_url);
        if (!applyUrl || !item?.title) return null;
        const loc = item.location?.display_name || 'India';
        const description = stripHtmlToText(item.description || '');
        const employmentType = inferEmploymentType(
          item.title,
          item.contract_time || item.contract_type || ''
        );

        return {
          id: `adzuna-${item.id}`,
          externalId: String(item.id),
          sourceId: 'adzuna_in',
          sourceName: 'Adzuna India',
          sourceUrl: 'https://www.adzuna.in',
          title: String(item.title).trim(),
          company: item.company?.display_name?.trim() || 'Not specified',
          location: loc,
          workMode: inferWorkMode({
            locationText: loc,
            titleText: `${item.title} ${description.slice(0, 300)}`,
          }),
          employmentType,
          experienceLevel: inferExperienceLevel(item.title, '', employmentType),
          domain: inferDomain(item.title, item.category?.label || ''),
          salary: formatAdzunaSalary(item),
          postedAt: toIsoDateOrNull(item.created),
          deadline: 'Not specified',
          summary: description.slice(0, 260) || 'See original Adzuna India listing for full details.',
          description: description || 'Full description available on the original listing page.',
          eligibility: 'See original listing',
          applyUrl,
          listingUrl: applyUrl,
          detailLookup: null,
        };
      })
      .filter(Boolean);

    const result = {
      status: {
        id: 'adzuna_in',
        name: 'Adzuna India',
        configured: true,
        ok: true,
        count: jobs.length,
        message: 'Live India listings active.',
      },
      jobs,
    };
    setCached(cacheKey, result);
    return result;
  } catch (err) {
    return {
      status: {
        id: 'adzuna_in',
        name: 'Adzuna India',
        configured: true,
        ok: false,
        count: 0,
        message:
          err?.name === 'TimeoutError'
            ? 'Adzuna India request timed out.'
            : 'Unable to reach Adzuna India right now.',
      },
      jobs: [],
    };
  }
}

async function fetchJobicyJobs(q = '') {
  const cleanTag = q.trim().split(/\s+/)[0]?.toLowerCase() || '';
  const cacheKey = `jobicy:${cleanTag}`;
  const cached = getCached(cacheKey);
  if (cached) return cached;

  try {
    const params = new URLSearchParams({ count: '40' });
    if (cleanTag && /^[a-z0-9-]+$/i.test(cleanTag) && cleanTag.length >= 2) {
      params.set('tag', cleanTag);
    }

    const res = await fetch(`https://jobicy.com/api/jobs?${params.toString()}`, {
      headers: { 'User-Agent': 'CareerOS/1.0' },
      signal: AbortSignal.timeout(8000),
    });

    if (!res.ok) {
      return {
        status: {
          id: 'jobicy',
          name: 'Jobicy',
          configured: true,
          ok: false,
          count: 0,
          message: `Jobicy returned status ${res.status}.`,
        },
        jobs: [],
      };
    }

    const json = await res.json();
    const rawList = Array.isArray(json?.jobs) ? json.jobs : [];

    const jobs = rawList
      .map((item) => {
        const applyUrl = validateExternalUrl(item?.url);
        if (!applyUrl || !item?.jobTitle) return null;

        const rawTypes = Array.isArray(item.jobType) ? item.jobType.join(' ') : String(item.jobType || '');
        const employmentType = inferEmploymentType(item.jobTitle, rawTypes);
        const rawIndustry = Array.isArray(item.jobIndustry)
          ? item.jobIndustry[0] || ''
          : String(item.jobIndustry || '');
        const description = stripHtmlToText(item.jobDescription || item.jobExcerpt || '');
        const excerpt = stripHtmlToText(item.jobExcerpt || '') || description.slice(0, 260);
        const geo = item.jobGeo ? `Remote (${item.jobGeo})` : 'Remote';

        return {
          id: `jobicy-${item.id}`,
          externalId: String(item.id),
          sourceId: 'jobicy',
          sourceName: 'Jobicy',
          sourceUrl: 'https://jobicy.com',
          title: stripHtmlToText(item.jobTitle),
          company: item.companyName?.trim() || 'Not specified',
          location: geo,
          workMode: 'Remote',
          employmentType,
          experienceLevel: inferExperienceLevel(item.jobTitle, item.jobLevel || '', employmentType),
          domain: inferDomain(item.jobTitle, rawIndustry),
          salary: formatJobicySalary(item),
          postedAt: toIsoDateOrNull(item.pubDate),
          deadline: item.expiryDate ? String(item.expiryDate).slice(0, 20) : 'Not specified',
          summary: excerpt.slice(0, 260) || 'Remote listing via Jobicy.',
          description: description || excerpt || 'Full description available on Jobicy.',
          eligibility: item.jobGeo ? `Remote geography: ${item.jobGeo}` : 'See original listing',
          applyUrl,
          listingUrl: applyUrl,
          detailLookup: null,
        };
      })
      .filter(Boolean);

    const result = {
      status: {
        id: 'jobicy',
        name: 'Jobicy',
        configured: true,
        ok: true,
        count: jobs.length,
        message: 'Live remote jobs active.',
      },
      jobs,
    };
    setCached(cacheKey, result);
    return result;
  } catch (err) {
    return {
      status: {
        id: 'jobicy',
        name: 'Jobicy',
        configured: true,
        ok: false,
        count: 0,
        message:
          err?.name === 'TimeoutError'
            ? 'Jobicy API request timed out.'
            : 'Unable to reach Jobicy right now.',
      },
      jobs: [],
    };
  }
}

async function fetchGreenhouseBoard(board) {
  const cacheKey = `gh:${board.slug}`;
  const cached = getCached(cacheKey);
  if (cached) return cached;

  const res = await fetch(
    `https://boards-api.greenhouse.io/v1/boards/${board.slug}/jobs`,
    {
      headers: { 'User-Agent': 'CareerOS/1.0' },
      signal: AbortSignal.timeout(8000),
    }
  );
  if (!res.ok) {
    throw new Error(`Greenhouse ${board.slug} returned ${res.status}`);
  }
  const json = await res.json();
  const rawList = Array.isArray(json?.jobs) ? json.jobs : [];

  const jobs = rawList
    .map((item) => {
      const applyUrl = validateExternalUrl(item?.absolute_url);
      if (!applyUrl || !item?.title) return null;
      const loc = item.location?.name?.trim() || 'Not specified';
      const employmentType = inferEmploymentType(item.title, '');

      return {
        id: `gh-${board.slug}-${item.id}`,
        externalId: String(item.id),
        sourceId: 'greenhouse',
        sourceName: `Greenhouse (${board.company})`,
        sourceUrl: board.careersUrl,
        title: String(item.title).trim(),
        company: item.company_name?.trim() || board.company,
        location: loc,
        workMode: inferWorkMode({ locationText: loc, titleText: item.title }),
        employmentType,
        experienceLevel: inferExperienceLevel(item.title, '', employmentType),
        domain: inferDomain(item.title),
        salary: 'Not specified',
        postedAt: toIsoDateOrNull(item.first_published || item.updated_at),
        deadline: item.application_deadline
          ? String(item.application_deadline).slice(0, 20)
          : 'Not specified',
        summary: `${board.company} opening in ${loc}. Click to load full role description from Greenhouse.`,
        description: '',
        eligibility:
          item.education === 'education_required'
            ? 'Relevant degree / education required (see full posting)'
            : 'See original listing',
        applyUrl,
        listingUrl: applyUrl,
        detailLookup: {
          provider: 'greenhouse',
          board: board.slug,
          jobId: String(item.id),
        },
      };
    })
    .filter(Boolean);

  setCached(cacheKey, jobs);
  return jobs;
}

async function fetchLeverBoard(board) {
  const cacheKey = `lever:${board.slug}`;
  const cached = getCached(cacheKey);
  if (cached) return cached;

  const res = await fetch(
    `https://api.lever.co/v0/postings/${board.slug}?mode=json`,
    {
      headers: { 'User-Agent': 'CareerOS/1.0' },
      signal: AbortSignal.timeout(8000),
    }
  );
  if (!res.ok) {
    throw new Error(`Lever ${board.slug} returned ${res.status}`);
  }
  const rawList = await res.json();
  if (!Array.isArray(rawList)) return [];

  const jobs = rawList
    .map((item) => {
      const applyUrl = validateExternalUrl(item?.applyUrl || item?.hostedUrl);
      const listingUrl = validateExternalUrl(item?.hostedUrl || item?.applyUrl);
      if (!applyUrl || !item?.text) return null;

      const loc = item.categories?.location?.trim() || 'Not specified';
      const commitment = item.categories?.commitment || '';
      const employmentType = inferEmploymentType(item.text, commitment);
      const description = stripHtmlToText(
        item.descriptionPlain || item.description || item.descriptionBodyPlain || ''
      );

      return {
        id: `lever-${board.slug}-${item.id}`,
        externalId: String(item.id),
        sourceId: 'lever',
        sourceName: `Lever (${board.company})`,
        sourceUrl: board.careersUrl,
        title: String(item.text).trim(),
        company: board.company,
        location: loc,
        workMode: inferWorkMode({
          explicitMode: item.workplaceType,
          locationText: loc,
          titleText: item.text,
        }),
        employmentType,
        experienceLevel: inferExperienceLevel(item.text, '', employmentType),
        domain: inferDomain(item.text, item.categories?.team || ''),
        salary: 'Not specified',
        postedAt: toIsoDateOrNull(item.createdAt),
        deadline: 'Not specified',
        summary: description.slice(0, 260) || `${board.company} opening in ${loc}.`,
        description: description || 'See original Lever posting for full description.',
        eligibility: 'See original listing',
        applyUrl,
        listingUrl: listingUrl || applyUrl,
        detailLookup: null,
      };
    })
    .filter(Boolean);

  setCached(cacheKey, jobs);
  return jobs;
}

async function fetchAshbyBoard(board) {
  const cacheKey = `ashby:${board.slug}`;
  const cached = getCached(cacheKey);
  if (cached) return cached;

  const res = await fetch(
    `https://api.ashbyhq.com/posting-api/job-board/${board.slug}`,
    {
      headers: { 'User-Agent': 'CareerOS/1.0' },
      signal: AbortSignal.timeout(8000),
    }
  );
  if (!res.ok) {
    throw new Error(`Ashby ${board.slug} returned ${res.status}`);
  }
  const json = await res.json();
  const rawList = Array.isArray(json?.jobs) ? json.jobs : [];

  const jobs = rawList
    .filter((item) => item?.isListed !== false)
    .map((item) => {
      const applyUrl = validateExternalUrl(item?.applyUrl || item?.jobUrl);
      const listingUrl = validateExternalUrl(item?.jobUrl || item?.applyUrl);
      if (!applyUrl || !item?.title) return null;

      const loc = item.location?.trim() || 'Not specified';
      const employmentType = inferEmploymentType(item.title, item.employmentType || '');
      const description = stripHtmlToText(
        item.descriptionPlain || item.descriptionHtml || ''
      );

      return {
        id: `ashby-${board.slug}-${item.id}`,
        externalId: String(item.id),
        sourceId: 'ashby',
        sourceName: `Ashby (${board.company})`,
        sourceUrl: board.careersUrl,
        title: String(item.title).trim(),
        company: board.company,
        location: loc,
        workMode: inferWorkMode({
          explicitMode: item.workplaceType,
          isRemoteFlag: item.isRemote,
          locationText: loc,
          titleText: item.title,
        }),
        employmentType,
        experienceLevel: inferExperienceLevel(item.title, '', employmentType),
        domain: inferDomain(item.title, item.department || item.team || ''),
        salary: 'Not specified',
        postedAt: toIsoDateOrNull(item.publishedAt),
        deadline: 'Not specified',
        summary: description.slice(0, 260) || `${board.company} opening in ${loc}.`,
        description: description || 'See original Ashby posting for full description.',
        eligibility: 'See original listing',
        applyUrl,
        listingUrl: listingUrl || applyUrl,
        detailLookup: null,
      };
    })
    .filter(Boolean);

  setCached(cacheKey, jobs);
  return jobs;
}

async function fetchPublicAtsFeeds() {
  const tasks = [
    ...GREENHOUSE_BOARDS.map((b) => ({
      provider: 'greenhouse',
      label: b.company,
      run: () => fetchGreenhouseBoard(b),
    })),
    ...LEVER_BOARDS.map((b) => ({
      provider: 'lever',
      label: b.company,
      run: () => fetchLeverBoard(b),
    })),
    ...ASHBY_BOARDS.map((b) => ({
      provider: 'ashby',
      label: b.company,
      run: () => fetchAshbyBoard(b),
    })),
  ];

  const settled = await Promise.allSettled(tasks.map((t) => t.run()));
  const byProvider = {
    greenhouse: { jobs: [], okBoards: 0, totalBoards: GREENHOUSE_BOARDS.length },
    lever: { jobs: [], okBoards: 0, totalBoards: LEVER_BOARDS.length },
    ashby: { jobs: [], okBoards: 0, totalBoards: ASHBY_BOARDS.length },
  };

  settled.forEach((res, idx) => {
    const meta = tasks[idx];
    if (res.status === 'fulfilled') {
      byProvider[meta.provider].jobs.push(...res.value);
      byProvider[meta.provider].okBoards += 1;
    }
  });

  const statuses = [
    {
      id: 'greenhouse',
      name: 'Greenhouse Boards',
      configured: true,
      ok: byProvider.greenhouse.okBoards > 0,
      count: byProvider.greenhouse.jobs.length,
      message: `${byProvider.greenhouse.okBoards}/${byProvider.greenhouse.totalBoards} public company boards active.`,
    },
    {
      id: 'lever',
      name: 'Lever Boards',
      configured: true,
      ok: byProvider.lever.okBoards > 0,
      count: byProvider.lever.jobs.length,
      message: `${byProvider.lever.okBoards}/${byProvider.lever.totalBoards} public company board active.`,
    },
    {
      id: 'ashby',
      name: 'Ashby Boards',
      configured: true,
      ok: byProvider.ashby.okBoards > 0,
      count: byProvider.ashby.jobs.length,
      message: `${byProvider.ashby.okBoards}/${byProvider.ashby.totalBoards} public company board active.`,
    },
  ];

  return {
    statuses,
    jobs: [
      ...byProvider.greenhouse.jobs,
      ...byProvider.lever.jobs,
      ...byProvider.ashby.jobs,
    ],
  };
}

function deduplicateJobs(jobs) {
  const seenKey = new Set();
  const seenUrl = new Set();
  const out = [];

  for (const job of jobs) {
    const key = `${job.company.toLowerCase()}::${job.title.toLowerCase()}`;
    const url = job.applyUrl.toLowerCase();
    if (seenKey.has(key) || seenUrl.has(url)) continue;
    seenKey.add(key);
    seenUrl.add(url);
    out.push(job);
  }
  return out;
}

function scoreStudentRelevance(job, profileSkills = [], targetRole = '') {
  let score = 0;
  const hay = `${job.title} ${job.location} ${job.domain} ${job.summary}`.toLowerCase();

  if (/\b(india|bengaluru|bangalore|hyderabad|mumbai|pune|delhi|noida|gurgaon|chennai)\b/.test(hay)) {
    score += 4;
  }
  if (job.employmentType === 'Internship' || job.experienceLevel === 'Internship') {
    score += 4;
  } else if (job.experienceLevel === 'Entry-level / Graduate') {
    score += 3;
  }
  if (job.workMode === 'Remote') {
    score += 1.5;
  }
  if (job.sourceId === 'adzuna_in') {
    score += 2;
  }

  if (targetRole) {
    const tokens = targetRole
      .toLowerCase()
      .split(/[^a-z0-9]+/)
      .filter((t) => t.length >= 3);
    tokens.forEach((tok) => {
      if (hay.includes(tok)) score += 1.5;
    });
  }

  profileSkills.slice(0, 10).forEach((skill) => {
    const s = String(skill).toLowerCase().trim();
    if (s.length >= 2 && hay.includes(s)) score += 1;
  });

  if (job.postedAt) {
    const ageDays = (Date.now() - new Date(job.postedAt).getTime()) / (1000 * 60 * 60 * 24);
    if (ageDays <= 7) score += 2;
    else if (ageDays <= 30) score += 1;
  }

  return score;
}

export async function searchLiveJobs({
  q = '',
  location = '',
  workMode = 'all',
  employmentType = 'all',
  level = 'all',
  domain = 'all',
  source = 'all',
  sort = 'relevant',
  page = 1,
  limit = 18,
  skills = [],
  targetRole = '',
} = {}) {
  const safePage = Math.max(1, Number(page) || 1);
  const safeLimit = Math.min(40, Math.max(6, Number(limit) || 18));

  const [adzunaRes, jobicyRes, atsRes] = await Promise.all([
    source === 'all' || source === 'adzuna_in'
      ? fetchAdzunaIndia({ q, location, page: safePage })
      : Promise.resolve({ status: null, jobs: [] }),
    source === 'all' || source === 'jobicy'
      ? fetchJobicyJobs(q)
      : Promise.resolve({ status: null, jobs: [] }),
    source === 'all' || ['greenhouse', 'lever', 'ashby'].includes(source)
      ? fetchPublicAtsFeeds()
      : Promise.resolve({ statuses: [], jobs: [] }),
  ]);

  const providerStatuses = [
    adzunaRes.status,
    jobicyRes.status,
    ...atsRes.statuses,
  ].filter(Boolean);

  let combined = deduplicateJobs([
    ...adzunaRes.jobs,
    ...jobicyRes.jobs,
    ...atsRes.jobs,
  ]);

  const qLower = q.trim().toLowerCase();
  const locLower = location.trim().toLowerCase();

  combined = combined.filter((job) => {
    if (source !== 'all' && job.sourceId !== source) return false;
    if (workMode !== 'all' && job.workMode !== workMode) return false;
    if (employmentType !== 'all' && job.employmentType !== employmentType) return false;
    if (level === 'student') {
      const isStudentFit =
        job.employmentType === 'Internship' ||
        job.experienceLevel === 'Internship' ||
        job.experienceLevel === 'Entry-level / Graduate';
      if (!isStudentFit) return false;
    }
    if (domain !== 'all' && job.domain !== domain) return false;
    if (locLower) {
      const locHay = `${job.location} ${job.workMode}`.toLowerCase();
      if (!locHay.includes(locLower)) return false;
    }
    if (qLower) {
      const hay = `${job.title} ${job.company} ${job.location} ${job.domain} ${job.summary}`.toLowerCase();
      const terms = qLower.split(/\s+/).filter(Boolean);
      if (!terms.every((t) => hay.includes(t))) return false;
    }
    return true;
  });

  if (sort === 'newest') {
    combined.sort((a, b) => {
      const ta = a.postedAt ? new Date(a.postedAt).getTime() : 0;
      const tb = b.postedAt ? new Date(b.postedAt).getTime() : 0;
      return tb - ta;
    });
  } else {
    combined.sort((a, b) => {
      const diff =
        scoreStudentRelevance(b, skills, targetRole) -
        scoreStudentRelevance(a, skills, targetRole);
      if (diff !== 0) return diff;
      const ta = a.postedAt ? new Date(a.postedAt).getTime() : 0;
      const tb = b.postedAt ? new Date(b.postedAt).getTime() : 0;
      return tb - ta;
    });
  }

  const totalCount = combined.length;
  const totalPages = Math.max(1, Math.ceil(totalCount / safeLimit));
  const clampedPage = Math.min(safePage, totalPages);
  const start = (clampedPage - 1) * safeLimit;
  const items = combined.slice(start, start + safeLimit);

  return {
    items,
    totalCount,
    page: clampedPage,
    limit: safeLimit,
    totalPages,
    hasMore: clampedPage < totalPages,
    providerStatuses,
    fetchedAt: new Date().toISOString(),
  };
}

export async function fetchGreenhouseJobDetail(boardSlug, jobId) {
  const cleanBoard = String(boardSlug || '').trim().toLowerCase();
  const cleanId = String(jobId || '').trim();

  if (!ALLOWED_GREENHOUSE_SLUGS.has(cleanBoard) || !/^[0-9a-zA-Z_-]{1,40}$/.test(cleanId)) {
    return null;
  }

  const cacheKey = `gh-detail:${cleanBoard}:${cleanId}`;
  const cached = getCached(cacheKey);
  if (cached) return cached;

  const res = await fetch(
    `https://boards-api.greenhouse.io/v1/boards/${cleanBoard}/jobs/${cleanId}`,
    {
      headers: { 'User-Agent': 'CareerOS/1.0' },
      signal: AbortSignal.timeout(8000),
    }
  );
  if (!res.ok) {
    throw new Error(`Greenhouse detail returned ${res.status}`);
  }
  const item = await res.json();
  const description = stripHtmlToText(item?.content || '');
  const applyUrl = validateExternalUrl(item?.absolute_url);

  const detail = {
    description: description || 'Full description available on the employer page.',
    summary: description.slice(0, 260),
    location: item?.location?.name?.trim() || 'Not specified',
    postedAt: toIsoDateOrNull(item?.first_published || item?.updated_at),
    deadline: item?.application_deadline
      ? String(item.application_deadline).slice(0, 20)
      : 'Not specified',
    applyUrl,
  };

  setCached(cacheKey, detail);
  return detail;
}

export function getJobProviderConfigSummary() {
  const adzunaConfigured = Boolean(
    process.env.ADZUNA_APP_ID?.trim() && process.env.ADZUNA_APP_KEY?.trim()
  );
  return [
    {
      id: 'adzuna_in',
      name: 'Adzuna India',
      requiresCredentials: true,
      configured: adzunaConfigured,
    },
    {
      id: 'jobicy',
      name: 'Jobicy Public Remote API',
      requiresCredentials: false,
      configured: true,
    },
    {
      id: 'greenhouse',
      name: 'Greenhouse Public Boards',
      requiresCredentials: false,
      configured: true,
      boards: GREENHOUSE_BOARDS.map((b) => b.company),
    },
    {
      id: 'lever',
      name: 'Lever Public Boards',
      requiresCredentials: false,
      configured: true,
      boards: LEVER_BOARDS.map((b) => b.company),
    },
    {
      id: 'ashby',
      name: 'Ashby Public Boards',
      requiresCredentials: false,
      configured: true,
      boards: ASHBY_BOARDS.map((b) => b.company),
    },
  ];
}

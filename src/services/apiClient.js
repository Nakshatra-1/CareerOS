export class ApiError extends Error {
  constructor(message, status = 500, code = 'API_ERROR') {
    super(message);
    this.status = status;
    this.code = code;
  }
}

export async function fetchBackendHealth() {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 5000);

  try {
    const response = await fetch('/api/health', {
      method: 'GET',
      signal: controller.signal,
    });

    if (!response.ok) {
      throw new ApiError(`Health check failed with status ${response.status}`, response.status);
    }

    return await response.json();
  } finally {
    clearTimeout(timer);
  }
}

export async function fetchLiveJobs(params = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 16000);

  try {
    const query = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && String(v).trim() !== '') {
        query.set(k, String(v).trim());
      }
    });

    const response = await fetch(`/api/ai/jobs?${query.toString()}`, {
      method: 'GET',
      signal: controller.signal,
    });
    const json = await response.json().catch(() => null);
    if (!response.ok || !json?.ok) {
      throw new ApiError(
        json?.error?.message || `Unable to load live jobs (${response.status}).`,
        response.status,
        json?.error?.code || 'JOBS_FETCH_ERROR'
      );
    }
    return json.data;
  } catch (error) {
    if (error.name === 'AbortError') {
      throw new ApiError('Live job search timed out. Please try again.', 504, 'CLIENT_TIMEOUT');
    }
    if (error instanceof ApiError) throw error;
    throw new ApiError(
      'Unable to reach the CareerOS backend to fetch live opportunities.',
      0,
      'NETWORK_ERROR'
    );
  } finally {
    clearTimeout(timer);
  }
}

export async function fetchLiveJobDetail({ provider, board, id }) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 12000);

  try {
    const query = new URLSearchParams({ provider, board, id });
    const response = await fetch(`/api/ai/jobs/detail?${query.toString()}`, {
      method: 'GET',
      signal: controller.signal,
    });
    const json = await response.json().catch(() => null);
    if (!response.ok || !json?.ok) {
      throw new ApiError(
        json?.error?.message || `Unable to load job details (${response.status}).`,
        response.status
      );
    }
    return json.data;
  } finally {
    clearTimeout(timer);
  }
}

export async function postAiEndpoint(path, body) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 32000);

  try {
    const response = await fetch(path, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
      signal: controller.signal,
    });

    const json = await response.json().catch(() => null);

    if (!response.ok || !json?.ok) {
      const errMessage =
        json?.error?.message || `Request failed with status ${response.status}`;
      const errCode = json?.error?.code || 'API_ERROR';
      throw new ApiError(errMessage, response.status, errCode);
    }

    return json;
  } catch (error) {
    if (error.name === 'AbortError') {
      throw new ApiError(
        'The AI request timed out. Please try again.',
        504,
        'CLIENT_TIMEOUT'
      );
    }
    if (error instanceof ApiError) {
      throw error;
    }
    throw new ApiError(
      'Unable to connect to the CareerOS backend. Make sure the Express server is running.',
      0,
      'NETWORK_ERROR'
    );
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Produces a deterministic fingerprint for profile + optional active role/extra
 * so repeated AI calls can be safely cached in localStorage.
 */
export function buildProfileCacheKey(profile, extra = '') {
  if (!profile) return '';
  const normalized = {
    name: (profile.name || '').trim(),
    degreeBranch: (profile.degreeBranch || '').trim(),
    academicYear: (profile.academicYear || '').trim(),
    graduationYear: (profile.graduationYear || '').trim(),
    interests: [...(profile.interests || [])].sort(),
    skills: [...(profile.skills || [])].sort(),
    careerGoals: (profile.careerGoals || '').trim(),
    weeklyHours: Number(profile.weeklyHours) || 8,
    targetRole: (profile.targetRole || '').trim(),
    extra,
  };
  return JSON.stringify(normalized);
}

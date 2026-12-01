const STORAGE_KEY = 'osx.progress.v1';

export interface ProgressData {
  visited: string[];
  quizPassed: string[];
  /** The lesson opened most recently (for "pick up where you left off"). */
  last: string | null;
}

function empty(): ProgressData {
  return { visited: [], quizPassed: [], last: null };
}

export function loadProgress(): ProgressData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return empty();
    const parsed = JSON.parse(raw) as Partial<ProgressData>;
    return {
      visited: Array.isArray(parsed.visited)
        ? parsed.visited.filter((x): x is string => typeof x === 'string')
        : [],
      quizPassed: Array.isArray(parsed.quizPassed)
        ? parsed.quizPassed.filter((x): x is string => typeof x === 'string')
        : [],
      last: typeof parsed.last === 'string' ? parsed.last : null,
    };
  } catch {
    return empty();
  }
}

function saveProgress(data: ProgressData) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // non-critical preference (private mode / quota)
  }
}

export function markLessonVisited(lessonId: string): ProgressData {
  const data = loadProgress();
  const fresh = !data.visited.includes(lessonId);
  if (fresh) data.visited.push(lessonId);
  if (fresh || data.last !== lessonId) {
    data.last = lessonId;
    saveProgress(data);
  }
  return data;
}

export function markQuizPassed(lessonId: string): ProgressData {
  const data = loadProgress();
  let changed = false;
  if (!data.visited.includes(lessonId)) {
    data.visited.push(lessonId);
    changed = true;
  }
  if (!data.quizPassed.includes(lessonId)) {
    data.quizPassed.push(lessonId);
    changed = true;
  }
  if (changed) saveProgress(data);
  return data;
}

/** Forget every visited lesson and passed quiz. */
export function resetProgress(): ProgressData {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // non-critical preference (private mode / quota)
  }
  return empty();
}

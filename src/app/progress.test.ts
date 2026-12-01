import { beforeEach, describe, expect, it } from 'vitest';
import { loadProgress, markLessonVisited, markQuizPassed } from './progress';

describe('progress persistence', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('records visited and quiz-passed lessons without duplicates', () => {
    expect(loadProgress()).toEqual({ visited: [], quizPassed: [], last: null });
    markLessonVisited('cpu-scheduler');
    markLessonVisited('cpu-scheduler');
    expect(loadProgress()).toEqual({
      visited: ['cpu-scheduler'],
      quizPassed: [],
      last: 'cpu-scheduler',
    });

    markQuizPassed('interrupts');
    markQuizPassed('interrupts');
    expect(loadProgress()).toEqual({
      visited: ['cpu-scheduler', 'interrupts'],
      quizPassed: ['interrupts'],
      last: 'cpu-scheduler',
    });
  });

  it('remembers the most recently opened lesson, even one visited before', () => {
    markLessonVisited('a');
    markLessonVisited('b');
    markLessonVisited('a');
    expect(loadProgress()).toMatchObject({ visited: ['a', 'b'], last: 'a' });
  });

  it('recovers cleanly from malformed JSON in localStorage', () => {
    localStorage.setItem('osx.progress.v1', '{not json');
    expect(loadProgress()).toEqual({ visited: [], quizPassed: [], last: null });
  });
});

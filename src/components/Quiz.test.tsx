import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { I18nProvider } from '@/i18n/I18nProvider';
import type { QuizQuestion } from '@/lessons/types';
import { Quiz } from './Quiz';

const QUESTIONS: QuizQuestion[] = [
  {
    kind: 'choice',
    prompt: { en: 'Pick B', 'zh-TW': '選 B' },
    options: [
      { en: 'A', 'zh-TW': 'A' },
      { en: 'B', 'zh-TW': 'B' },
    ],
    answer: 1,
    explanation: { en: 'B is right.', 'zh-TW': 'B 正確。' },
  },
  {
    kind: 'number',
    prompt: { en: 'Enter 1000', 'zh-TW': '輸入 1000' },
    answer: 1000,
    tolerance: 0.5,
    unit: 'ns',
    explanation: { en: 'Exactly 1000.', 'zh-TW': '剛好 1000。' },
  },
];

describe('Quiz', () => {
  it('grades choice and comma-formatted numeric answers, tracks score, fires onAllCorrect and resets', async () => {
    const user = userEvent.setup();
    const onAllCorrect = vi.fn();
    render(
      <I18nProvider locale="en">
        <Quiz questions={QUESTIONS} onAllCorrect={onAllCorrect} />
      </I18nProvider>,
    );

    await user.click(screen.getByRole('radio', { name: 'B' }));
    const checks = screen.getAllByRole('button', { name: 'Check' });
    await user.click(checks[0]!);
    expect(screen.getByText('1 / 2 correct')).toBeInTheDocument();
    expect(onAllCorrect).not.toHaveBeenCalled();

    const numInput = screen.getByPlaceholderText('Your answer');
    await user.type(numInput, '1,000');
    await user.click(checks[1]!);
    expect(screen.getByText('2 / 2 correct')).toBeInTheDocument();
    expect(onAllCorrect).toHaveBeenCalledTimes(1);

    await user.click(screen.getByRole('button', { name: 'Reset quiz' }));
    expect(screen.queryByText('2 / 2 correct')).not.toBeInTheDocument();
    expect(screen.getByPlaceholderText('Your answer')).toHaveValue('');
  });

  it('ignores Enter on an empty numeric answer and labels the field with its question', async () => {
    const user = userEvent.setup();
    render(
      <I18nProvider locale="en">
        <Quiz questions={QUESTIONS} />
      </I18nProvider>,
    );
    const input = screen.getByRole('textbox', { name: /Enter 1000/ });
    await user.type(input, '{Enter}');
    expect(screen.queryByText(/correct$/)).not.toBeInTheDocument();
    await user.type(input, '7{Enter}');
    expect(screen.getByText('0 / 2 correct')).toBeInTheDocument();
  });

  it('accepts a typographic minus and offers a keyboard with a minus key for negative answers', async () => {
    const user = userEvent.setup();
    const negative: QuizQuestion[] = [
      {
        kind: 'number',
        prompt: { en: 'Enter minus one', 'zh-TW': '輸入負一' },
        answer: -1,
        explanation: { en: 'It is −1.', 'zh-TW': '是 −1。' },
      },
    ];
    render(
      <I18nProvider locale="en">
        <Quiz questions={negative} />
      </I18nProvider>,
    );
    const input = screen.getByRole('textbox', { name: /minus one/ });
    expect(input).toHaveAttribute('inputmode', 'text');
    await user.type(input, '\u22121{Enter}');
    expect(screen.getByText('1 / 1 correct')).toBeInTheDocument();
  });

  it("offers to load a question's data into the simulator only when it has tryIt", async () => {
    const user = userEvent.setup();
    const onTry = vi.fn();
    const qs: QuizQuestion[] = [
      {
        kind: 'number',
        tryIt: { preset: 'sjf' },
        prompt: { en: 'With data', 'zh-TW': '有資料' },
        answer: 1,
        explanation: { en: 'e', 'zh-TW': 'e' },
      },
      {
        kind: 'number',
        prompt: { en: 'Without', 'zh-TW': '沒有' },
        answer: 1,
        explanation: { en: 'e', 'zh-TW': 'e' },
      },
    ];
    render(
      <I18nProvider locale="en">
        <Quiz questions={qs} onTry={onTry} />
      </I18nProvider>,
    );
    const buttons = screen.getAllByRole('button', { name: 'Open this data in the simulator' });
    expect(buttons).toHaveLength(1);
    await user.click(buttons[0]!);
    expect(onTry).toHaveBeenCalledWith({ preset: 'sjf' });
  });
  it('does not count an answer checked after "Show answer"', async () => {
    const user = userEvent.setup();
    const onAllCorrect = vi.fn();
    render(
      <I18nProvider locale="en">
        <Quiz questions={[QUESTIONS[0]!]} onAllCorrect={onAllCorrect} />
      </I18nProvider>,
    );
    await user.click(screen.getByRole('radio', { name: 'A' }));
    await user.click(screen.getByRole('button', { name: 'Check' }));
    await user.click(screen.getByRole('button', { name: 'Show answer' }));
    await user.click(screen.getByRole('radio', { name: 'B' }));
    await user.click(screen.getByRole('button', { name: 'Check' }));
    expect(
      screen.getByText('Correct — not counted, since the answer was shown.'),
    ).toBeInTheDocument();
    expect(screen.getByText('0 / 1 correct')).toBeInTheDocument();
    expect(onAllCorrect).not.toHaveBeenCalled();
  });

  it('accepts a numeric answer typed with full-width digits', async () => {
    const user = userEvent.setup();
    render(
      <I18nProvider locale="en">
        <Quiz questions={[QUESTIONS[1]!]} />
      </I18nProvider>,
    );
    await user.type(screen.getByPlaceholderText('Your answer'), '１０００．２');
    await user.click(screen.getByRole('button', { name: 'Check' }));
    expect(screen.getByText('1 / 1 correct')).toBeInTheDocument();
  });
});

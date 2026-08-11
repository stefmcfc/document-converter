import { describe, test, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import EditExportStep from './EditExportStep';

const slides = [
  { id: 1, title: 'One', content: 'body one', html: '<p>body one</p>', notes: '' },
  { id: 2, title: 'Two', content: 'body two', html: '<p>body two</p>', notes: '' },
];

function setup(overrides = {}) {
  const props = {
    slides,
    onSlidesChange: vi.fn(),
    theme: 'dark',
    onRenderMarkdown: vi.fn().mockResolvedValue('<p>rendered</p>'),
    format: 'pdf',
    includeNotesPref: false,
    onEnhance: vi.fn().mockResolvedValue(slides),
    onExport: vi.fn().mockResolvedValue(new Blob(['x'])),
    enhancementAvailable: true,
    onBackToFormat: vi.fn(),
    ...overrides,
  };
  render(<EditExportStep {...props} />);
  return props;
}

beforeEach(() => {
  globalThis.URL.createObjectURL = vi.fn().mockReturnValue('blob:mock');
  globalThis.URL.revokeObjectURL = vi.fn();
  vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('EditExportStep', () => {
  test('shows the chosen format and theme, and downloads on export (EARS 8)', async () => {
    const user = userEvent.setup();
    const props = setup();
    expect(screen.getByText(/exporting as/i)).toHaveTextContent('PDF');
    expect(screen.getByText(/exporting as/i)).toHaveTextContent('dark');

    await user.click(screen.getByRole('button', { name: /^download pdf$/i }));
    expect(props.onExport).toHaveBeenCalledWith(false); // includeNotesPref false, no hasNotes
  });

  test('export resolves includeNotes from the preference and actual notes present', async () => {
    const user = userEvent.setup();
    const withNotes = [{ ...slides[0], notes: 'some notes' }, slides[1]];
    const props = setup({ slides: withNotes, includeNotesPref: true });
    await user.click(screen.getByRole('button', { name: /^download pdf$/i }));
    expect(props.onExport).toHaveBeenCalledWith(true);
  });

  test('shows a hint instead of exporting notes when the preference is on but none exist', () => {
    setup({ includeNotesPref: true });
    expect(screen.getByText(/none exist yet/i)).toBeInTheDocument();
  });

  test('switching tabs and editing content updates the right slide', async () => {
    const user = userEvent.setup();
    const props = setup();
    await user.click(screen.getByRole('tab', { name: 'Two' }));
    await user.type(screen.getByLabelText(/slide content/i), '!');
    const lastCall = props.onSlidesChange.mock.calls.at(-1)[0];
    expect(lastCall.find((s) => s.id === 2).content).toBe('body two!');
  });

  test('blurring the textarea re-renders html via onRenderMarkdown', async () => {
    const user = userEvent.setup();
    const props = setup();
    await user.click(screen.getByLabelText(/slide content/i));
    await user.tab();
    expect(props.onRenderMarkdown).toHaveBeenCalled();
  });

  test('enhance offers per-slide and revert-all, matching the old Enhance step (unchanged semantics)', async () => {
    const user = userEvent.setup();
    const enhanced = slides.map((s) => ({ ...s, content: `${s.content} enhanced` }));
    const props = setup({ onEnhance: vi.fn().mockResolvedValue(enhanced) });

    await user.click(screen.getByRole('button', { name: /improve wording/i }));
    expect(props.onEnhance).toHaveBeenCalledWith(slides, 'improve');
    expect(await screen.findByRole('button', { name: /revert all \(2\)/i })).toBeInTheDocument();
    expect(screen.getAllByRole('button', { name: /^revert$/i })).toHaveLength(2);
  });

  test('the back link calls onBackToFormat', async () => {
    const user = userEvent.setup();
    const props = setup();
    await user.click(screen.getByRole('button', { name: /change format\/style/i }));
    expect(props.onBackToFormat).toHaveBeenCalled();
  });
});

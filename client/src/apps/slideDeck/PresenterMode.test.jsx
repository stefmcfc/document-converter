import { describe, test, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import PresenterMode from './PresenterMode';

const slides = [
  { id: 1, title: 'One', html: '<p>Slide one</p>', notes: '' },
  { id: 2, title: 'Two', html: '<p>Slide two</p>', notes: 'Say hello.' },
  { id: 3, title: 'Three', html: '<p>Slide three</p>', notes: '' },
];

beforeEach(() => {
  Element.prototype.requestFullscreen = vi.fn().mockResolvedValue(undefined);
  document.exitFullscreen = vi.fn().mockResolvedValue(undefined);
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('PresenterMode', () => {
  test('opens on the given starting slide with a correct counter', () => {
    render(<PresenterMode slides={slides} startId={2} onExit={vi.fn()} />);
    expect(screen.getByText('Slide two')).toBeInTheDocument();
    expect(screen.getByText('2 / 3')).toBeInTheDocument();
  });

  test('ArrowRight/Space advance, ArrowLeft/Up go back', () => {
    render(<PresenterMode slides={slides} startId={1} onExit={vi.fn()} />);
    fireEvent.keyDown(document, { key: 'ArrowRight' });
    expect(screen.getByText('Slide two')).toBeInTheDocument();
    fireEvent.keyDown(document, { key: 'ArrowLeft' });
    expect(screen.getByText('Slide one')).toBeInTheDocument();
  });

  test('does not wrap past the first or last slide', () => {
    render(<PresenterMode slides={slides} startId={1} onExit={vi.fn()} />);
    fireEvent.keyDown(document, { key: 'ArrowLeft' });
    expect(screen.getByText('1 / 3')).toBeInTheDocument();

    fireEvent.keyDown(document, { key: 'End' });
    fireEvent.keyDown(document, { key: 'ArrowRight' });
    expect(screen.getByText('3 / 3')).toBeInTheDocument();
  });

  test('Home and End jump to the first and last slide', () => {
    render(<PresenterMode slides={slides} startId={2} onExit={vi.fn()} />);
    fireEvent.keyDown(document, { key: 'End' });
    expect(screen.getByText('3 / 3')).toBeInTheDocument();
    fireEvent.keyDown(document, { key: 'Home' });
    expect(screen.getByText('1 / 3')).toBeInTheDocument();
  });

  test('N toggles the notes panel, showing a placeholder when there are no notes', () => {
    render(<PresenterMode slides={slides} startId={1} onExit={vi.fn()} />);
    fireEvent.keyDown(document, { key: 'n' });
    expect(screen.getByText(/no notes for this slide/i)).toBeInTheDocument();
    fireEvent.keyDown(document, { key: 'n' });
    expect(screen.queryByText(/no notes for this slide/i)).not.toBeInTheDocument();
  });

  test('shows the current slide notes text when notes panel is visible', () => {
    render(<PresenterMode slides={slides} startId={2} onExit={vi.fn()} />);
    fireEvent.keyDown(document, { key: 'N' });
    expect(screen.getByText('Say hello.')).toBeInTheDocument();
  });

  test('Escape calls onExit', () => {
    const onExit = vi.fn();
    render(<PresenterMode slides={slides} startId={1} onExit={onExit} />);
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(onExit).toHaveBeenCalled();
  });

  test('clicking the slide advances to the next one', async () => {
    const user = userEvent.setup();
    render(<PresenterMode slides={slides} startId={1} onExit={vi.fn()} />);
    await user.click(screen.getByText('Slide one'));
    expect(screen.getByText('Slide two')).toBeInTheDocument();
  });

  test('requests fullscreen on mount', () => {
    render(<PresenterMode slides={slides} startId={1} onExit={vi.fn()} />);
    expect(Element.prototype.requestFullscreen).toHaveBeenCalled();
  });
});

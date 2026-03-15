import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import Translator from '../Translator';

global.fetch = jest.fn();

describe('Translator component', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('renders input, swap button, and translate button', () => {
    render(<Translator />);
    expect(screen.getByPlaceholderText(/enter text/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /swap languages/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /translate/i })).toBeInTheDocument();
  });

  it('swaps language direction and clears input when swap button is clicked', async () => {
    render(<Translator />);
    const input = screen.getByPlaceholderText(/enter text in english/i);
    await userEvent.type(input, 'Hello');
    expect(input).toHaveValue('Hello');

    await userEvent.click(screen.getByRole('button', { name: /swap languages/i }));

    expect(screen.getByPlaceholderText(/enter text in spanish/i)).toBeInTheDocument();
    expect(screen.getByPlaceholderText(/enter text in spanish/i)).toHaveValue('');
  });

  it('shows translated text after successful translation', async () => {
    (global.fetch as jest.Mock).mockResolvedValueOnce({
      ok: true,
      json: async () => ({ translatedText: 'Hola mundo' }),
    });

    render(<Translator />);
    await userEvent.type(screen.getByPlaceholderText(/enter text/i), 'Hello world');
    await userEvent.click(screen.getByRole('button', { name: /translate/i }));

    await waitFor(() => {
      expect(screen.getByText('Hola mundo')).toBeInTheDocument();
    });
  });

  it('shows loading state while translating and clears it afterwards', async () => {
    let resolvePromise!: (value: unknown) => void;
    (global.fetch as jest.Mock).mockReturnValueOnce(
      new Promise((res) => { resolvePromise = res; })
    );

    render(<Translator />);
    await userEvent.type(screen.getByPlaceholderText(/enter text/i), 'Hello');
    await userEvent.click(screen.getByRole('button', { name: /translate/i }));

    expect(screen.getByText(/translating/i)).toBeInTheDocument();

    resolvePromise({
      ok: true,
      json: async () => ({ translatedText: 'Hola' }),
    });

    await waitFor(() => {
      expect(screen.queryByText(/translating/i)).not.toBeInTheDocument();
    });
  });

  it('shows error message on failed translation', async () => {
    (global.fetch as jest.Mock).mockResolvedValueOnce({
      ok: false,
      json: async () => ({ error: 'Translation request failed' }),
    });

    render(<Translator />);
    await userEvent.type(screen.getByPlaceholderText(/enter text/i), 'Hello');
    await userEvent.click(screen.getByRole('button', { name: /translate/i }));

    await waitFor(() => {
      expect(screen.getByText(/translation request failed/i)).toBeInTheDocument();
    });
  });

  it('disables translate button when input is empty', () => {
    render(<Translator />);
    expect(screen.getByRole('button', { name: /translate/i })).toBeDisabled();
  });

  it('clears output when input changes after a translation', async () => {
    (global.fetch as jest.Mock).mockResolvedValueOnce({
      ok: true,
      json: async () => ({ translatedText: 'Hola' }),
    });

    render(<Translator />);
    const input = screen.getByPlaceholderText(/enter text/i);
    await userEvent.type(input, 'Hello');
    await userEvent.click(screen.getByRole('button', { name: /translate/i }));
    await waitFor(() => expect(screen.getByText('Hola')).toBeInTheDocument());

    await userEvent.type(input, ' world');
    expect(screen.queryByText('Hola')).not.toBeInTheDocument();
  });
});

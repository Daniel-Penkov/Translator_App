import { render, screen } from '@testing-library/react';
import Home from '../page';

// Translator makes no fetch calls on mount; no need to mock fetch here.
describe('Home page', () => {
  it('renders the Translator heading', () => {
    render(<Home />);
    expect(screen.getByRole('heading', { name: /translator/i })).toBeInTheDocument();
  });
});

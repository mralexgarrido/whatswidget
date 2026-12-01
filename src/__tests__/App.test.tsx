import { fireEvent, render, screen } from '@testing-library/react';
import App from '../App';

describe('WhatsWidget', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('renders the branded application header and code button', () => {
    render(<App />);
    expect(screen.getByText('WhatsWidget')).toBeInTheDocument();
    expect(screen.getByText('Get Code')).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: 'View on GitHub' }),
    ).toHaveAttribute('rel', 'noopener noreferrer');
  });

  it('renders streamlined workspace tabs in settings panel', () => {
    render(<App />);
    expect(screen.getByRole('tab', { name: 'Setup' })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: 'Messages' })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: 'Team' })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: 'Hours' })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: 'Style' })).toBeInTheDocument();
  });

  it('allows selecting a preset template and preserves a custom business name', () => {
    render(<App />);
    expect(screen.getByText('4. Ready-made Templates')).toBeInTheDocument();

    const nameInput = screen.getByLabelText('Business or team name');
    fireEvent.change(nameInput, { target: { value: 'Sunrise Florals' } });

    fireEvent.click(screen.getByText('Sales & Inquiries'));
    expect(nameInput).toHaveValue('Sunrise Florals');
    expect(
      screen.getAllByText('Ask us about pricing & custom plans').length,
    ).toBeGreaterThan(0);
  });

  it('shows sample phone warning in Get Code modal until replaced', () => {
    render(<App />);
    fireEvent.click(screen.getByText('Get Code'));

    expect(screen.getByText('Your Custom Widget Code')).toBeInTheDocument();
    expect(screen.getByText('Copy Code')).toBeInTheDocument();
    expect(screen.getByRole('dialog')).toHaveAttribute('aria-modal', 'true');
    expect(
      screen.getByText(/Still using the sample phone number/i),
    ).toBeInTheDocument();

    // Platform guide tabs switch install steps
    fireEvent.click(screen.getByRole('tab', { name: 'Shopify' }));
    expect(screen.getByText(/theme\.liquid/i)).toBeInTheDocument();

    // Update number jumps back to Quick Setup
    fireEvent.click(screen.getByRole('button', { name: 'Update number' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    const phoneInput = screen.getByLabelText('WhatsApp Phone Number');
    fireEvent.change(phoneInput, { target: { value: '+14155550199' } });
    expect(screen.getByText('Valid WhatsApp number')).toBeInTheDocument();

    fireEvent.click(screen.getByText('Get Code'));
    expect(
      screen.queryByText(/Still using the sample phone number/i),
    ).not.toBeInTheDocument();
  });

  it('provides a dedicated mobile preview workspace and preview viewport toggle', () => {
    render(<App />);
    const previewButton = screen.getByRole('button', { name: 'Preview' });
    const customizeButton = screen.getByRole('button', { name: 'Customize' });

    expect(customizeButton).toHaveAttribute('aria-pressed', 'true');
    fireEvent.click(previewButton);
    expect(previewButton).toHaveAttribute('aria-pressed', 'true');
    expect(customizeButton).toHaveAttribute('aria-pressed', 'false');
    expect(
      screen.getByRole('main', { name: 'Widget preview' }),
    ).toBeInTheDocument();

    const offlineBtn = screen.getByRole('button', { name: 'Offline' });
    fireEvent.click(offlineBtn);
    expect(screen.getByText(/We are currently offline/i)).toBeInTheDocument();
  });

  it('allows loading an existing widget snippet via Load Snippet modal', () => {
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: 'Load Snippet' }));
    expect(screen.getByText('Load an Existing Widget')).toBeInTheDocument();

    const textarea = screen.getByLabelText('Existing WhatsWidget embed code');
    fireEvent.change(textarea, {
      target: {
        value:
          '<script>(function(){var config = {"name":"Oak Street Dental","phoneNumber":"+14155550123"};})();</script>',
      },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Load Settings' }));

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.getByLabelText('Business or team name')).toHaveValue(
      'Oak Street Dental',
    );
    expect(screen.getByLabelText('WhatsApp Phone Number')).toHaveValue(
      '+14155550123',
    );
  });

  it('closes the code dialog with Escape', () => {
    render(<App />);
    fireEvent.click(screen.getByText('Get Code'));
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });
});

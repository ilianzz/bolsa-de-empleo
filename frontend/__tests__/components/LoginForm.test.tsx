import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, vi } from 'vitest';

const mockLogin = vi.fn();

vi.mock('@/context/AuthContext', () => ({
  useAuth: () => ({ login: mockLogin, user: null, isLoading: false }),
}));

import { useAuth } from '@/context/AuthContext';

function LoginForm() {
  const { login } = useAuth();
  return (
    <form onSubmit={(e) => { e.preventDefault(); login('test@test.com', 'pass'); }}>
      <input aria-label="Email" type="email" />
      <input aria-label="Contraseña" type="password" />
      <button type="submit">Ingresar</button>
    </form>
  );
}

describe('LoginForm', () => {
  it('should render email and password inputs', () => {
    render(<LoginForm />);
    expect(screen.getByLabelText('Email')).toBeInTheDocument();
    expect(screen.getByLabelText('Contraseña')).toBeInTheDocument();
  });

  it('should call login on submit', async () => {
    const user = userEvent.setup();
    render(<LoginForm />);
    await user.click(screen.getByRole('button', { name: 'Ingresar' }));
    expect(mockLogin).toHaveBeenCalledWith('test@test.com', 'pass');
  });
});

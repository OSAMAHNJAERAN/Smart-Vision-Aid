export type ValidationErrors = {
  name?: string;
  email?: string;
  password?: string;
  confirm?: string;
};

export function validateLogin(email: string, password: string): ValidationErrors {
  const errors: ValidationErrors = {};
  if (!email.trim()) errors.email = 'Email is required.';
  else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errors.email = 'Enter a valid email address.';
  if (!password) errors.password = 'Password is required.';
  else if (password.length < 8) errors.password = 'Password must be at least 8 characters.';
  return errors;
}

export function validateSignUp(name: string, email: string, password: string, confirm: string): ValidationErrors {
  const errors = validateLogin(email, password);
  if (!name.trim()) errors.name = 'Full name is required.';
  if (password && confirm !== password) errors.confirm = 'Passwords do not match.';
  return errors;
}

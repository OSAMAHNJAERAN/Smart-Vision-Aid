import { validateLogin, validateSignUp } from '../src/utils/validation';

function equal(actual: unknown, expected: unknown, label: string) {
  if (JSON.stringify(actual) !== JSON.stringify(expected)) {
    throw new Error(`${label}: expected ${JSON.stringify(expected)}, received ${JSON.stringify(actual)}`);
  }
}

equal(validateLogin('', '').email, 'Email is required.', 'empty email');
equal(validateLogin('not-an-email', '12345678').email, 'Enter a valid email address.', 'invalid email');
equal(validateLogin('alex@example.com', '').password, 'Password is required.', 'empty password');
equal(validateLogin('alex@example.com', 'short').password, 'Password must be at least 8 characters.', 'short password');
equal(validateLogin('alex@example.com', 'password123'), {}, 'valid login');

equal(validateSignUp('', 'alex@example.com', 'password123', 'password123').name, 'Full name is required.', 'empty name');
equal(validateSignUp('Alex', 'alex@example.com', 'password123', 'different').confirm, 'Passwords do not match.', 'password mismatch');
equal(validateSignUp('Alex', 'alex@example.com', 'password123', 'password123'), {}, 'valid sign-up');

console.log('Authentication validation tests passed.');

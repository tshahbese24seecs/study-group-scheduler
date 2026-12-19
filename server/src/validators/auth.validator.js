const isString = (v) => typeof v === 'string';

export function validateRegister(body) {
  const errors = {};
  const raw = body || {};

  const name = isString(raw.name) ? raw.name.trim() : '';
  const username = isString(raw.username) ? raw.username.trim().toLowerCase() : '';
  const password = isString(raw.password) ? raw.password : '';

  if (!isString(raw.name) || !name) {
    errors.name = 'Name is required.';
  } else if (name.length < 2) {
    errors.name = 'Name must be at least 2 characters.';
  } else if (name.length > 40) {
    errors.name = 'Name must not exceed 40 characters.';
  }

  if (!isString(raw.username) || !username) {
    errors.username = 'Username is required.';
  } else if (username.length < 3 || username.length > 20) {
    errors.username = 'Username must be 3–20 characters long.';
  } else if (!/^[a-z0-9_]+$/.test(username)) {
    errors.username = 'Username may only contain lowercase letters, digits and underscores.';
  }

  if (!isString(raw.password) || !password) {
    errors.password = 'Password is required.';
  } else if (password.length < 8) {
    errors.password = 'Password must be at least 8 characters.';
  } else if (password.length > 72) {
    errors.password = 'Password must not exceed 72 characters.';
  }

  return { value: { name, username, password }, errors };
}

export function validateLogin(body) {
  const errors = {};
  const raw = body || {};

  const username = isString(raw.username) ? raw.username.trim().toLowerCase() : '';
  const password = isString(raw.password) ? raw.password : '';

  if (!isString(raw.username) || !username) {
    errors.username = 'Username is required.';
  }
  if (!isString(raw.password) || !password) {
    errors.password = 'Password is required.';
  }

  return { value: { username, password }, errors };
}

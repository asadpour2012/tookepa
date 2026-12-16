function readSecret(name: string): string {
  const value = process.env[name]?.trim();
  if (
    !value ||
    value.length < 32 ||
    value.toLowerCase().includes('replace_with') ||
    value === 'change_me_in_production' ||
    value === 'dev-secret-change-me'
  ) {
    throw new Error(`${name} must be configured with a random secret of at least 32 characters.`);
  }
  return value;
}

export function getJwtSecret(): string {
  return readSecret('JWT_SECRET');
}

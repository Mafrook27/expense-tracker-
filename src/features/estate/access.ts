/**
 * Who may open the private "Father's assets" recovery panel.
 *
 * Override per environment with ESTATE_ALLOWED_EMAILS (comma-separated),
 * e.g. to test on staging. The email must also be verified (Google sign-in
 * marks it verified), so nobody can claim access by registering the address
 * with a password.
 */
const DEFAULT_ALLOWED_EMAILS = ["mafrooktkc@gmail.com"];

function allowedEmails(): string[] {
  const fromEnv = (process.env.ESTATE_ALLOWED_EMAILS ?? "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
  return fromEnv.length > 0 ? fromEnv : DEFAULT_ALLOWED_EMAILS;
}

export function canAccessEstate(email: string, emailVerified: boolean): boolean {
  if (!emailVerified) return false;
  return allowedEmails().includes(email.trim().toLowerCase());
}

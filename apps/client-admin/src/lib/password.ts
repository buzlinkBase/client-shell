/** What AuthApi asks of a new password, so the person sees every rule before sending. */
export const PASSWORD_RULES: {
  label: string;
  test: (value: string) => boolean;
}[] = [
  { label: "At least 10 characters", test: (v) => v.length >= 10 },
  { label: "An uppercase letter (A–Z)", test: (v) => /[A-Z]/.test(v) },
  { label: "A lowercase letter (a–z)", test: (v) => /[a-z]/.test(v) },
  { label: "A number (0–9)", test: (v) => /\d/.test(v) },
  {
    label: "A special character, like ! @ # $ %",
    test: (v) => /[^A-Za-z0-9]/.test(v),
  },
];

export const strongEnough = (value: string) =>
  PASSWORD_RULES.every((rule) => rule.test(value));

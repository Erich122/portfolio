export const limits = { name: 80, email: 254, message: 3000 };
export type Field = keyof typeof limits;
export const fields = Object.keys(limits) as Field[];
export type Message = Record<Field, string>;
export function errorFor(k: Field, s: string) {
  if (typeof s !== "string" || !s.trim()) return "This field is required.";
  if (s.length > limits[k]) return "Please shorten this field.";
  if (
    /\p{Cc}/u.test(k === "message" ? s.replace(/[\t\n\r]/g, "") : s) ||
    /[\u202a-\u202e\u2066-\u2069]/u.test(s)
  )
    return "Remove control characters.";
  if (k === "email" && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s.trim()))
    return "Enter a complete email address.";
  if (k === "message" && s.trim().length < 10)
    return "Write at least 10 characters.";
  return "";
}
export function parseMessage(input: unknown): Message | null {
  if (!input || typeof input !== "object" || Array.isArray(input)) return null;
  const data = input as Record<string, unknown>;
  if (
    Object.keys(data).some(
      (k) => !["name", "email", "message", "website"].includes(k),
    )
  )
    return null;
  if (data.website !== undefined && data.website !== "") return null;
  const result: Message = { name: "", email: "", message: "" };
  for (const key of fields) {
    const value = data[key];
    if (typeof value !== "string" || errorFor(key, value)) return null;
    result[key] = value.trim();
  }
  return result;
}

/** Lists such as tags and chosen pages are JSON columns, since MySQL has no list type. Anything that is not text is dropped. */
export const asList = (value: unknown): string[] => (Array.isArray(value) ? value.filter((v): v is string => typeof v === "string") : []);

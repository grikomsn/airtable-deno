/**
 * Builds a query string the way Airtable expects it:
 *
 * - a list of values: `fields[]=Name&fields[]=Age`
 * - a list of objects: `sort[0][field]=Name&sort[0][direction]=asc`
 *
 * Keys and values are percent-encoded, and empty values (undefined or
 * null) are left out.
 */
export function stringifyQuery(query: Record<string, any>): string {
  const params: string[] = [];

  const add = (key: string, value: any) => {
    if (value === undefined || value === null) return;
    params.push(`${encodeURIComponent(key)}=${encodeURIComponent(value)}`);
  };

  for (const [key, value] of Object.entries(query)) {
    if (!Array.isArray(value)) {
      add(key, value);
      continue;
    }

    value.forEach((item, index) => {
      if (!(item instanceof Object)) {
        add(`${key}[]`, item);
        return;
      }

      for (const [name, itemValue] of Object.entries(item)) {
        add(`${key}[${index}][${name}]`, itemValue);
      }
    });
  }

  return params.join("&");
}

/**
 * Whether a value could be a record ID. Airtable's IDs only contain letters
 * and numbers, so they're safe to use in a URL.
 */
export function isRecordId(id: unknown): id is string {
  return typeof id === "string" && /^[A-Za-z0-9]+$/.test(id);
}

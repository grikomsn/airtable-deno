import { Airtable } from "./airtable.ts";
import { AirtableError } from "./error.ts";
import { AirtableOptions } from "./types.ts";
import { assert, assertEquals, assertRejects, assertThrows } from "./deps.ts";

const airtable = new Airtable({
  apiKey: "keyXXXXXXXXXXXXXX",
  baseId: "appXXXXXXXXXXXXXX",
  tableName: "Humans",
});

Deno.test("getRequestUrl - applies an id as a URL segment", async () => {
  const id = "recXXXXXXXXXXXXXX";
  assertEquals(
    airtable.getRequestUrl({}, id),
    "https://api.airtable.com/v0/appXXXXXXXXXXXXXX/Humans/recXXXXXXXXXXXXXX"
  );
});

Deno.test(
  "getRequestUrl - applies filterByFormula as a query param",
  async () => {
    assertEquals(
      decodeURIComponent(
        airtable.getRequestUrl({
          filterByFormula: "{Age}='27'",
        })
      ),
      "https://api.airtable.com/v0/appXXXXXXXXXXXXXX/Humans?filterByFormula={Age}='27'"
    );
  }
);

Deno.test(
  "getRequestUrl - applies multiple query params correctly",
  async () => {
    assertEquals(
      decodeURIComponent(
        airtable.getRequestUrl({
          filterByFormula: "{Age}='27'",
          maxRecords: "50",
          pageSize: 30,
        })
      ),
      "https://api.airtable.com/v0/appXXXXXXXXXXXXXX/Humans?filterByFormula={Age}='27'&maxRecords=50&pageSize=30"
    );
  }
);

Deno.test("getRequestUrl - applies a list of fields", () => {
  assertEquals(
    decodeURIComponent(airtable.getRequestUrl({ fields: ["Name", "Age"] })),
    "https://api.airtable.com/v0/appXXXXXXXXXXXXXX/Humans?fields[]=Name&fields[]=Age"
  );
});

Deno.test("getRequestUrl - applies a list of sort objects", () => {
  assertEquals(
    decodeURIComponent(
      airtable.getRequestUrl({
        sort: [
          { field: "Name", direction: "asc" },
          { field: "Age", direction: "desc" },
        ],
      })
    ),
    "https://api.airtable.com/v0/appXXXXXXXXXXXXXX/Humans?sort[0][field]=Name&sort[0][direction]=asc&sort[1][field]=Age&sort[1][direction]=desc"
  );
});

Deno.test("getRequestUrl - applies a sort object with no direction", () => {
  const url =
    "https://api.airtable.com/v0/appXXXXXXXXXXXXXX/Humans?sort[0][field]=Name";
  assertEquals(
    decodeURIComponent(airtable.getRequestUrl({ sort: [{ field: "Name" }] })),
    url
  );
  assertEquals(
    decodeURIComponent(
      airtable.getRequestUrl({ sort: [{ field: "Name", direction: undefined }] })
    ),
    url
  );
});

Deno.test("getRequestUrl - encodes special characters in lists", () => {
  assertEquals(
    airtable.getRequestUrl({
      fields: ["R&D cost"],
      sort: [{ field: "Is it = 50%?", direction: "asc" }],
    }),
    "https://api.airtable.com/v0/appXXXXXXXXXXXXXX/Humans?fields%5B%5D=R%26D%20cost&sort%5B0%5D%5Bfield%5D=Is%20it%20%3D%2050%25%3F&sort%5B0%5D%5Bdirection%5D=asc"
  );
});

Deno.test("getRequestUrl - leaves out empty lists and undefined values", () => {
  assertEquals(
    airtable.getRequestUrl({ fields: [], sort: [], offset: undefined }),
    "https://api.airtable.com/v0/appXXXXXXXXXXXXXX/Humans"
  );
});

Deno.test("getRequestUrl - applies every kind of query param together", () => {
  assertEquals(
    decodeURIComponent(
      airtable.getRequestUrl({
        fields: ["Name", "Age"],
        maxRecords: 100,
        view: "Main View",
        sort: [{ field: "Age", direction: "desc" }],
        offset: "itrXXXXXXXXXXXXXX/recXXXXXXXXXXXXXX",
      })
    ),
    "https://api.airtable.com/v0/appXXXXXXXXXXXXXX/Humans?fields[]=Name&fields[]=Age&maxRecords=100&view=Main View&sort[0][field]=Age&sort[0][direction]=desc&offset=itrXXXXXXXXXXXXXX/recXXXXXXXXXXXXXX"
  );
});

const tableUrl = "https://api.airtable.com/v0/appXXXXXXXXXXXXXX/Humans";

/**
 * Runs the function with a fake `fetch`, so that nothing is sent to Airtable,
 * and returns what it would have sent.
 */
async function captureRequest(
  fn: () => Promise<unknown>,
  response: Response = new Response("{}")
) {
  const realFetch = globalThis.fetch;
  const requests: Request[] = [];

  globalThis.fetch = (input, init) => {
    requests.push(new Request(input, init));
    return Promise.resolve(response);
  };

  try {
    await fn();
  } finally {
    globalThis.fetch = realFetch;
  }

  assertEquals(requests.length, 1);
  const [request] = requests;
  return {
    method: request.method,
    url: request.url,
    authorization: request.headers.get("Authorization"),
    contentType: request.headers.get("Content-Type"),
    body: await request.text(),
  };
}

Deno.test("select - sends a GET request with the options in the URL", async () => {
  const request = await captureRequest(() =>
    airtable.select({ maxRecords: 1, sort: [{ field: "Name" }] })
  );
  assertEquals(request.method, "GET");
  assertEquals(
    decodeURIComponent(request.url),
    `${tableUrl}?maxRecords=1&sort[0][field]=Name`
  );
  assertEquals(request.authorization, "Bearer keyXXXXXXXXXXXXXX");
});

Deno.test("select - returns the records and offset", async () => {
  const body = {
    records: [{ id: "recX", fields: { Name: "Foo" } }],
    offset: "itrX/recX",
  };
  let result: unknown;
  await captureRequest(
    async () => (result = await airtable.select()),
    Response.json(body)
  );
  assertEquals(result, body);
});

Deno.test("find - requests a single record", async () => {
  const request = await captureRequest(() => airtable.find("recX"));
  assertEquals(request.method, "GET");
  assertEquals(request.url, `${tableUrl}/recX`);
});

Deno.test("create - sends a single record", async () => {
  const request = await captureRequest(() => airtable.create({ Name: "Foo" }));
  assertEquals(request.method, "POST");
  assertEquals(request.url, tableUrl);
  assertEquals(request.contentType, "application/json");
  assertEquals(JSON.parse(request.body), { fields: { Name: "Foo" } });
});

Deno.test("create - sends multiple records with options", async () => {
  const request = await captureRequest(() =>
    airtable.create([{ Name: "Foo" }, { Name: "Bar" }], { typecast: true })
  );
  assertEquals(request.method, "POST");
  assertEquals(JSON.parse(request.body), {
    records: [{ fields: { Name: "Foo" } }, { fields: { Name: "Bar" } }],
    typecast: true,
  });
});

Deno.test("update - sends a single record as PATCH", async () => {
  const request = await captureRequest(() =>
    airtable.update("recX", { Name: "Foo" })
  );
  assertEquals(request.method, "PATCH");
  assertEquals(request.url, `${tableUrl}/recX`);
  assertEquals(JSON.parse(request.body), { fields: { Name: "Foo" } });
});

Deno.test("update - sends multiple records as PATCH", async () => {
  const records = [{ id: "recX", fields: { Name: "Foo" } }];
  const request = await captureRequest(() => airtable.update(records));
  assertEquals(request.method, "PATCH");
  assertEquals(request.url, tableUrl);
  assertEquals(JSON.parse(request.body), { records });
});

Deno.test("replace - sends a single record as PUT", async () => {
  const request = await captureRequest(() =>
    airtable.replace("recX", { Name: "Foo" })
  );
  assertEquals(request.method, "PUT");
  assertEquals(request.url, `${tableUrl}/recX`);
  assertEquals(JSON.parse(request.body), { fields: { Name: "Foo" } });
});

Deno.test("replace - sends multiple records as PUT", async () => {
  const records = [{ id: "recX", fields: { Name: "Foo" } }];
  const request = await captureRequest(() => airtable.replace(records));
  assertEquals(request.method, "PUT");
  assertEquals(request.url, tableUrl);
  assertEquals(JSON.parse(request.body), { records });
});

Deno.test("delete - deletes a single record", async () => {
  const request = await captureRequest(() => airtable.delete("recX"));
  assertEquals(request.method, "DELETE");
  assertEquals(request.url, `${tableUrl}/recX`);
});

Deno.test("delete - deletes multiple records", async () => {
  const request = await captureRequest(() => airtable.delete(["recX", "recY"]));
  assertEquals(request.method, "DELETE");
  assertEquals(
    decodeURIComponent(request.url),
    `${tableUrl}?records[]=recX&records[]=recY`
  );
  assertEquals(request.body, "");
});

Deno.test("base and table - return a new client", async () => {
  const other = airtable.base("appY").table("Robots & co");
  const request = await captureRequest(() => other.select());
  assertEquals(
    request.url,
    "https://api.airtable.com/v0/appY/Robots%20%26%20co"
  );
  assertEquals(airtable.getRequestUrl(), tableUrl);
});

Deno.test("fetch - sends requests with the fetch in the options", async () => {
  const sent: string[] = [];
  const client = new Airtable({
    apiKey: "keyXXXXXXXXXXXXXX",
    baseId: "appXXXXXXXXXXXXXX",
    tableName: "Humans",
    fetch: (input) => {
      sent.push(String(input));
      return Promise.resolve(new Response("{}"));
    },
  });

  // The global fetch must not be used.
  const request = await captureRequest(async () => {
    await client.select();
    await client.table("Robots").find("recX");
    await client.base("appY").select();
    await fetch("https://example.com/");
  });

  assertEquals(sent, [
    tableUrl,
    "https://api.airtable.com/v0/appXXXXXXXXXXXXXX/Robots/recX",
    "https://api.airtable.com/v0/appY/Humans",
  ]);
  assertEquals(request.url, "https://example.com/");
});

Deno.test("fetch - uses the global fetch as it is when a request is sent", async () => {
  // A client made before the global fetch is replaced still uses the replacement.
  const request = await captureRequest(() => airtable.select());
  assertEquals(request.url, tableUrl);
});

Deno.test("errors - rejects with the response from Airtable", async () => {
  const error = await assertRejects(
    () =>
      captureRequest(
        () => airtable.find("recX"),
        new Response("NOT_FOUND", { status: 404, statusText: "Not Found" })
      ),
    AirtableError,
    "404 Not Found"
  );
  assertEquals(error.status, 404);
  assertEquals(error.stackObject, "NOT_FOUND");
});

Deno.test("errors - keep the stack trace of the call that failed", async () => {
  const error = await assertRejects(
    () =>
      captureRequest(
        () => airtable.find("recX"),
        new Response("NOT_FOUND", { status: 404, statusText: "Not Found" })
      ),
    AirtableError
  );
  const stack = error.stack ?? "";
  assertEquals(stack.split("\n")[0], "Airtable Error: 404 Not Found");
  assert(stack.includes("airtable.ts:"), stack);
});

Deno.test("errors - throws when an option is missing", () => {
  const options = { apiKey: "key", baseId: "app", tableName: "Humans" };
  for (const [name, message] of [
    ["apiKey", "An API key is required"],
    ["baseId", "Base ID is not defined"],
    ["tableName", "Table Name is not defined"],
    ["endpointUrl", "Endpoint URL is not defined"],
  ]) {
    const client = new Airtable({ ...options, [name]: undefined });
    assertThrows(() => client.getRequestUrl(), AirtableError, message);
  }
});

Deno.test("errors - throws when a record ID is invalid", () => {
  for (const id of ["", "..", "recX/recY", "recX?a=b", "recX#a", "rec X", "%2e"]) {
    for (const send of [
      () => airtable.find(id),
      () => airtable.update(id, { Name: "Foo" }),
      () => airtable.replace(id, { Name: "Foo" }),
      () => airtable.delete(id),
    ]) {
      assertThrows(send, AirtableError, "Record IDs can only contain");
    }
  }
});

Deno.test("errors - throws when a record ID is missing", () => {
  const id = undefined as unknown as string;
  assertThrows(() => airtable.delete(id), AirtableError, "Record IDs can only");
});

/**
 * Creates a client from fake environment variables, so that the tests don't
 * need permission to read the real ones.
 */
function clientFromEnv(
  variables: Record<string, string>,
  options: AirtableOptions = {}
) {
  const realGet = Deno.env.get;
  Deno.env.get = (name) => variables[name];
  try {
    return new Airtable({ useEnv: true, ...options });
  } finally {
    Deno.env.get = realGet;
  }
}

const variables = {
  AIRTABLE_API_KEY: "keyXXXXXXXXXXXXXX",
  AIRTABLE_BASE_ID: "appXXXXXXXXXXXXXX",
  AIRTABLE_TABLE_NAME: "Humans",
};

Deno.test("useEnv - uses the default endpoint when none is set", () => {
  assertEquals(clientFromEnv(variables).getRequestUrl(), tableUrl);
  assertEquals(
    clientFromEnv({ ...variables, AIRTABLE_ENDPOINT_URL: "" }).getRequestUrl(),
    tableUrl
  );
});

Deno.test("useEnv - uses the endpoint that is set", () => {
  assertEquals(
    clientFromEnv({
      ...variables,
      AIRTABLE_ENDPOINT_URL: "https://example.com/v0",
    }).getRequestUrl(),
    "https://example.com/v0/appXXXXXXXXXXXXXX/Humans"
  );
});

Deno.test("useEnv - options take priority over environment variables", () => {
  assertEquals(
    clientFromEnv(variables, { tableName: "Robots" }).getRequestUrl(),
    "https://api.airtable.com/v0/appXXXXXXXXXXXXXX/Robots"
  );
});

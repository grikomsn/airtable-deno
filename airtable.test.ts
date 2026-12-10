import { Airtable } from "./airtable.ts";
import { assertEquals } from "./deps.ts";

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

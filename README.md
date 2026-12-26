<!-- markdownlint-disable MD033 MD036 MD041 -->

<div align='center'>

![airtable-deno](https://raw.githubusercontent.com/grikomsn/airtable-deno/main/header.png)

![release](https://badgen.net/github/release/grikomsn/airtable-deno/)

</div>

---

- [Imports](#imports)
- [Comparison with Node.js version](#comparison-with-nodejs-version)
- [Permissions](#permissions)
- [Basic examples](#basic-examples)
- [Advanced examples](#advanced-examples)
- [Further reading](#further-reading)
- [Alternatives](#alternatives)
- [License](#license)

---

## Imports

- <https://raw.githubusercontent.com/grikomsn/airtable-deno/v1.2.0/mod.ts>

deno.land/x no longer accepts new versions, so v1.1.3 and later are only available from GitHub.

## Comparison with [Node.js version](https://github.com/Airtable/airtable.js)

- Using built-in Deno `fetch` with no dependencies
- First-class support for generic field types with extra field types (`Collaborators`, `MultipleSelect<T>`, etc.)
- Single object instance (`new Airtable()` instead of `new Airtable().base()().select()...`)

## Permissions

- **`--allow-net`**

  Network access for `fetch`ing and requesting datas to Airtable API endpoints.

- **`--allow-env` (optional)**

  Configuring Airtable options via environment variables instead of passing values (see [advanced examples](#advanced-examples)).

## Basic examples

**Instantiate Airtable client**

```ts
import { Airtable } from "https://raw.githubusercontent.com/grikomsn/airtable-deno/v1.2.0/mod.ts";

const airtable = new Airtable({
  apiKey: "patXXXXXXXXXXXXXX.XXXXXXXX",
  baseId: "appXXXXXXXXXXXXXX",
  tableName: "Some table name",
});
```

`apiKey` is a [personal access token](https://airtable.com/developers/web/guides/personal-access-tokens) (`pat…`). Airtable stopped accepting the older API keys (`key…`) in February 2024.

**Select record(s)**

```ts
const results = await airtable.select();
```

**Creating record(s)**

```ts
const createOne = await airtable.create({
  Name: "Griko Nibras",
  Age: 25,
});

import { Field } from "https://raw.githubusercontent.com/grikomsn/airtable-deno/v1.2.0/mod.ts";

type Fields = {
  Name: string;
  Age: number;
  Active?: Field.Checkbox;
};

const createMultiple = await airtable.create<Fields>(
  [
    { Name: "Foo", Age: 20 },
    { Name: "Bar", Age: 15 },
  ],
  { typecast: true }
);
```

**Updating record(s)**

```ts
const updateOne = await airtable.update<Fields>("recXXXXXXXXXXXXXX", {
  Name: "Adult boi",
  Age: 30,
});

const updateMultiple = await airtable.update<Fields>(
  [
    {
      id: "recXXXXXXXXXXXXXX",
      fields: { Name: "Adult boi", Age: 30 },
    },
    {
      id: "recXXXXXXXXXXXXXX",
      fields: { Name: "Yung boi", Age: 15 },
    },
  ],
  { typecast: true }
);
```

**Delete record(s)**

```ts
const deleteOne = await airtable.delete("recXXXXXXXXXXXXXX");

const deleteMultiple = await airtable.delete([
  "recXXXXXXXXXXXXXX",
  "recXXXXXXXXXXXXXX",
]);
```

**Send requests with your own `fetch`**

For example, to give up on a request after 10 seconds:

```ts
const airtable = new Airtable({
  apiKey: "patXXXXXXXXXXXXXX.XXXXXXXX",
  baseId: "appXXXXXXXXXXXXXX",
  tableName: "Some table name",
  fetch: (input, init) =>
    fetch(input, { ...init, signal: AbortSignal.timeout(10_000) }),
});
```

`base()` and `table()` keep it. Without it, the global `fetch` is used.

## Advanced examples

For advanced examples, view the [`examples.ts`](./examples.ts) file.

## Further reading

All options, parameters, errors, and responses are the same as on the [Airtable API documentation](https://airtable.com/api).

## Alternatives

- [airtable.js](https://github.com/Airtable/airtable.js): Airtable's official library, made for Node.js and browsers.
- [airspool](https://jsr.io/@munimh/airspool): a library for Deno and Node.js that keeps within Airtable's rate limits and retries failed requests.

## License

MIT License Copyright (c) 2020 [Griko Nibras](https://github.com/grikomsn)

# UserHub API

A local REST API for creating, finding, editing, and deleting fictional user records. This project implements **Task 4 – Build a Basic REST API** for the **SaiKet Systems Full Stack Development Internship**. Developer: **Bikesh Prasad Sah Teli**.

The learning objective is to follow one HTTP request from JSON input through validation and storage to a predictable response. The application uses Node.js, Express 5, ES modules, an in-memory array, and Node’s built-in UUID generator.

## Run locally

Use Node.js 22.13 or later and npm. In PowerShell, start in the Task 4 workspace.

```powershell
cd Task-04-UserHub-REST-API
npm ci
if (!(Test-Path .env)) { Copy-Item .env.example .env }
npm run dev
```

The copy step is only needed on a fresh checkout with no `.env`. A local configuration is included in the working folder and excluded from Git. Nodemon reloads the server when source files change. Open the [welcome page](http://localhost:5000/) or [Swagger UI](http://localhost:5000/api-docs/).

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the local development server with automatic reload |
| `npm start` | Start Express in production mode |
| `npm run seed` | Start a development server containing six fictional users |
| `npm test` | Run isolated Supertest requests with Node’s built-in test runner |

Run one server at a time per port. Stop it with Ctrl+C. The seed command starts its own in-memory store, so run it in place of the development server when demonstrating filtering and statistics. A normal startup begins empty. Restarting or reloading the process discards its records.

| Environment variable | Default | Meaning |
| --- | --- | --- |
| PORT | 5000 | Local HTTP port, from 1 to 65535 |
| NODE_ENV | development in the example file | Use development for seeded runs. The start script selects production. |
| CORS_ORIGINS | empty | Comma-separated exact browser origins allowed to read cross-origin responses, e.g. `http://localhost:5173` |

## How a request moves through the API

Node.js runs JavaScript on the server. Express routes an HTTP request according to its method and URL. For example, a client sends a JSON object to `POST /api/v1/users`. The method requests creation and the URL identifies the user collection.

1. Middleware runs before the controller. Helmet adds security headers, CORS handles browser origin permissions, Morgan logs the method, status and duration, and Express parses JSON up to 16 KB.
2. The router selects the handler. Express Validator checks the fields and normalizes the name and email. A failed check returns a field-specific error before the repository changes.
3. The controller passes editable fields to the service. The service checks email uniqueness and calls the model to assign a UUID and UTC timestamps.
4. The repository appends the record to its array. The controller sends the record with status `201` and a `Location` header. Errors flow to one error handler.
5. The client uses that location for the remaining CRUD operations. GET reads the record, PUT replaces its editable fields, PATCH edits selected fields, and DELETE removes it.

| Project location | Responsibility |
| --- | --- |
| src/app.js, src/server.js | Assemble the Express application, then handle listening, optional seeding and shutdown |
| src/config/ | Read environment configuration and load the Swagger JSDoc definition |
| src/routes/, src/controllers/ | Match URLs and translate between HTTP messages and service calls |
| src/services/ | Enforce uniqueness, perform CRUD operations, filter lists and calculate statistics |
| src/models/, src/repositories/ | Construct records and manage storage |
| src/validators/, src/middleware/ | Check request fields, collect validation errors and handle failed requests |
| src/utils/, src/data/ | Provide shared response/error helpers and fictional seed inputs |
| public/ | Serve the HTML welcome page, styling and live health indicator |
| docs/, postman/ | Store the OpenAPI contract and importable testing workflow |
| tests/ | Exercise a fresh application and repository for each test |

## Endpoint reference

| Method | Path | Result |
| --- | --- | --- |
| GET | / | HTML welcome page |
| GET | /health | Server status |
| GET | /api/v1 | Version and documentation link |
| POST | /api/v1/users | Create a record |
| GET | /api/v1/users | Filter, sort and paginate records |
| GET | /api/v1/users/search | Search using the required `search` query |
| GET | /api/v1/users/stats | Total users, average and extreme ages, counts by age range |
| GET | /api/v1/users/:id | Read one record |
| PUT | /api/v1/users/:id | Replace name, email and age together |
| PATCH | /api/v1/users/:id | Update one or more editable fields |
| DELETE | /api/v1/users/:id | Confirm deletion with the removed ID |

**Input rules.** Trimmed names must have 2–100 characters. Emails are trimmed, lowercased, checked for format and unique across users. Age must be a JSON integer between 1 and 120. The server owns the UUID and timestamps. Unknown body fields and empty updates receive a validation error.

**List example.** `GET /api/v1/users?search=example.com&minAge=18&maxAge=59&sortBy=age&order=desc&page=2&limit=2` returns ages 29 and 22 from the seed data. Search matches substrings of names and emails without case sensitivity. Use `age` for an exact match. Supported sort fields are `name`, `email`, `age`, `createdAt` and `updatedAt`. Sorting defaults to creation time ascending. Use `desc` to reverse it.

Pagination defaults to page 1 and 10 items. The maximum limit is 100. The response includes `data` and a sibling `pagination` object with `page`, `limit`, `total`, `totalPages`, `hasNextPage` and `hasPreviousPage`. The total counts matches before slicing. No matches produce an empty array. With no users, minimum, maximum and average ages are null, and all four age-range counts are zero.

## Create a user from PowerShell

```powershell
$fields = @{ name = 'Alex Morgan'; email = 'alex@example.com'; age = 22 }
Invoke-RestMethod -Method Post -Uri 'http://localhost:5000/api/v1/users' -ContentType 'application/json' -Body ($fields | ConvertTo-Json)
```

Example JSON response (IDs and timestamps vary):

```json
{
  "success": true,
  "message": "User created successfully",
  "data": {
    "id": "f2662ff3-8367-48ea-8592-595ba2076d14",
    "name": "Alex Morgan",
    "email": "alex@example.com",
    "age": 22,
    "createdAt": "2026-01-10T09:00:00.000Z",
    "updatedAt": "2026-01-10T09:00:00.000Z"
  }
}
```

Sending age as the string `"22"` returns HTTP 400:

```json
{
  "success": false,
  "message": "Validation failed",
  "errors": [{ "field": "age", "message": "Enter a JSON integer from 1 to 120" }]
}
```

| Status | Meaning in UserHub |
| --- | --- |
| 200 OK | Successful read, update or confirmed deletion |
| 201 Created | Record created, with its URI in the Location header |
| 400 Bad Request | Invalid input, UUID, query parameters or malformed JSON |
| 404 Not Found | Unknown route or a valid UUID with no matching record |
| 409 Conflict | Another record owns the normalized email |
| 413 Payload Too Large | JSON body exceeds the 16 KB limit |
| 415 Unsupported Media Type | The JSON parser cannot decode the supplied body encoding |
| 500 Internal Server Error | Unexpected server failure, returned with a generic message |

## Try Swagger and Postman

Open [Swagger UI](http://localhost:5000/api-docs/), expand a method, select **Try it out**, enter its parameters or JSON, and select **Execute**. The response panel shows the HTTP status, headers and response. The [OpenAPI JSON endpoint](http://localhost:5000/openapi.json) serves the contract. Its source is `docs/openapi.json`.

In Postman, choose **Import** and select both JSON files in `postman/`. Select the **UserHub Local** environment. If you change the server port, update both `rootUrl` and `baseUrl`. For the full sequence, open the **UserHub API** collection and use the collection runner in its saved order.

For a manual CRUD demonstration, send the saved requests individually:

1. **Create user** generates a fresh example.com email before sending. Check the 201 status and Location header. Its post-response script saves the returned UUID to `userId`.
2. **Retrieve user** uses that UUID. Compare the response with the creation response.
3. **Replace user** sends all three editable fields. **Patch user** changes only the age. Check the ID, creation timestamp and preserved name.
4. Send **Duplicate email** while the record still exists to see a 409. Send **Invalid age** to inspect a 400 with a field-specific message.
5. **Delete user** returns the UUID. **Deleted user is missing** reads the same URI and confirms 404.

Run `npm test` without a running server. Each test constructs a new application. The suite covers CRUD, validation, conflicts, malformed and oversized JSON, combined list queries, empty/populated statistics, system routes and documentation delivery. To replay the Postman runner from a terminal with the server running:

```powershell
npx --yes newman@6 run postman/UserHub.postman_collection.json -e postman/UserHub.postman_environment.json
```

## Scope, security and Task 5

Use fictional records and example.com email addresses. This educational API has no authentication, and anyone with access can read or change its records. It binds to loopback. Keep real personal data out of the service. CORS controls browser access and provides no user authentication. Logs omit URLs, headers and request bodies. Errors omit stack traces. Static hosting exposes only the public directory and Swagger assets. The npm lockfile pins dependencies, including a patched glob override for Swagger JSDoc.

The in-memory array belongs to one Node process. It loses its contents on shutdown and cannot share records between workers. For Task 5, implement the repository methods with a SQL connection pool and parameterized queries. Migrate the schema with a UUID primary key, a unique index on the normalized email, an integer age constraint, and timestamps. Make service and controller calls asynchronous, map unique-constraint violations to 409, and move filtering, ordering and pagination into SQL. Keep the response contract and run these HTTP tests against an isolated test database.

## Submission and demonstration

| Screenshot placeholder | Capture |
| --- | --- |
| Welcome page | Show the online health indicator and endpoint reference |
| Swagger | Show a successful 201 response and Location header |
| Postman | Show a completed collection run |
| Terminal | Show the passing automated test summary |

**LinkedIn demo script (about 45 seconds).** “For Task 4 of my Full Stack Development Internship at SaiKet Systems, I built UserHub with Node.js and Express. Here in Swagger I’ll create a fictional user, then use the returned ID to read and update that record. A duplicate email gets a 409, and deleting the user makes the same URL return 404. With the sample data loaded, I can combine an age filter, sorting and pagination. Postman checks the full workflow, and Supertest runs against a fresh store for each test. For Task 5, I can replace the in-memory repository with SQL while keeping these endpoints.”

**Learning outcomes.** Follow an HTTP request through middleware and routing, distinguish full and partial updates, normalize and validate client input, design predictable responses, and verify behavior through public endpoints.

**Completion checklist**

- [x] Versioned CRUD, system, search and statistics routes
- [x] UUIDs, validation, email conflicts, central errors and security middleware
- [x] Development startup, production startup and six-user seed mode
- [x] Swagger UI, OpenAPI contract and local welcome page
- [x] Postman collection, environment and automated HTTP tests
- [x] Setup, manual walkthrough, Task 5 migration notes and demonstration script


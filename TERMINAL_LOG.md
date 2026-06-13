## Terminal Log

##Setup

Docker was used to run the app and PostgreSQL.

PostgreSQL is mapped as:

```txt
localhost:5433 -> container:5432


### Bug proof before fix

A viewer user was able to update a task through the PATCH endpoint.

```bash
curl -i -X PATCH http://localhost:3000/api/tasks/$TASK_ID \
  -H "Authorization: Bearer $VIEWER_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"status":"done"}'

response before fix -> HTTP/1.1 200 OK

### Bug proof after fix
curl -i -X PATCH http://localhost:3000/api/tasks/$TASK_ID \
  -H "Authorization: Bearer $VIEWER_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"status":"done"}'

response after fix -> HTTP/1.1 403 Forbidden

## 2. Commit the fix if not already committed

```bash
git status
git add src/app/api/tasks/[id]/route.ts REVIEW.md TERMINAL_LOG.md
git commit -m "fix: enforce task update authorization"


## Airtable export demo

### First export

```bash
curl -i -X POST "http://localhost:3000/api/projects/$PROJECT_ID/export/airtable" \
  -H "Authorization: Bearer $ADMIN_TOKEN"


Response
{"created":7,"updated":0,"failed":0,"errors":[]}

Second Export 
curl -i -X POST "http://localhost:3000/api/projects/$PROJECT_ID/export/airtable" \
  -H "Authorization: Bearer $ADMIN_TOKEN"

Response
{"created":0,"updated":7,"failed":0,"errors":[]}

Airtable proof: records are still visible
Then commit:

```bash
git status
git add src/lib/airtable.ts "src/app/api/projects/[id]/export/airtable/route.ts" src/app/projects/[id]/page.tsx TERMINAL_LOG.md
git commit -m "feat: add Airtable task export"


## Task comments demo

### Admin/member can post comment

```bash
curl -i -X POST "http://localhost:3000/api/tasks/$TASK_ID/comments" \
  -H "Authorization: Bearer $ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"body":"Initial comment added during assignment demo."}'

  Response -> HTTP/1.1 201 Created

viewers can read the comment 
curl -i "http://localhost:3000/api/tasks/$TASK_ID/comments" \
  -H "Authorization: Bearer $VIEWER_TOKEN"

Response -> HTTP/1.1 200 OK


Viewers can post the comment 
curl -i -X POST "http://localhost:3000/api/tasks/$TASK_ID/comments" \
  -H "Authorization: Bearer $VIEWER_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"body":"Viewer should not be able to post."}'

Response -> HTTP/1.1 403 Forbidden
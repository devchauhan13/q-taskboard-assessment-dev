## Viewer can update the tasks through PATCH endpoint

file: `src/app/api/tasks/[id]/route.ts`
category: security / Data integrity
severity: Critical


The task update endpoint checks whether the user is authenticated but does not verify the user's membership role for the task's project before applying updates. This allows a viewer, who should only have read access, to update the task fields such as status, title, assignee, or position.

Recommended fix: After loading the task, check the current user's membership for the task's project and require an admin/member role before applying the update.



devsinghchauhan@Devs-MacBook-Air q-taskboard-assessment % curl -i -X PATCH http://localhost:3000/api/tasks/$TASK_ID \
  -H "Authorization: Bearer $VIEWER_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"status":"done"}'
HTTP/1.1 200 OK
vary: rsc, next-router-state-tree, next-router-prefetch, next-router-segment-prefetch
content-type: application/json
Date: Sat, 13 Jun 2026 18:29:11 GMT
Connection: keep-alive
Keep-Alive: timeout=5
Transfer-Encoding: chunked

{"task":{"id":"cmqcog444000zlje4but7t6ma","projectId":"cmqcog43o0006lje4a43m9kx2","title":"QA the new signup flow end-to-end","description":"Detail for: QA the new signup flow end-to-end","status":"done","assigneeId":"cmqcog43k0001lje48ry1w07s","createdById":"cmqcog43e0000lje4iztfodfp","position":6,"createdAt":"2026-06-13T18:16:47.572Z","updatedAt":"2026-06-13T18:29:11.947Z","assignee":{"id":"cmqcog43k0001lje48ry1w07s","name":"Arjun Rao","email":"arjun@taskboard.dev"}}}%  

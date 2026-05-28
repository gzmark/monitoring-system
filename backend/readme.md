## Backend (Express + MySQL + MQTT + Socket.IO)

### Setup

- Create your database using `back/docs/database_script.txt`
- Create `backend/.env` based on `backend/.env.example`

### Install & run

```bash
cd backend
npm install
npm run dev
```

Server defaults to port `3002`.

### Real-time (MQTT → WebSocket)

MQTT topics:
- `devices/{device_id}/battery` payload: `"67.5"`
- `devices/{device_id}/heartbeat` payload: `"1"`

Socket.IO events emitted:
- `battery` `{ device_id, battery, ts }` (legacy name)
- `level` `{ device_id, level, ts }`
- `device_level` `{ device_id, level, ts }` (broadcast for dashboards)
- `device_seen` `{ device_id, ts }`
- `device_offline` `{ device_id, ts }`
- `device_online` `{ device_id, ts }`
- `device_status` `{ device_id, status: "online"|"offline", ts }` (broadcast)

Client → server:
- `join_device` with `device_id` (joins room = device_id)

### REST API (DB-driven)

- `POST /auth/login`
- `GET /users/profile`
- `GET /users` (admin/operator)
- `POST /users` (admin)
- `PUT /users/:id` (admin)
- `DELETE /users/:id` (admin)

- `GET /regions` (admin/operator)
- `POST /regions` (admin)
- `PUT /regions/:id` (admin)
- `DELETE /regions/:id` (admin)

- `POST /devices/init` (ESP32, no JWT) accepts `{ device_id }` or `{ device_uid }`
- `GET /devices/unregistered` (admin/operator)
- `GET /devices/registered` (admin/operator; operator sees assigned devices only)
- `GET /devices/search/:device_uid` (admin/operator; operator blocked from unassigned)
- `PUT /devices/:id` (admin)
- `DELETE /devices/:id` (admin)

- `GET /readings?device_id=10&from=...&to=...` (admin/operator; operator limited)
- `GET /readings/stats?device_id=10&from=...&to=...` (admin/operator; operator limited)
- `POST /readings` (admin/operator)

- `GET /alerts?from=...&to=...&region_id=...&operator_id=...` (admin/operator; operator limited)
- `POST /alerts` (admin/operator)


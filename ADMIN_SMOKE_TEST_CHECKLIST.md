# Admin Smoke Test Checklist

Use this after each staging or production deployment.

1. Login page loads.
2. Login succeeds with a seeded or provisioned admin account.
3. Dashboard loads without console errors.
4. A protected request works after login, such as loading admin areas.
5. Map page loads and does not crash if the API has no optional layer data.
6. Pilot areas page loads.
7. Logout clears the admin token and returns to `/login`.
8. In non-production only, confirm the configured API base URL matches the target API.

Do not print JWT tokens or passwords in browser console output, logs, screenshots, or support tickets.

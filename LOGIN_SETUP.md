# Login System Setup Guide

## Overview
Your login system is now production-ready with:
- ✅ Environment-based API configuration
- ✅ Professional error handling
- ✅ Form validation
- ✅ Loading states
- ✅ Token management
- ✅ Role-based redirects (Admin vs Normal User)
- ✅ Centralized error handling via axios interceptors

## Environment Setup

### 1. Create `.env` file
Copy `.env.example` and update with your API:

```env
# API Configuration (REQUIRED)
VITE_API_BASE_URL=http://localhost:5000/api

# App Configuration
VITE_APP_NAME=Tata AIG Admin
```

**Important:** Update `VITE_API_BASE_URL` to match your actual backend API URL.

## File Structure

```
src/
├── Pages/
│   └── Login.jsx              ← Login page (fully rewritten)
├── services/
│   └── authService.js         ← Auth API calls (enhanced)
├── Axios/
│   └── axiosClient.js         ← HTTP client (enhanced error handling)
└── SharedResources/
    ├── ProtectedRoute.jsx     ← Guards protected routes
    ├── ToastProvider.jsx      ← Shows error/success messages
    └── router.jsx             ← Route configuration
```

## How It Works

### 1. **Login Flow**
```
User enters NT ID + Password
         ↓
Form validation (client-side)
         ↓
API call to Auth/loginPortal
         ↓
Token + User data stored in sessionStorage
         ↓
Redirect based on user status (1 = user, 11 = admin)
```

### 2. **Authentication**
- Token stored in: `sessionStorage.getItem("token")`
- User data stored in: `sessionStorage.getItem("user")`
- Token attached to every request via axios interceptor
- Auto-redirect to login on 401 (session expired)

### 3. **Error Handling**
All errors are handled in layers:

| Layer | Purpose |
|-------|---------|
| **Login Component** | Form validation, shows alerts |
| **authService.js** | API error interpretation |
| **axiosClient.js** | HTTP status code mapping to messages |
| **ToastProvider** | Toast notifications for all errors |

### 4. **Protected Routes**
Routes wrapped with `<ProtectedRoute>` require authentication:

```jsx
// In your router, protected routes look like:
<Route element={<ProtectedRoute />}>
  <Route path="/admindash" element={<Dashboard />} />
  <Route path="/" element={<Users />} />
</Route>
```

## API Requirements

Your backend `Auth/loginPortal` endpoint should:

### Request
```json
POST /api/Auth/loginPortal
{
  "ntid": "user.name",
  "password": "secret123"
}
```

### Success Response (200)
```json
{
  "status": 1,                    // 1 = normal user, 11 = admin
  "token": "eyJhbGc...",          // JWT token (stored in sessionStorage)
  "ntid": "user.name",
  "email": "user@company.com",
  "message": "Login successful"    // optional
}
```

### Error Response (401/400)
```json
{
  "status": 401,
  "message": "Invalid credentials"
}
```

## Usage Examples

### Get Stored User
```jsx
import { getStoredUser, isAuthenticated } from "../services/authService";

const user = getStoredUser();
console.log(user.ntid, user.status);

if (isAuthenticated()) {
  // User is logged in
}
```

### Logout
```jsx
import { logout } from "../services/authService";

const handleLogout = () => {
  logout(); // Clears token and user
  navigate("/login");
};
```

### Make Authenticated API Call
```jsx
import axiosClient from "../Axios/axiosClient";

// Token is automatically attached
const response = await axiosClient.get("/users/profile");
```

## Testing the Login

### Step 1: Start Your Backend
```bash
# Make sure your API is running on the configured VITE_API_BASE_URL
npm start  # or whatever your backend uses
```

### Step 2: Start Frontend Dev Server
```bash
npm run dev
```

### Step 3: Navigate to Login Page
Visit `http://localhost:5173/login`

### Step 4: Test Login
- Enter valid NT ID and password
- Should see loading spinner
- On success: redirected to dashboard or home
- On error: see error alert + toast notification

## Debugging Tips

### 1. Check API URL
The footer of the login page shows the configured API URL. Make sure it's correct!

```jsx
API Base URL: http://localhost:5000/api
```

### 2. Browser DevTools
```javascript
// In console:
sessionStorage.getItem("token")   // Check if token exists
sessionStorage.getItem("user")    // Check stored user data
```

### 3. Network Tab
- Check the POST request to `Auth/loginPortal`
- Verify response status and body
- Look for CORS errors

### 4. Enable Request Logging
Edit axiosClient.js to log requests:

```jsx
axiosClient.interceptors.request.use((config) => {
  console.log("Request:", config);  // Add this
  const token = sessionStorage.getItem("token");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});
```

## Common Issues

### ❌ "Cannot GET /login"
- Check your router setup in `router.jsx`
- Ensure login route is defined

### ❌ "Network error"
- Verify `VITE_API_BASE_URL` is correct
- Check if backend is running
- Look for CORS errors in DevTools

### ❌ "Invalid response from server"
- Check backend response format
- Ensure API returns `data` object, not wrapped in another object

### ❌ Token not persisting
- Tokens use `sessionStorage` (cleared on browser close)
- To persist across sessions, use `localStorage` instead
- Change in `axiosClient.js` and `authService.js`

## Production Checklist

- [ ] Update `VITE_API_BASE_URL` for production backend
- [ ] Update `VITE_APP_NAME` if needed
- [ ] Test with real credentials
- [ ] Verify role-based redirects (admin to /admindash, user to /)
- [ ] Test session expiry (should redirect to login)
- [ ] Test network errors
- [ ] Review error messages are user-friendly

## Next Steps (Optional)

1. **Add password reset**: Create `/forgot-password` route
2. **Add email verification**: Add OTP/email verification step
3. **Add remember-me**: Use localStorage for remember-me checkbox
4. **Add 2FA**: Add second factor authentication
5. **Add CAPTCHA**: Re-add captcha logic if needed

---

**Questions?** Check the code comments or review the error messages in browser console.

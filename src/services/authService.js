import axiosClient from "../Axios/axiosClient";

/**
 * Authenticate user with NT ID and password
 * @param {Object} payload - { ntid: string, password: string }
 * @returns {Promise<Object>} User data with token and status (status 2 = OTP required)
 * @throws {Error} If authentication fails
 */
export const authenticate = async (payload) => {
  // Validate input
  if (!payload?.ntid?.trim()) {
    throw new Error("NT ID is required");
  }
  if (!payload?.password?.trim()) {
    throw new Error("Password is required");
  }

  try {
    const { data } = await axiosClient.post("Auth/loginPortal1", {
      userName: payload.ntid.trim(),
      password: payload.password.trim(),
    });

    // Validate response structure
    if (!data) {
      throw new Error("Invalid response from server");
    }

    return data;
  } catch (error) {
    // Re-throw with context
    if (error.response?.status === 401) {
      throw new Error("Invalid NT ID or password", { cause: error });
    }
    if (error.response?.status === 400) {
      throw new Error(error.response.data?.message || "Invalid request", { cause: error });
    }
    throw error;
  }
};

/**
 * Verify the OTP sent to the user's registered email
 * @param {Object} payload - { userId: string, otp: string }
 * @returns {Promise<Object>} User data with token on success
 * @throws {Error} If OTP is invalid, expired, or account is locked
 */
export const verifyOtp = async (payload) => {
  if (!payload?.userId) {
    throw new Error("Missing user reference — please log in again");
  }
  if (!payload?.otp?.trim()) {
    throw new Error("Enter the OTP sent to your email");
  }

  try {
    const { data } = await axiosClient.post("Auth/verifyOtp", {
      user_id: payload.userId,
      Otp: payload.otp.trim(),
    });

    if (!data) {
      throw new Error("Invalid response from server");
    }

    return data;
  } catch (error) {
    if (error.response?.status === 400) {
      throw new Error(error.response.data?.message || "Invalid or expired OTP", { cause: error });
    }
    throw error;
  }
};

/**
 * Request a fresh OTP for a pending login
 * @param {Object} payload - { userId: string }
 * @returns {Promise<Object>} Server response confirming resend
 * @throws {Error} If resend is blocked by cooldown or lockout
 */
export const resendOtp = async (payload) => {
  if (!payload?.userId) {
    throw new Error("Missing user reference — please log in again");
  }

  try {
    const { data } = await axiosClient.post("Auth/resendOtp", {
      user_id: payload.userId,
    });

    if (!data) {
      throw new Error("Invalid response from server");
    }

    return data;
  } catch (error) {
    if (error.response?.status === 400) {
      throw new Error(error.response.data?.message || "Could not resend OTP", { cause: error });
    }
    throw error;
  }
};

/**
 * Clear authentication data from storage
 */
export const logout = () => {
  sessionStorage.removeItem("token");
  sessionStorage.removeItem("user");
};

/**
 * Get stored user data
 * @returns {Object|null} User object or null
 */
export const getStoredUser = () => {
  const user = sessionStorage.getItem("user");
  return user ? JSON.parse(user) : null;
};

/**
 * Check if user is authenticated
 * @returns {boolean}
 */
export const isAuthenticated = () => {
  return !!sessionStorage.getItem("token");
};
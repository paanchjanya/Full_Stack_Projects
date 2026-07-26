const API_BASE_URL = "/api/v1";

class APIClient {
  async _request(path, options = {}) {
    const url = `${API_BASE_URL}${path}`;
    
    // Set credentials policy to forward HttpOnly cookies across origins
    options.credentials = "include";
    
    // Set headers
    options.headers = {
      "Content-Type": "application/json",
      ...options.headers,
    };
    
    try {
      const response = await fetch(url, options);
      const json = await response.json();
      
      if (!response.ok) {
        // Reject with standardized REST error wrapper
        const errorMsg = json?.error?.message || "An API error occurred.";
        const errorDetails = json?.error?.details || {};
        const errorCode = json?.error?.code || "HTTP_ERROR";
        
        const err = new Error(errorMsg);
        err.code = errorCode;
        err.details = errorDetails;
        err.status = response.status;
        throw err;
      }
      
      return json.data;
    } catch (error) {
      if (error.status === 401 && !path.includes("/auth/logout") && !path.includes("/auth/session")) {
        // Auto-redirect unauthorized pages to login
        if (typeof window !== "undefined") {
          window.location.href = "/login";
        }
      }
      throw error;
    }
  }

  async get(path, headers = {}) {
    return this._request(path, { method: "GET", headers });
  }

  async post(path, body = null, headers = {}) {
    return this._request(path, {
      method: "POST",
      headers,
      body: body ? JSON.stringify(body) : undefined,
    });
  }

  async put(path, body = null, headers = {}) {
    return this._request(path, {
      method: "PUT",
      headers,
      body: body ? JSON.stringify(body) : undefined,
    });
  }

  async del(path, headers = {}) {
    return this._request(path, { method: "DELETE", headers });
  }
}

export const api = new APIClient();

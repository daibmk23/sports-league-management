import axios from 'axios';

const API_URL = 'http://localhost:8000/api';

const api = axios.create({
    baseURL: API_URL,
    headers: {
        'Content-Type': 'application/json',
    },
});

// Request interceptor to add the auth token header to requests
api.interceptors.request.use(
    (config) => {
        // Check if running in client environment to access localStorage
        if (typeof window !== 'undefined') {
            const userJson = localStorage.getItem('sport_league_user'); // Assuming you store token here or in a separate key
            if (userJson) {
                try {
                    const user = JSON.parse(userJson);
                    if (user.token) {
                        config.headers.Authorization = `Bearer ${user.token}`;
                    }
                } catch (e) {
                    console.error("Error parsing user token", e);
                }
            }
        }
        return config;
    },
    (error) => {
        return Promise.reject(error);
    }
);

export default api;

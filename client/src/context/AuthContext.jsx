import { createContext, useContext, useState, useEffect } from 'react';
import { api } from '../api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const token = localStorage.getItem('unicorn_token');
        if (token) {
            api.getProfile()
                .then(setUser)
                .catch(() => {
                    localStorage.removeItem('unicorn_token');
                })
                .finally(() => setLoading(false));
        } else {
            setLoading(false);
        }
    }, []);

    const login = async (username, password) => {
        const { token, user } = await api.login(username, password);
        localStorage.setItem('unicorn_token', token);
        setUser(user);
        return user;
    };

    const register = async (username, email, password) => {
        const { token, user } = await api.register(username, email, password);
        localStorage.setItem('unicorn_token', token);
        setUser(user);
        return user;
    };

    const logout = () => {
        localStorage.removeItem('unicorn_token');
        setUser(null);
    };

    const refreshUser = async () => {
        try {
            const updated = await api.getProfile();
            setUser(updated);
        } catch (e) {
            console.error('Failed to refresh user', e);
        }
    };

    return (
        <AuthContext.Provider value={{ user, loading, login, register, logout, refreshUser }}>
            {children}
        </AuthContext.Provider>
    );
}

export function useAuth() {
    const context = useContext(AuthContext);
    if (!context) throw new Error('useAuth must be used within AuthProvider');
    return context;
}

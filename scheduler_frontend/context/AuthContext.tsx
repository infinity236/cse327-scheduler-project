'use client';

import React, { createContext, useContext, useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import api from '@/lib/api';

interface AuthContextType {
    user: any;
    login: (credentials: any) => Promise<void>;
    requestOTP: (email: string) => Promise<void>;
    verifyOTP: (email: string, otp: string) => Promise<void>;
    logout: () => void;
    isLoading: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
    const [user, setUser] = useState<any>(null);
    const [isLoading, setIsLoading] = useState(true);
    const router = useRouter();

    useEffect(() => {
        const token = localStorage.getItem('token');
        const userInfo = localStorage.getItem('user_info');
        if (token && userInfo) {
            try {
                setUser(JSON.parse(userInfo));
            } catch (e) {
                console.error("Failed to parse user info", e);
            }
        }
        setIsLoading(false);
    }, []);

    const login = async (credentials: any) => {
        try {
            const response = await api.post('token/', credentials);
            const { access, refresh, user: backendUser } = response.data;
            localStorage.setItem('token', access);
            localStorage.setItem('refresh_token', refresh);
            const userObj = { ...backendUser, token: access };
            setUser(userObj);
            localStorage.setItem('user_info', JSON.stringify(userObj));
            router.push('/dashboard');
        } catch (error) {
            throw error;
        }
    };

    const requestOTP = async (email: string) => {
        await api.post('auth/otp-login/', { email });
    };

    const verifyOTP = async (email: string, otp: string) => {
        try {
            const response = await api.post('auth/otp-verify/', { email, otp });
            const { access, refresh, user: userInfo } = response.data;
            localStorage.setItem('token', access);
            localStorage.setItem('refresh_token', refresh);
            setUser(userInfo);
            localStorage.setItem('user_info', JSON.stringify(userInfo));
            router.push('/dashboard');
        } catch (error) {
            throw error;
        }
    };

    const logout = () => {
        localStorage.removeItem('token');
        localStorage.removeItem('refresh_token');
        localStorage.removeItem('user_info');
        setUser(null);
        router.push('/login');
    };

    return (
        <AuthContext.Provider value={{ user, login, requestOTP, verifyOTP, logout, isLoading }}>
            {children}
        </AuthContext.Provider>
    );
}

export const useAuth = () => {
    const context = useContext(AuthContext);
    if (context === undefined) {
        throw new Error('useAuth must be used within an AuthProvider');
    }
    return context;
};

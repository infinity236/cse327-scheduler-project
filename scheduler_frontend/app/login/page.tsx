'use client';

import { useState } from 'react';
import { useAuth } from '@/context/AuthContext';
import { motion, AnimatePresence } from 'framer-motion';
import { LogIn, User, Lock, Mail, Key } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '@/components/ui/card';
import { cn } from '@/lib/utils';

export default function LoginPage() {
    const [role, setRole] = useState<'admin' | 'instructor'>('admin');
    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const [email, setEmail] = useState('');
    const [otp, setOtp] = useState('');
    const [otpSent, setOtpSent] = useState(false);
    const [error, setError] = useState('');
    const [isLoading, setIsLoading] = useState(false);

    const { login, requestOTP, verifyOTP } = useAuth();

    const handleAdminSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');
        setIsLoading(true);
        try {
            await login({ username, password });
        } catch (err: any) {
            setError('Invalid username or password');
        } finally {
            setIsLoading(false);
        }
    };

    const handleRequestOTP = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');
        setIsLoading(true);
        try {
            await requestOTP(email);
            setOtpSent(true);
        } catch (err: any) {
            setError(err.response?.data?.error || 'Failed to send OTP');
        } finally {
            setIsLoading(false);
        }
    };

    const handleVerifyOTP = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');
        setIsLoading(true);
        try {
            await verifyOTP(email, otp);
        } catch (err: any) {
            setError(err.response?.data?.error || 'Invalid or expired OTP');
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="min-h-screen flex items-center justify-center p-4 relative overflow-hidden bg-background text-foreground transition-colors duration-300">
            {/* Background Orbs */}
            <div className="absolute inset-0 overflow-hidden pointer-events-none">
                <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-blue-600/10 blur-[120px] rounded-full" />
                <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-indigo-600/10 blur-[120px] rounded-full" />
            </div>

            <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="w-full max-w-md relative z-10"
            >
                <div className="flex justify-center mb-8">
                    <div className="bg-slate-900/50 p-1 rounded-xl border border-slate-700/50 backdrop-blur-md flex">
                        <button
                            onClick={() => { setRole('admin'); setError(''); setOtpSent(false); }}
                            className={cn(
                                "px-6 py-2 rounded-lg text-xs font-black uppercase tracking-widest transition-all duration-300",
                                role === 'admin' ? "bg-blue-600 text-white shadow-lg shadow-blue-600/30" : "text-muted-foreground hover:text-foreground"
                            )}
                        >
                            Admin
                        </button>
                        <button
                            onClick={() => { setRole('instructor'); setError(''); setOtpSent(false); }}
                            className={cn(
                                "px-6 py-2 rounded-lg text-xs font-black uppercase tracking-widest transition-all duration-300",
                                role === 'instructor' ? "bg-indigo-600 text-white shadow-lg shadow-indigo-600/30" : "text-muted-foreground hover:text-foreground"
                            )}
                        >
                            Instructor
                        </button>
                    </div>
                </div>

                <Card className="border-slate-700/50 overflow-hidden">
                    <CardHeader className="text-center">
                        <div className="flex justify-center mb-4">
                            <div className={cn(
                                "p-3 rounded-2xl shadow-xl transition-colors duration-500",
                                role === 'admin' ? "bg-blue-600 shadow-blue-600/40" : "bg-indigo-600 shadow-indigo-600/40"
                            )}>
                                <LogIn className="w-8 h-8 text-white" />
                            </div>
                        </div>
                        <CardTitle className="text-3xl tracking-tight font-black text-foreground">
                            {role === 'admin' ? 'Admin Login' : 'Instructor Access'}
                        </CardTitle>
                        <CardDescription className="text-muted-foreground mt-2 font-medium">
                            {role === 'admin' ? 'Manage your organization settings' : 'Access your routine & assignments'}
                        </CardDescription>
                    </CardHeader>

                    <CardContent className="relative">
                        <AnimatePresence mode="wait">
                            {role === 'admin' ? (
                                <motion.form
                                    key="admin"
                                    initial={{ opacity: 0, x: -20 }}
                                    animate={{ opacity: 1, x: 0 }}
                                    exit={{ opacity: 0, x: 20 }}
                                    onSubmit={handleAdminSubmit}
                                    className="space-y-6"
                                >
                                    <div className="space-y-2">
                                        <label className="text-xs font-black uppercase tracking-widest text-muted-foreground ml-1">Username</label>
                                        <div className="relative">
                                            <User className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                                            <Input
                                                type="text"
                                                value={username}
                                                onChange={(e) => setUsername(e.target.value)}
                                                className="pl-11 h-12 bg-background/50"
                                                placeholder="admin_id"
                                                required
                                            />
                                        </div>
                                    </div>
                                    <div className="space-y-2">
                                        <label className="text-xs font-black uppercase tracking-widest text-muted-foreground ml-1">Password</label>
                                        <div className="relative">
                                            <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                                            <Input
                                                type="password"
                                                value={password}
                                                onChange={(e) => setPassword(e.target.value)}
                                                className="pl-11 h-12 bg-background/50"
                                                placeholder="••••••••"
                                                required
                                            />
                                        </div>
                                    </div>
                                    {error && <p className="text-red-400 text-xs font-bold text-center">{error}</p>}
                                    <Button type="submit" variant="premium" className="w-full py-7" disabled={isLoading}>
                                        {isLoading ? 'Processing...' : 'Secure Authorization'}
                                    </Button>
                                </motion.form>
                            ) : (
                                <motion.div
                                    key="instructor"
                                    initial={{ opacity: 0, x: 20 }}
                                    animate={{ opacity: 1, x: 0 }}
                                    exit={{ opacity: 0, x: -20 }}
                                >
                                    {!otpSent ? (
                                        <form onSubmit={handleRequestOTP} className="space-y-6">
                                            <div className="space-y-2">
                                                <label className="text-xs font-black uppercase tracking-widest text-muted-foreground ml-1">Work Email</label>
                                                <div className="relative">
                                                    <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                                                    <Input
                                                        type="email"
                                                        value={email}
                                                        onChange={(e) => setEmail(e.target.value)}
                                                        className="pl-11 h-12 bg-background/50"
                                                        placeholder="name.instr@university.edu"
                                                        required
                                                    />
                                                </div>
                                            </div>
                                            {error && <p className="text-red-400 text-xs font-bold text-center">{error}</p>}
                                            <Button type="submit" variant="premium" className="w-full py-7 bg-indigo-600 hover:bg-indigo-700" disabled={isLoading}>
                                                {isLoading ? 'Sending...' : 'Request One-Time Code'}
                                            </Button>
                                        </form>
                                    ) : (
                                        <form onSubmit={handleVerifyOTP} className="space-y-6">
                                            <div className="space-y-2">
                                                <div className="flex justify-between items-center mb-1">
                                                    <label className="text-xs font-black uppercase tracking-widest text-muted-foreground ml-1">Verification Code</label>
                                                    <button type="button" onClick={() => setOtpSent(false)} className="text-[10px] text-indigo-400 hover:text-indigo-300 font-bold uppercase tracking-wider">Change Email</button>
                                                </div>
                                                <div className="relative">
                                                    <Key className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                                                    <Input
                                                        type="text"
                                                        value={otp}
                                                        onChange={(e) => setOtp(e.target.value)}
                                                        className="pl-11 h-12 bg-background/50 text-center text-xl tracking-[0.5em] font-black"
                                                        placeholder="123456"
                                                        maxLength={6}
                                                        required
                                                    />
                                                </div>
                                                <p className="text-[10px] text-center text-muted-foreground mt-2">We've sent a 6-digit code to <span className="text-foreground font-bold">{email}</span></p>
                                            </div>
                                            {error && <p className="text-red-400 text-xs font-bold text-center">{error}</p>}
                                            <Button type="submit" variant="premium" className="w-full py-7 bg-indigo-600 hover:bg-indigo-700" disabled={isLoading}>
                                                {isLoading ? 'Verifying...' : 'Complete Sign In'}
                                            </Button>
                                        </form>
                                    )}
                                </motion.div>
                            )}
                        </AnimatePresence>
                    </CardContent>

                    <CardFooter className="flex justify-center pb-8 pt-4">
                        <p className="text-muted-foreground text-[10px] font-black uppercase tracking-[0.2em]">NSU CSE327 Group 04 Fall 2025</p>
                    </CardFooter>
                </Card>
            </motion.div>
        </div>
    );
}

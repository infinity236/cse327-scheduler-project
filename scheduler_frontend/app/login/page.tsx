'use client';

import { useState } from 'react';
import { useAuth } from '@/context/AuthContext';
import { motion, AnimatePresence } from 'framer-motion';
import { LogIn, User, Lock, Mail, Key, ShieldCheck, Sparkles, ArrowRight } from 'lucide-react';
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
        } catch {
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
        } catch (err: unknown) {
            const error = err as { response?: { data?: { error?: string } } };
            setError(error.response?.data?.error || 'Failed to send OTP');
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
        } catch (err: unknown) {
            const error = err as { response?: { data?: { error?: string } } };
            setError(error.response?.data?.error || 'Invalid or expired OTP');
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="min-h-screen relative overflow-hidden bg-background text-foreground">
            <div className="absolute inset-0 gradient-mesh opacity-90" />
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,_rgba(255,255,255,0.18)_0,_transparent_50%)] dark:bg-[radial-gradient(circle_at_center,_rgba(255,255,255,0.04)_0,_transparent_45%)]" />
            <div className="absolute inset-0 bg-[linear-gradient(120deg,rgba(255,255,255,0.25),transparent,rgba(255,255,255,0.25))] opacity-30" />

            <div className="relative max-w-6xl mx-auto px-6 py-10 lg:py-16">
                <div className="flex items-center justify-between gap-4 mb-10">
                    <div className="flex items-center gap-3">
                        <div className="w-11 h-11 rounded-xl bg-primary text-primary-foreground flex items-center justify-center font-black text-lg shadow-lg shadow-primary/25">
                            CS
                        </div>
                        <div>
                            <p className="text-xs font-bold uppercase tracking-[0.3em] text-muted-foreground">Schedule OS</p>
                            <h1 className="text-xl font-black tracking-tight">Class Schedule Management</h1>
                        </div>
                    </div>
                    <div className="hidden sm:flex items-center gap-2 px-4 py-2 rounded-full bg-white/60 dark:bg-white/5 backdrop-blur-md border border-border/60 text-xs font-semibold text-muted-foreground">
                        <ShieldCheck className="w-4 h-4 text-emerald-500" />
                        SSO-secured for admins & instructors
                    </div>
                </div>

                <div className="grid gap-10 lg:grid-cols-[1.05fr_0.95fr] items-start">
                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.6 }}
                        className="space-y-6"
                    >
                        <div className="inline-flex items-center gap-2 rounded-full bg-primary/10 border border-primary/20 px-3 py-1 text-xs font-semibold text-primary shadow-sm">
                            <Sparkles className="w-4 h-4" />
                            Built for academic control rooms
                        </div>
                        <h2 className="text-4xl md:text-5xl font-black tracking-tight leading-tight">
                            A calmer way to<br className="hidden md:block" /> manage <span className="text-gradient-cyan">schedules</span>.
                        </h2>
                        <p className="text-lg text-muted-foreground leading-relaxed max-w-xl">
                            A focused space for administrators and instructors to authenticate quickly, review duties, and keep every section aligned without visual clutter.
                        </p>
                        <div className="grid sm:grid-cols-2 gap-4">
                            {[
                                { title: 'Admin access', desc: 'Direct credentials for system leads.' },
                                { title: 'Instructor OTP', desc: 'One-tap email codes for faculty.' },
                                { title: 'Live dashboards', desc: 'Up-to-date allocation snapshots.' },
                                { title: 'Secure by default', desc: 'Session-aware flows with minimal friction.' },
                            ].map((item) => (
                                <div key={item.title} className="glass p-4 rounded-2xl border border-border/50 shadow-sm flex gap-3">
                                    <div className="w-9 h-9 rounded-xl bg-primary/10 text-primary flex items-center justify-center font-black text-sm">
                                        <LogIn className="w-4 h-4" />
                                    </div>
                                    <div>
                                        <p className="font-semibold text-foreground">{item.title}</p>
                                        <p className="text-sm text-muted-foreground">{item.desc}</p>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </motion.div>

                    <motion.div
                        initial={{ opacity: 0, y: 25 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.6, delay: 0.1 }}
                        className="w-full relative"
                    >
                        <div className="absolute -top-16 -right-8 w-28 h-28 rounded-full bg-primary/10 blur-3xl" />
                        <div className="absolute -bottom-10 -left-6 w-24 h-24 rounded-full bg-accent/20 blur-3xl" />
                        <Card className="backdrop-blur-2xl shadow-2xl border border-border/60 relative overflow-hidden">
                            <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-primary via-cyan-400 to-accent" />

                            <CardHeader className="pt-8 pb-3 space-y-3">
                                <div className="flex items-center justify-between">
                                    <div className="flex items-center gap-3">
                                        <div className="p-3 rounded-xl bg-primary text-primary-foreground shadow-lg shadow-primary/25">
                                            <LogIn className="w-5 h-5" />
                                        </div>
                                        <div>
                                            <CardTitle className="text-2xl font-black leading-tight">
                                                {role === 'admin' ? 'Admin Sign In' : 'Instructor Access'}
                                            </CardTitle>
                                            <CardDescription className="text-sm">
                                                {role === 'admin'
                                                    ? 'Enter credentials to enter the control room.'
                                                    : 'Use your institutional email to receive a one-time code.'}
                                            </CardDescription>
                                        </div>
                                    </div>
                                    <div className="hidden sm:flex items-center gap-2 text-[11px] font-semibold text-muted-foreground bg-muted/60 px-3 py-1.5 rounded-full border border-border/70">
                                        <ArrowRight className="w-3 h-3" />
                                        {role === 'admin' ? 'SSO bypass' : 'OTP in 15s'}
                                    </div>
                                </div>

                                <div className="glass rounded-2xl p-1 flex gap-1 border border-border/50">
                                    <button
                                        onClick={() => { setRole('admin'); setError(''); setOtpSent(false); }}
                                        className={cn(
                                            "flex-1 px-4 py-2 rounded-xl text-sm font-semibold transition-all duration-200",
                                            role === 'admin'
                                                ? "bg-primary text-primary-foreground shadow-md"
                                                : "text-muted-foreground hover:text-foreground"
                                        )}
                                    >
                                        Administrator
                                    </button>
                                    <button
                                        onClick={() => { setRole('instructor'); setError(''); setOtpSent(false); }}
                                        className={cn(
                                            "flex-1 px-4 py-2 rounded-xl text-sm font-semibold transition-all duration-200",
                                            role === 'instructor'
                                                ? "bg-secondary text-foreground shadow-md"
                                                : "text-muted-foreground hover:text-foreground"
                                        )}
                                    >
                                        Instructor
                                    </button>
                                </div>
                            </CardHeader>

                            <CardContent className="px-8 pb-6">
                                <AnimatePresence mode="wait">
                                    {role === 'admin' ? (
                                        <motion.form
                                            key="admin"
                                            initial={{ opacity: 0, x: -10 }}
                                            animate={{ opacity: 1, x: 0 }}
                                            exit={{ opacity: 0, x: 10 }}
                                            onSubmit={handleAdminSubmit}
                                            className="space-y-5"
                                        >
                                            <div className="space-y-2">
                                                <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground ml-1">Username</label>
                                                <div className="relative group">
                                                    <User className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground group-focus-within:text-primary transition-colors" />
                                                    <Input
                                                        type="text"
                                                        value={username}
                                                        onChange={(e) => setUsername(e.target.value)}
                                                        className="pl-11 h-12 bg-background/70 border-border/60 rounded-xl focus:border-primary focus:ring-2 focus:ring-primary/15 transition-all"
                                                        placeholder="admin.username"
                                                        required
                                                    />
                                                </div>
                                            </div>
                                            <div className="space-y-2">
                                                <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground ml-1">Password</label>
                                                <div className="relative group">
                                                    <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground group-focus-within:text-primary transition-colors" />
                                                    <Input
                                                        type="password"
                                                        value={password}
                                                        onChange={(e) => setPassword(e.target.value)}
                                                        className="pl-11 h-12 bg-background/70 border-border/60 rounded-xl focus:border-primary focus:ring-2 focus:ring-primary/15 transition-all"
                                                        placeholder="••••••••"
                                                        required
                                                    />
                                                </div>
                                            </div>
                                            <AnimatePresence>
                                                {error && (
                                                    <motion.p
                                                        initial={{ opacity: 0, y: -8 }}
                                                        animate={{ opacity: 1, y: 0 }}
                                                        exit={{ opacity: 0, y: -8 }}
                                                        className="text-destructive text-xs font-semibold text-center bg-destructive/10 py-2 rounded-lg border border-destructive/20"
                                                    >
                                                        {error}
                                                    </motion.p>
                                                )}
                                            </AnimatePresence>
                                            <Button
                                                type="submit"
                                                className="w-full h-12 rounded-xl font-semibold tracking-wide bg-primary text-primary-foreground shadow-lg shadow-primary/25 hover:shadow-primary/35"
                                                disabled={isLoading}
                                            >
                                                {isLoading ? (
                                                    <span className="flex items-center gap-2">
                                                        <motion.div
                                                            animate={{ rotate: 360 }}
                                                            transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
                                                            className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full"
                                                        />
                                                        Processing...
                                                    </span>
                                                ) : 'Sign In'}
                                            </Button>
                                        </motion.form>
                                    ) : (
                                        <motion.div
                                            key="instructor"
                                            initial={{ opacity: 0, x: 10 }}
                                            animate={{ opacity: 1, x: 0 }}
                                            exit={{ opacity: 0, x: -10 }}
                                        >
                                            {!otpSent ? (
                                                <form onSubmit={handleRequestOTP} className="space-y-5">
                                                    <div className="space-y-2">
                                                        <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground ml-1">Work Email</label>
                                                        <div className="relative group">
                                                            <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground group-focus-within:text-primary transition-colors" />
                                                            <Input
                                                                type="email"
                                                                value={email}
                                                                onChange={(e) => setEmail(e.target.value)}
                                                                className="pl-11 h-12 bg-background/70 border-border/60 rounded-xl focus:border-primary focus:ring-2 focus:ring-primary/15 transition-all"
                                                                placeholder="name@university.edu"
                                                                required
                                                            />
                                                        </div>
                                                    </div>
                                                    <AnimatePresence>
                                                        {error && (
                                                            <motion.p
                                                                initial={{ opacity: 0, y: -8 }}
                                                                animate={{ opacity: 1, y: 0 }}
                                                                exit={{ opacity: 0, y: -8 }}
                                                                className="text-destructive text-xs font-semibold text-center bg-destructive/10 py-2 rounded-lg border border-destructive/20"
                                                            >
                                                                {error}
                                                            </motion.p>
                                                        )}
                                                    </AnimatePresence>
                                                    <Button
                                                        type="submit"
                                                        className="w-full h-12 rounded-xl font-semibold tracking-wide bg-primary text-primary-foreground shadow-lg shadow-primary/25 hover:shadow-primary/35"
                                                        disabled={isLoading}
                                                    >
                                                        {isLoading ? (
                                                            <span className="flex items-center gap-2">
                                                                <motion.div
                                                                    animate={{ rotate: 360 }}
                                                                    transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
                                                                    className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full"
                                                                />
                                                                Sending...
                                                            </span>
                                                        ) : 'Send verification code'}
                                                    </Button>
                                                </form>
                                            ) : (
                                                <form onSubmit={handleVerifyOTP} className="space-y-5">
                                                    <div className="space-y-2">
                                                        <div className="flex justify-between items-center mb-1">
                                                            <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground ml-1">Verification code</label>
                                                            <button type="button" onClick={() => setOtpSent(false)} className="text-[11px] text-primary hover:text-primary/80 font-semibold uppercase tracking-wider transition-colors">Change email</button>
                                                        </div>
                                                        <div className="relative group">
                                                            <Key className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground group-focus-within:text-primary transition-colors" />
                                                            <Input
                                                                type="text"
                                                                value={otp}
                                                                onChange={(e) => setOtp(e.target.value)}
                                                                className="pl-11 h-12 bg-background/70 border-border/60 rounded-xl text-center text-xl tracking-[0.4em] font-black focus:border-primary focus:ring-2 focus:ring-primary/15 transition-all"
                                                                placeholder="000000"
                                                                maxLength={6}
                                                                required
                                                            />
                                                        </div>
                                                        <p className="text-xs text-center text-muted-foreground mt-3">We emailed a 6-digit code to <span className="text-foreground font-semibold">{email}</span></p>
                                                    </div>
                                                    <AnimatePresence>
                                                        {error && (
                                                            <motion.p
                                                                initial={{ opacity: 0, y: -8 }}
                                                                animate={{ opacity: 1, y: 0 }}
                                                                exit={{ opacity: 0, y: -8 }}
                                                                className="text-destructive text-xs font-semibold text-center bg-destructive/10 py-2 rounded-lg border border-destructive/20"
                                                            >
                                                                {error}
                                                            </motion.p>
                                                        )}
                                                    </AnimatePresence>
                                                    <Button
                                                        type="submit"
                                                        className="w-full h-12 rounded-xl font-semibold tracking-wide bg-primary text-primary-foreground shadow-lg shadow-primary/25 hover:shadow-primary/35"
                                                        disabled={isLoading}
                                                    >
                                                        {isLoading ? (
                                                            <span className="flex items-center gap-2">
                                                                <motion.div
                                                                    animate={{ rotate: 360 }}
                                                                    transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
                                                                    className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full"
                                                                />
                                                                Verifying...
                                                            </span>
                                                        ) : 'Verify & Sign in'}
                                                    </Button>
                                                </form>
                                            )}
                                        </motion.div>
                                    )}
                                </AnimatePresence>
                            </CardContent>

                            <CardFooter className="px-8 pb-8 pt-0 flex-col gap-2 border-t border-border/50">
                                <div className="flex items-center justify-between w-full text-xs text-muted-foreground">
                                    <span className="font-semibold">NSU CSE327 · Group 04</span>
                                    <span className="uppercase tracking-[0.2em] font-semibold text-[10px]">Fall 2025</span>
                                </div>
                                <div className="w-full h-px bg-gradient-to-r from-transparent via-border to-transparent" />
                            </CardFooter>
                        </Card>
                    </motion.div>
                </div>
            </div>
        </div>
    );
}

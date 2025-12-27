'use client';

import { useAuth } from '@/context/AuthContext';
import { Sidebar } from '@/components/Sidebar';
import { useRouter, usePathname } from 'next/navigation';
import { useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

export default function DashboardLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    const pathname = usePathname();
    const { user, isLoading } = useAuth();
    const router = useRouter();

    useEffect(() => {
        if (!isLoading && !user) {
            router.push('/login');
            return;
        }

        if (!isLoading && user && !user.is_admin) {
            const adminOnlyPaths = [
                '/dashboard/departments',
                '/dashboard/schedules',
                '/dashboard/courses',
                '/dashboard/instructors',
                '/dashboard/rooms',
                '/dashboard/timeslots',
                '/dashboard/auto-schedule'
            ];

            if (adminOnlyPaths.some(path => pathname.startsWith(path))) {
                router.push('/dashboard');
            }
        }
    }, [user, isLoading, router, pathname]);

    if (isLoading) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-background gradient-mesh">
                <motion.div
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    className="flex flex-col items-center gap-4"
                >
                    <motion.div
                        animate={{ rotate: 360 }}
                        transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
                        className="w-12 h-12 border-4 border-primary/20 border-t-primary rounded-full"
                    />
                    <p className="text-muted-foreground text-sm font-medium animate-pulse">Loading...</p>
                </motion.div>
            </div>
        );
    }

    if (!user) return null;

    return (
        <div className="min-h-screen bg-background text-foreground transition-colors duration-300 relative overflow-hidden">
            <div className="absolute inset-0 gradient-mesh opacity-80" />
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_20%_20%,rgba(59,130,246,0.08),transparent_45%),radial-gradient(circle_at_80%_0%,rgba(249,115,22,0.08),transparent_40%)]" />
            <div className="absolute inset-0 bg-[linear-gradient(120deg,rgba(255,255,255,0.18),transparent,rgba(255,255,255,0.12))] opacity-40" />
            <Sidebar />
            <main className="ml-72 p-8 min-h-screen relative z-10">
                <AnimatePresence mode="wait">
                    <motion.div
                        key="dashboard-content"
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -10 }}
                        transition={{ duration: 0.3 }}
                    >
                        {children}
                    </motion.div>
                </AnimatePresence>
            </main>
        </div>
    );
}

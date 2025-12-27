'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { motion } from 'framer-motion';
import {
    LayoutDashboard,
    Users,
    BookOpen,
    MapPin,
    Calendar,
    LogOut,
    Settings,
    Layers,
    ClipboardList,
    Clock9,
    Radio,
    Zap
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { cn } from '@/lib/utils';
import { ThemeSwitcher } from '@/components/theme-switcher';

export function Sidebar() {
    const pathname = usePathname();
    const { logout, user } = useAuth();

    const adminItems = [
        { name: 'Dashboard', icon: LayoutDashboard, href: '/dashboard', color: 'violet' },
        { name: 'Departments', icon: Layers, href: '/dashboard/departments', color: 'blue' },
        { name: 'Auto Schedule', icon: Zap, href: '/dashboard/auto-schedule', color: 'purple' },
        { name: 'Schedules', icon: Calendar, href: '/dashboard/schedules', color: 'emerald' },
        { name: 'Courses', icon: BookOpen, href: '/dashboard/courses', color: 'amber' },
        { name: 'Instructors', icon: Users, href: '/dashboard/instructors', color: 'pink' },
        { name: 'Rooms', icon: MapPin, href: '/dashboard/rooms', color: 'cyan' },
        { name: 'Timeslots', icon: Clock9, href: '/dashboard/timeslots', color: 'orange' },
        { name: 'Requests', icon: ClipboardList, href: '/dashboard/requests', color: 'rose' },
    ];

    const instructorItems = [
        { name: 'Dashboard', icon: LayoutDashboard, href: '/dashboard', color: 'violet' },
        { name: 'My Routine', icon: Calendar, href: '/dashboard/routine', color: 'emerald' },
        { name: 'Preferences', icon: Settings, href: '/dashboard/preferences', color: 'amber' },
        { name: 'Change Requests', icon: ClipboardList, href: '/dashboard/requests', color: 'rose' },
    ];

    const navItems = user?.is_admin ? adminItems : instructorItems;

    return (
        <aside className="w-72 h-screen border-r border-border/40 bg-sidebar-background/80 backdrop-blur-xl flex flex-col fixed left-0 top-0 z-20 shadow-xl shadow-black/5">
            <div className="p-6 border-b border-border/40">
                <Link href="/dashboard" className="flex items-center gap-3 group">
                    <motion.div
                        whileHover={{ scale: 1.04, rotate: 2 }}
                        whileTap={{ scale: 0.96 }}
                        className="w-11 h-11 rounded-xl bg-gradient-to-br from-primary to-cyan-500 text-primary-foreground flex items-center justify-center shadow-lg shadow-primary/25"
                    >
                        <Radio className="w-5 h-5" />
                    </motion.div>
                    <div>
                        <span className="text-xl font-black tracking-tight text-foreground">Atomic Scheduler</span>
                        <p className="text-[11px] text-muted-foreground font-medium -mt-0.5">Schedule Control</p>
                    </div>
                </Link>
            </div>

            <div className="px-4 py-4">
                <div className="rounded-2xl border border-border/50 bg-muted/50 p-3 flex items-center gap-3">
                    <div className="w-10 h-10 rounded-lg bg-primary/10 text-primary flex items-center justify-center font-black text-sm">
                        {user?.initial || user?.name?.charAt(0).toUpperCase() || user?.email?.charAt(0).toUpperCase() || 'U'}
                    </div>
                    <div className="flex-1 min-w-0">
                        <p className="text-sm font-semibold text-foreground truncate">
                            {user?.is_admin ? (user?.name || user?.email || 'Admin') : (user?.initial || user?.name || 'Instructor')}
                        </p>
                        <p className="text-[11px] text-muted-foreground font-semibold uppercase tracking-wide">
                            {user?.is_admin ? 'Administrator' : 'Instructor'}
                        </p>
                    </div>
                </div>
            </div>

            <nav className="flex-1 px-3 py-2 space-y-1 overflow-y-auto">
                <p className="px-3 py-2 text-[10px] font-bold uppercase tracking-[0.25em] text-muted-foreground">Navigate</p>
                {navItems.map((item, index) => {
                    const isActive = pathname === item.href;
                    return (
                        <motion.div
                            key={item.name}
                            initial={{ opacity: 0, x: -14 }}
                            animate={{ opacity: 1, x: 0 }}
                            transition={{ delay: index * 0.04 }}
                        >
                            <Link href={item.href}>
                                <div
                                    className={cn(
                                        "flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all duration-200 group relative",
                                        isActive
                                            ? "bg-primary/10 text-primary shadow-sm border border-primary/20"
                                            : "text-muted-foreground hover:text-foreground hover:bg-muted/60 border border-transparent"
                                    )}
                                >
                                    {isActive && (
                                        <motion.div
                                            layoutId="sidebar-indicator"
                                            className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-7 rounded-r-full bg-primary"
                                            transition={{ type: "spring", stiffness: 240, damping: 24 }}
                                        />
                                    )}
                                    <div className={cn(
                                        "w-9 h-9 rounded-lg flex items-center justify-center transition-all duration-200 relative z-10",
                                        isActive
                                            ? "bg-primary text-primary-foreground shadow-md shadow-primary/20"
                                            : "bg-sidebar-background border border-border/60 group-hover:border-border"
                                    )}>
                                        <item.icon className="w-4 h-4" />
                                    </div>
                                    <span className="font-medium text-sm relative z-10">{item.name}</span>
                                    {isActive && (
                                        <motion.div
                                            initial={{ scale: 0 }}
                                            animate={{ scale: 1 }}
                                            className="ml-auto w-2 h-2 rounded-full bg-primary"
                                        />
                                    )}
                                </div>
                            </Link>
                        </motion.div>
                    );
                })}
            </nav>

            <div className="p-3 mt-auto border-t border-border/40 space-y-2">
                <div className="rounded-xl border border-border/50 bg-muted/40 p-3 flex items-center justify-between">
                    <span className="text-xs font-semibold text-muted-foreground">Theme</span>
                    <ThemeSwitcher />
                </div>
                <motion.button
                    whileHover={{ scale: 1.01 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={logout}
                    className="flex w-full items-center gap-3 px-3 py-2.5 rounded-xl text-destructive hover:bg-destructive/10 transition-all group border border-transparent hover:border-destructive/30"
                >
                    <div className="w-9 h-9 rounded-lg bg-destructive/10 flex items-center justify-center group-hover:bg-destructive group-hover:text-white transition-all">
                        <LogOut className="w-4 h-4" />
                    </div>
                    <span className="font-semibold text-sm">Sign Out</span>
                </motion.button>
            </div>
        </aside>
    );
}

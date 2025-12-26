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
    Cpu
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { cn } from '@/lib/utils';
import { ThemeSwitcher } from '@/components/theme-switcher';

export function Sidebar() {
    const pathname = usePathname();
    const { logout, user } = useAuth();

    const adminItems = [
        { name: 'Dashboard', icon: LayoutDashboard, href: '/dashboard' },
        { name: 'Departments', icon: Layers, href: '/dashboard/departments' },
        { name: 'Schedules', icon: Calendar, href: '/dashboard/schedules' },
        { name: 'Courses', icon: BookOpen, href: '/dashboard/courses' },
        { name: 'Instructors', icon: Users, href: '/dashboard/instructors' },
        { name: 'Rooms', icon: MapPin, href: '/dashboard/rooms' },
        { name: 'Timeslots', icon: Clock9, href: '/dashboard/timeslots' },
        { name: 'Requests', icon: ClipboardList, href: '/dashboard/requests' },
    ];

    const instructorItems = [
        { name: 'Dashboard', icon: LayoutDashboard, href: '/dashboard' },
        { name: 'My Routine', icon: Calendar, href: '/dashboard/routine' },
        { name: 'Preferences', icon: Settings, href: '/dashboard/preferences' },
        { name: 'Change Requests', icon: ClipboardList, href: '/dashboard/requests' },
    ];

    const navItems = user?.is_admin ? adminItems : instructorItems;

    return (
        <aside className="w-64 h-screen glass border-r border-border/50 flex flex-col fixed left-0 top-0 z-20">
            <div className="p-8">
                <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-primary rounded-lg flex items-center justify-center shadow-lg shadow-primary/30">
                        <span className="text-xl font-bold text-primary-foreground">C</span>
                    </div>
                    <span className="text-xl font-bold tracking-tight bg-gradient-to-r from-foreground to-foreground/60 bg-clip-text text-transparent">CSMS</span>
                </div>
            </div>

            <nav className="flex-1 px-4 space-y-2">
                {navItems.map((item) => {
                    const isActive = pathname === item.href;
                    return (
                        <Link key={item.name} href={item.href}>
                            <div
                                className={cn(
                                    "flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 group relative",
                                    isActive
                                        ? "bg-primary/10 text-primary"
                                        : "text-muted-foreground hover:text-foreground hover:bg-accent/50"
                                )}
                            >
                                {isActive && (
                                    <motion.div
                                        layoutId="sidebar-active"
                                        className="absolute left-0 w-1 h-6 bg-primary rounded-r-full"
                                        transition={{ type: "spring", stiffness: 300, damping: 30 }}
                                    />
                                )}
                                <item.icon className={cn("w-5 h-5", isActive ? "text-primary" : "group-hover:text-foreground")} />
                                <span className="font-medium">{item.name}</span>
                            </div>
                        </Link>
                    );
                })}
            </nav>

            <div className="p-4 mt-auto border-t border-border/50 space-y-4">
                <div className="flex items-center justify-between px-4">
                    <span className="text-xs font-black uppercase tracking-widest text-muted-foreground">Theme</span>
                    <ThemeSwitcher />
                </div>
                <button
                    onClick={logout}
                    className="flex w-full items-center gap-3 px-4 py-3 rounded-xl text-destructive hover:bg-destructive/10 transition-all group"
                >
                    <LogOut className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
                    <span className="font-medium">Sign Out</span>
                </button>
            </div>
        </aside>
    );
}

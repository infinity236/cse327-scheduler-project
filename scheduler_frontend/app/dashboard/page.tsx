'use client';

import React, { useState, useEffect } from 'react';
import useSWR from 'swr';
import api from '@/lib/api';
import { useAuth } from '@/context/AuthContext';
import { motion, AnimatePresence } from 'framer-motion';
import {
    Users,
    BookOpen,
    MapPin,
    TrendingUp,
    Plus,
    AlertCircle,
    Clock,
    CheckCircle2,
    Layers,
    MoreVertical,
    Search,
    X,
    Command,
    ClipboardList,
    Calendar,
    Trash2
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import Link from 'next/link';
import { StatCard } from '@/components/stat-card';

const fetcher = (url: string) => api.get(url).then((res) => res.data);

const iconMap: Record<string, any> = {
    Users,
    BookOpen,
    MapPin,
    TrendingUp,
    Layers,
    ClipboardList,
    Calendar
};

export default function DashboardPage() {
    const { data, mutate, error } = useSWR('dashboard-stats/', fetcher); // Added mutate
    const { user } = useAuth(); // Importing useAuth
    const [isSearchOpen, setIsSearchOpen] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');

    // Keyboard shortcut for search
    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
                e.preventDefault();
                setIsSearchOpen(true);
            }
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, []);

    const handleCleanup = async () => {
        if (confirm('Delete all sections that don\'t have a schedule? This will fix the missing schedule alerts.')) {
            try {
                await api.post('dashboard-stats/', { action: 'cleanup_orphans' });
                mutate();
            } catch (err) {
                console.error("Cleanup failed", err);
            }
        }
    };

    if (error) return (
        <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4">
            <AlertCircle className="w-12 h-12 text-red-500" />
            <p className="text-muted-foreground font-medium">Failed to load dashboard data.</p>
            <Button variant="outline" onClick={() => window.location.reload()}>Retry</Button>
        </div>
    );

    if (!data) return (
        <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4">
            <motion.div
                animate={{ rotate: 360 }}
                transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
                className="w-10 h-10 border-4 border-primary/20 border-t-primary rounded-full"
            />
            <p className="text-muted-foreground animate-pulse font-bold tracking-widest text-[10px] uppercase">Decrypting intelligence data...</p>
        </div>
    );

    return (
        <div className="space-y-10 animate-in fade-in duration-700">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                <div>
                    <h1 className="text-4xl font-black tracking-tight text-foreground mb-2">
                        {user?.is_admin ? 'System' : 'My'} <span className="text-premium">Overview</span>
                    </h1>
                    <p className="text-muted-foreground font-medium">{user?.is_admin ? 'Real-time occupancy metrics and resource allocation.' : 'Overview of your assigned sections and requests.'}</p>
                </div>
                <div className="flex items-center gap-3">
                    {user?.is_admin && (
                        <Button
                            variant="outline"
                            className="h-12 px-6 rounded-2xl border-border/50 bg-background/50 backdrop-blur-sm font-bold gap-4 group"
                            onClick={() => setIsSearchOpen(true)}
                        >
                            <Search className="w-4 h-4 text-muted-foreground group-hover:text-primary transition-colors" />
                            <span className="text-muted-foreground">Quick Search...</span>
                            <kbd className="hidden sm:inline-flex h-5 items-center gap-1 rounded border border-border bg-muted px-1.5 font-mono text-[10px] font-medium text-muted-foreground opacity-100">
                                <Command className="w-3 h-3" />K
                            </kbd>
                        </Button>
                    )}
                    {user?.is_admin && (
                        <Link href="/dashboard/schedules">
                            <Button variant="premium" className="h-12 px-6 rounded-2xl font-bold gap-2">
                                <Plus className="w-4 h-4" />
                                New Entry
                            </Button>
                        </Link>
                    )}
                </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-6">
                {data?.stats?.map((stat: any, i: number) => (
                    <StatCard
                        key={stat.name}
                        name={stat.name}
                        value={stat.value}
                        icon={iconMap[stat.icon] || TrendingUp}
                        color={stat.color}
                        bg={stat.bg}
                        index={i}
                    />
                ))}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                <Card className="lg:col-span-2 border-border/40 bg-card/20 overflow-hidden">
                    <CardHeader className="flex flex-row items-center justify-between border-b border-border/40 pb-6 px-8">
                        <div>
                            <CardTitle className="text-xl font-black">{user?.is_admin ? 'Recent Scheduling Activity' : 'My Recent Sections'}</CardTitle>
                            <CardDescription>{user?.is_admin ? 'Live feed of academic allocations.' : 'Latest sections assigned to you.'}</CardDescription>
                        </div>
                        <Button variant="ghost" size="icon" className="rounded-full h-8 w-8 text-muted-foreground">
                            <MoreVertical className="w-4 h-4" />
                        </Button>
                    </CardHeader>
                    <CardContent className="p-0">
                        <div className="divide-y divide-border/40">
                            {data?.recent_activity?.map((activity: any) => (
                                <div key={activity.id} className="p-8 flex items-start gap-6 hover:bg-muted/30 transition-colors group">
                                    <div className="w-12 h-12 bg-blue-500/10 rounded-2xl flex items-center justify-center shrink-0 border border-blue-500/10 group-hover:border-blue-500/30 transition-all">
                                        <Clock className="w-5 h-5 text-blue-500" />
                                    </div>
                                    <div className="flex-1 min-w-0">
                                        <div className="flex items-center justify-between mb-2">
                                            <p className="font-black text-foreground text-lg truncate">
                                                {activity.section_detail.course_detail.course_code} - Sec {activity.section_detail.section_number}
                                            </p>
                                            <span className="text-[10px] font-black uppercase tracking-widest text-muted-foreground bg-muted/80 px-2 py-1 rounded">
                                                {new Date(activity.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                            </span>
                                        </div>
                                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 mt-4">
                                            <div className="flex items-center gap-2">
                                                <Users className="w-4 h-4 text-muted-foreground" />
                                                <span className="text-xs font-bold text-muted-foreground truncate">{activity.instructor_detail.name}</span>
                                            </div>
                                            <div className="flex items-center gap-2">
                                                <MapPin className="w-4 h-4 text-muted-foreground" />
                                                <span className="text-xs font-bold text-muted-foreground">Room {activity.room_detail.building}{activity.room_detail.room_number}</span>
                                            </div>
                                            <div className="flex items-center gap-2">
                                                <Clock className="w-4 h-4 text-muted-foreground" />
                                                <span className="text-xs font-bold text-muted-foreground">{activity.timeslot_detail.code} [{activity.timeslot_detail.day_pattern}]</span>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            ))}
                            {data?.recent_activity?.length === 0 && (
                                <div className="p-20 text-center">
                                    <p className="text-muted-foreground font-medium">No activity recorded yet.</p>
                                </div>
                            )}
                        </div>
                    </CardContent>
                </Card>

                <Card className="border-border/40 bg-card/20 overflow-hidden self-start">
                    <CardHeader className="border-b border-border/40 pb-6 px-8 py-6 flex flex-row items-center justify-between">
                        <div>
                            <CardTitle className="text-xl font-black">System Quality Alerts</CardTitle>
                            <CardDescription>Automated constraint validation checks.</CardDescription>
                        </div>
                        {data?.alerts.length > 0 && user?.is_admin && (
                            <Button variant="ghost" size="sm" onClick={handleCleanup} className="text-destructive hover:bg-destructive/10 font-bold gap-2">
                                <Trash2 className="w-4 h-4" />
                                Cleanup
                            </Button>
                        )}
                    </CardHeader>
                    <CardContent className="p-8">
                        <div className="space-y-4">
                            {data?.alerts?.map((alert: any, i: number) => (
                                <div key={i} className="flex gap-4 p-5 rounded-3xl bg-orange-500/10 border border-orange-500/20 group hover:border-orange-500/40 transition-all">
                                    <div className="w-8 h-8 rounded-xl bg-orange-500/10 flex items-center justify-center shrink-0">
                                        <AlertCircle className="w-5 h-5 text-orange-500" />
                                    </div>
                                    <div>
                                        <p className="text-[10px] font-black text-orange-600 dark:text-orange-400 uppercase tracking-widest mb-1">{alert.type}</p>
                                        <p className="text-sm font-bold text-foreground leading-relaxed">{alert.message}</p>
                                    </div>
                                </div>
                            ))}
                            {(data?.alerts?.length === 0 || !data?.alerts) && (
                                <div className="flex flex-col items-center justify-center py-16 gap-4">
                                    <div className="w-20 h-20 rounded-full bg-emerald-500/10 flex items-center justify-center">
                                        <CheckCircle2 className="w-10 h-10 text-emerald-500" />
                                    </div>
                                    <p className="text-muted-foreground font-black uppercase tracking-widest text-[10px]">All constraints satisfied</p>
                                </div>
                            )}
                        </div>
                    </CardContent>
                </Card>
            </div>

            {/* Quick Search Modal */}
            <AnimatePresence>
                {isSearchOpen && (
                    <div className="fixed inset-0 z-50 flex items-start justify-center pt-[10vh] px-4">
                        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setIsSearchOpen(false)} className="absolute inset-0 bg-background/80 backdrop-blur-xl" />
                        <motion.div initial={{ opacity: 0, scale: 0.95, y: -20 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.95, y: -20 }} className="w-full max-w-2xl relative z-10">
                            <div className="bg-card border border-border shadow-2xl rounded-3xl overflow-hidden">
                                <div className="flex items-center p-6 border-b border-border">
                                    <Search className="w-6 h-6 text-muted-foreground mr-4" />
                                    <Input
                                        autoFocus
                                        placeholder="Search courses, instructors, or rooms..."
                                        className="flex-1 bg-transparent border-none text-xl focus-visible:ring-0 placeholder:text-muted-foreground"
                                        value={searchQuery}
                                        onChange={(e) => setSearchQuery(e.target.value)}
                                    />
                                    <Button variant="ghost" size="icon" onClick={() => setIsSearchOpen(false)} className="rounded-full">
                                        <X className="w-5 h-5" />
                                    </Button>
                                </div>
                                <div className="p-4 max-h-[60vh] overflow-y-auto">
                                    <div className="p-8 text-center">
                                        <Command className="w-12 h-12 text-muted mx-auto mb-4" />
                                        <p className="text-muted-foreground font-bold uppercase tracking-widest text-xs">Type to find anything in the system</p>
                                        <p className="text-[10px] text-muted-foreground mt-2">Example: "CSE327", "Abdul Karim", "SAC503"</p>
                                    </div>
                                </div>
                                <div className="p-4 bg-muted/30 border-t border-border flex items-center justify-between text-[10px] font-black uppercase tracking-widest text-muted-foreground">
                                    <div className="flex gap-4">
                                        <span className="flex items-center gap-1"><kbd className="bg-card border border-border px-1.5 py-0.5 rounded">⏎</kbd> to select</span>
                                        <span className="flex items-center gap-1"><kbd className="bg-card border border-border px-1.5 py-0.5 rounded">↑↓</kbd> to navigate</span>
                                    </div>
                                    <span>Global Search Active</span>
                                </div>
                            </div>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>
        </div>
    );
}

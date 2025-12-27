'use client';

import React, { useState, useEffect } from 'react';
import useSWR from 'swr';
import api from '@/lib/api';
import { motion } from 'framer-motion';
import { Search, Check, Save, Clock, BookOpen, Layers, Star } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';

const fetcher = (url: string) => api.get(url).then((res) => res.data);

export default function PreferencesPage() {
    const { data: profile, mutate: mutateProfile, isLoading: isProfileLoading } = useSWR('instructors/me/', fetcher);
    const { data: timeslotsData } = useSWR('timeslots/?limit=1000', fetcher);
    const { data: coursesData } = useSWR('courses/?limit=1000', fetcher);

    const timeslots = timeslotsData?.results || [];
    const courses = coursesData?.results || [];

    const [courseSearch, setCourseSearch] = useState('');
    const [isSaving, setIsSaving] = useState(false);
    const [formData, setFormData] = useState({
        expertise: [] as number[],
        preferred_timeslots: [] as number[],
        course_preferences_data: [] as any[]
    });

    useEffect(() => {
        if (profile) {
            setFormData({
                expertise: profile.expertise || [],
                preferred_timeslots: profile.preferred_timeslots || [],
                course_preferences_data: profile.course_preferences?.map((p: any) => ({
                    course_id: p.course,
                    number_of_sections_to_take: p.number_of_sections_to_take
                })) || []
            });
        }
    }, [profile]);

    const formatTime = (timeStr: string) => {
        if (!timeStr) return '';
        const [hours, minutes] = timeStr.split(':');
        let h = parseInt(hours);
        const ampm = h >= 12 ? 'PM' : 'AM';
        h = h % 12 || 12;
        return `${h}:${minutes} ${ampm}`;
    };

    const toggleCourse = (courseId: number) => {
        setFormData(prev => {
            const isQualified = prev.expertise.includes(courseId);
            const isPreferred = prev.course_preferences_data.find(p => p.course_id === courseId);

            if (!isQualified) {
                return { ...prev, expertise: [...prev.expertise, courseId] };
            } else if (!isPreferred) {
                return {
                    ...prev,
                    course_preferences_data: [...prev.course_preferences_data, { course_id: courseId, number_of_sections_to_take: 1 }]
                };
            } else {
                return {
                    ...prev,
                    expertise: prev.expertise.filter(id => id !== courseId),
                    course_preferences_data: prev.course_preferences_data.filter(p => p.course_id !== courseId)
                };
            }
        });
    };

    const updatePreferredSections = (courseId: number, count: number) => {
        setFormData(prev => ({
            ...prev,
            course_preferences_data: prev.course_preferences_data.map(p =>
                p.course_id === courseId ? { ...p, number_of_sections_to_take: count } : p
            )
        }));
    };

    const handleSave = async () => {
        setIsSaving(true);
        try {
            await api.patch('instructors/me/', formData);
            toast.success("Preferences updated successfully");
            mutateProfile();
        } catch (error: any) {
            toast.error(error.response?.data ? "Failed to save preferences" : "Something went wrong");
        } finally {
            setIsSaving(false);
        }
    };

    if (isProfileLoading) {
        return (
            <div className="flex items-center justify-center min-h-[400px]">
                <div className="w-8 h-8 border-4 border-primary/20 border-t-primary rounded-full animate-spin" />
            </div>
        );
    }

    return (
        <div className="max-w-5xl mx-auto space-y-8 animate-in fade-in duration-500">
            <header className="flex flex-col md:flex-row md:items-end justify-between gap-4">
                <div>
                    <h1 className="text-4xl font-black tracking-tight text-foreground">
                        Teaching <span className="text-premium">Preferences</span>
                    </h1>
                    <p className="text-muted-foreground font-medium mt-1">Define your course expertise and preferred schedule.</p>
                </div>
                <Button
                    onClick={handleSave}
                    disabled={isSaving}
                    variant="premium"
                    size="lg"
                    className="h-14 px-8 shadow-xl shadow-primary/20 gap-3"
                >
                    {isSaving ? (
                        <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    ) : (
                        <Save className="w-5 h-5" />
                    )}
                    <span className="font-black uppercase text-xs">Save Preferences</span>
                </Button>
            </header>

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <Card className="border-border/40 bg-card/30 backdrop-blur-md overflow-hidden group hover:border-blue-500/30 transition-all">
                    <CardContent className="p-5 flex items-center gap-4">
                        <div className="p-3 rounded-2xl bg-blue-500/10 text-blue-500 group-hover:scale-110 transition-transform">
                            <BookOpen className="w-5 h-5" />
                        </div>
                        <div>
                            <p className="text-[10px] font-black uppercase text-muted-foreground tracking-wider">Qualified</p>
                            <p className="text-2xl font-black tracking-tight">{formData.expertise.length}</p>
                        </div>
                    </CardContent>
                </Card>

                <Card className="border-border/40 bg-card/30 backdrop-blur-md overflow-hidden group hover:border-emerald-500/30 transition-all">
                    <CardContent className="p-5 flex items-center gap-4">
                        <div className="p-3 rounded-2xl bg-emerald-500/10 text-emerald-500 group-hover:scale-110 transition-transform">
                            <Star className="w-5 h-5" />
                        </div>
                        <div>
                            <p className="text-[10px] font-black uppercase text-muted-foreground tracking-wider">Preferred</p>
                            <p className="text-2xl font-black tracking-tight">{formData.course_preferences_data.length}</p>
                        </div>
                    </CardContent>
                </Card>

                <Card className="border-border/40 bg-card/30 backdrop-blur-md overflow-hidden group hover:border-primary/30 transition-all">
                    <CardContent className="p-5 flex items-center gap-4">
                        <div className="p-3 rounded-2xl bg-primary/10 text-primary group-hover:scale-110 transition-transform">
                            <Layers className="w-5 h-5" />
                        </div>
                        <div>
                            <p className="text-[10px] font-black uppercase text-muted-foreground tracking-wider">Total Sections</p>
                            <p className="text-2xl font-black tracking-tight">
                                {formData.course_preferences_data.reduce((acc, curr) => acc + (curr.number_of_sections_to_take || 0), 0)}
                            </p>
                        </div>
                    </CardContent>
                </Card>

                <Card className="border-border/40 bg-card/30 backdrop-blur-md overflow-hidden group hover:border-orange-500/30 transition-all">
                    <CardContent className="p-5 flex items-center gap-4">
                        <div className="p-3 rounded-2xl bg-orange-500/10 text-orange-500 group-hover:scale-110 transition-transform">
                            <Clock className="w-5 h-5" />
                        </div>
                        <div>
                            <p className="text-[10px] font-black uppercase text-muted-foreground tracking-wider">Timeslots</p>
                            <p className="text-2xl font-black tracking-tight">{formData.preferred_timeslots.length}</p>
                        </div>
                    </CardContent>
                </Card>
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                {/* Left Column: Course Selection */}
                <div className="lg:col-span-7 space-y-6">
                    <Card className="border-border/40 bg-card/30 backdrop-blur-md overflow-hidden">
                        <CardHeader className="border-b border-border/20 bg-muted/5">
                            <div className="flex items-center justify-between">
                                <div className="flex items-center gap-3">
                                    <div className="p-2 rounded-lg bg-blue-500/10 text-blue-500">
                                        <BookOpen className="w-5 h-5" />
                                    </div>
                                    <div>
                                        <CardTitle className="text-lg font-black uppercase tracking-tight">Course Specialization</CardTitle>
                                        <CardDescription className="text-[10px] font-bold uppercase">Select courses you are qualified for</CardDescription>
                                    </div>
                                </div>
                                <div className="relative w-48">
                                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
                                    <Input
                                        placeholder="Filter courses..."
                                        className="h-9 pl-9 text-xs bg-muted/30 border-none focus-visible:ring-1 ring-primary/30"
                                        value={courseSearch}
                                        onChange={(e) => setCourseSearch(e.target.value)}
                                    />
                                </div>
                            </div>
                        </CardHeader>
                        <CardContent className="p-0 max-h-[500px] overflow-y-auto">
                            <div className="divide-y divide-border/20">
                                {courses.filter((c: any) =>
                                    c.course_code.toLowerCase().includes(courseSearch.toLowerCase()) ||
                                    c.course_title.toLowerCase().includes(courseSearch.toLowerCase())
                                ).map((course: any) => {
                                    const isQualified = formData.expertise.includes(course.id);
                                    const pref = formData.course_preferences_data.find(p => p.course_id === course.id);

                                    return (
                                        <div key={course.id} className={cn(
                                            "p-4 transition-all group",
                                            isQualified ? "bg-primary/5" : "hover:bg-muted/30"
                                        )}>
                                            <div className="flex items-center justify-between gap-4">
                                                <div
                                                    className="flex items-center gap-4 flex-1 cursor-pointer"
                                                    onClick={() => toggleCourse(course.id)}
                                                >
                                                    <div className={cn(
                                                        "w-5 h-5 rounded-md border flex items-center justify-center transition-all",
                                                        isQualified
                                                            ? "bg-primary border-primary text-white shadow-lg shadow-primary/20 scale-110"
                                                            : "border-muted-foreground/30 bg-background/50 group-hover:border-primary/50"
                                                    )}>
                                                        {isQualified && <Check className="w-3.5 h-3.5 stroke-[4]" />}
                                                    </div>
                                                    <div>
                                                        <p className="font-black text-foreground group-hover:text-primary transition-colors">{course.course_code}</p>
                                                        <p className="text-[10px] text-muted-foreground font-bold tracking-tight uppercase">{course.course_title}</p>
                                                    </div>
                                                </div>

                                                {isQualified && (
                                                    <div className="flex items-center gap-4 animate-in slide-in-from-right-4 duration-300">
                                                        <Badge
                                                            onClick={() => toggleCourse(course.id)}
                                                            className={cn(
                                                                "cursor-pointer text-[10px] font-black uppercase px-3 py-1.5 transition-all gap-1.5",
                                                                pref
                                                                    ? "bg-emerald-500 hover:bg-emerald-600 text-white border-transparent shadow-lg shadow-emerald-500/20"
                                                                    : "bg-muted text-muted-foreground hover:bg-muted/80 border-border"
                                                            )}
                                                        >
                                                            {pref && <Star className="w-3 h-3 fill-current" />}
                                                            {pref ? "Preferred" : "Set Preference"}
                                                        </Badge>

                                                        {pref && (
                                                            <div className="flex items-center gap-3 border-l border-border/40 pl-4 py-1">
                                                                <div className="flex flex-col">
                                                                    <span className="text-[8px] font-black text-muted-foreground uppercase tracking-[0.2em]">Sections</span>
                                                                    <Input
                                                                        type="number"
                                                                        min="1"
                                                                        max="8"
                                                                        className="h-8 w-16 text-xs font-black text-center bg-background border-border/40 focus-visible:ring-primary/20"
                                                                        value={pref.number_of_sections_to_take}
                                                                        onChange={(e) => updatePreferredSections(course.id, parseInt(e.target.value) || 1)}
                                                                    />
                                                                </div>
                                                            </div>
                                                        )}
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        </CardContent>
                    </Card>
                </div>

                {/* Right Column: Timeslots & Summary */}
                <div className="lg:col-span-5 space-y-6">
                    <Card className="border-border/40 bg-card/30 backdrop-blur-md overflow-hidden">
                        <CardHeader className="border-b border-border/20 bg-muted/5">
                            <div className="flex items-center justify-between">
                                <div className="flex items-center gap-3">
                                    <div className="p-2 rounded-lg bg-orange-500/10 text-orange-500">
                                        <Clock className="w-5 h-5" />
                                    </div>
                                    <div>
                                        <CardTitle className="text-lg font-black uppercase tracking-tight">Preferred Timeslots</CardTitle>
                                        <CardDescription className="text-[10px] font-bold uppercase">Select your available teaching hours</CardDescription>
                                    </div>
                                </div>
                                <Badge variant="outline" className="text-[10px] font-black uppercase border-orange-500/20 text-orange-500 bg-orange-500/5">
                                    {formData.preferred_timeslots.length} Selected
                                </Badge>
                            </div>
                        </CardHeader>
                        <CardContent className="p-6">
                            <div className="space-y-8">
                                {Array.from(new Set(timeslots.map((ts: any) => ts.day_pattern))).map((pattern: any) => (
                                    <div key={pattern} className="space-y-3">
                                        <div className="flex items-center gap-3">
                                            <span className="text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground/60">{pattern}</span>
                                            <div className="h-[1px] flex-1 bg-gradient-to-r from-border/40 to-transparent" />
                                        </div>
                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                            {timeslots.filter((ts: any) => ts.day_pattern === pattern).map((ts: any) => {
                                                const isSelected = formData.preferred_timeslots.includes(ts.id);
                                                return (
                                                    <button
                                                        key={ts.id}
                                                        onClick={() => {
                                                            const newTS = isSelected
                                                                ? formData.preferred_timeslots.filter(id => id !== ts.id)
                                                                : [...formData.preferred_timeslots, ts.id];
                                                            setFormData({ ...formData, preferred_timeslots: newTS });
                                                        }}
                                                        className={cn(
                                                            "relative flex items-center justify-between p-3 rounded-xl border transition-all duration-200 text-left group",
                                                            isSelected
                                                                ? "bg-orange-500 border-orange-600 text-white shadow-lg shadow-orange-500/20 scale-[1.02]"
                                                                : "bg-background/40 border-border/40 hover:border-orange-500/50 hover:bg-orange-500/5"
                                                        )}
                                                    >
                                                        <div className="flex flex-col">
                                                            <span className={cn(
                                                                "text-xs font-black tracking-tight",
                                                                isSelected ? "text-white" : "text-foreground"
                                                            )}>
                                                                {formatTime(ts.start_time)} - {formatTime(ts.end_time)}
                                                            </span>
                                                            <span className={cn(
                                                                "text-[9px] font-bold uppercase opacity-70",
                                                                isSelected ? "text-orange-100" : "text-muted-foreground"
                                                            )}>
                                                                Slot {ts.code}
                                                            </span>
                                                        </div>
                                                        <div className={cn(
                                                            "w-5 h-5 rounded-full border flex items-center justify-center transition-all",
                                                            isSelected 
                                                                ? "bg-white/20 border-white/40" 
                                                                : "border-muted-foreground/20 bg-muted/20 group-hover:border-orange-500/30"
                                                        )}>
                                                            {isSelected && <Check className="w-3 h-3 text-white stroke-[4]" />}
                                                        </div>
                                                    </button>
                                                );
                                            })}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </CardContent>
                    </Card>
                </div>
            </div>
        </div>
    );
}

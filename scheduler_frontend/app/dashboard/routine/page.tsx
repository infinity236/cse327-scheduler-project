'use client';

import { useState, useEffect } from 'react';
import api from '@/lib/api';
import { motion } from 'framer-motion';
import { Calendar, Clock, MapPin, BookOpen, AlertCircle } from 'lucide-react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';

interface ScheduleEntry {
    id: number;
    section_detail: {
        section_number: number;
        course_detail: {
            course_code: string;
            course_title: string;
            course_type: string;
        }
    };
    room_detail: {
        room_number: string;
        building: string;
    };
    timeslot_detail: {
        code: string;
        start_time: string;
        end_time: string;
        day_pattern: string;
    };
}

const DAY_MAP: Record<string, string> = {
    'ST': 'Sunday - Tuesday',
    'MW': 'Monday - Wednesday',
    'RA': 'Thursday - Saturday'
};

export default function InstructorRoutinePage() {
    const [routine, setRoutine] = useState<Record<string, ScheduleEntry[]>>({});
    const [instructorName, setInstructorName] = useState('');
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState('');

    useEffect(() => {
        const fetchRoutine = async () => {
            try {
                const response = await api.get('instructor/routine/');
                setRoutine(response.data.routine);
                setInstructorName(response.data.instructor_name);
            } catch (err: any) {
                setError('Failed to load routine data.');
                console.error(err);
            } finally {
                setIsLoading(false);
            }
        };

        fetchRoutine();
    }, []);

    if (isLoading) {
        return (
            <div className="flex items-center justify-center min-h-[400px]">
                <motion.div
                    animate={{ rotate: 360 }}
                    transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
                    className="w-8 h-8 border-4 border-primary/20 border-t-primary rounded-full"
                />
            </div>
        );
    }

    if (error) {
        return (
            <div className="flex flex-col items-center justify-center min-h-[400px] text-center p-4">
                <AlertCircle className="w-12 h-12 text-destructive mb-4" />
                <h3 className="text-xl font-bold">{error}</h3>
                <p className="text-muted-foreground mt-2">Please try again later or contact support.</p>
            </div>
        );
    }

    return (
        <div className="space-y-8">
            <header className="flex justify-between items-end">
                <div>
                    <h1 className="text-4xl font-black tracking-tight">Weekly Routine</h1>
                    <p className="text-muted-foreground font-medium mt-1">Hello, Prof. {instructorName}</p>
                </div>
                <Badge variant="outline" className="px-4 py-1 h-fit bg-accent/50 border-accent text-accent-foreground font-bold uppercase tracking-widest text-[10px]">
                    Fall 2025 Semester
                </Badge>
            </header>

            <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
                {(['ST', 'MW', 'RA'] as const).map((pattern) => (
                    <Card key={pattern} className="border-border/50 bg-card/50 backdrop-blur-sm">
                        <CardHeader className="border-b border-border/50 bg-accent/5">
                            <CardTitle className="flex items-center gap-3 text-lg font-black uppercase tracking-widest">
                                <Calendar className="w-5 h-5 text-primary" />
                                {DAY_MAP[pattern]}
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="p-4 space-y-4">
                            {routine[pattern]?.length > 0 ? (
                                routine[pattern]
                                    .sort((a, b) => a.timeslot_detail.start_time.localeCompare(b.timeslot_detail.start_time))
                                    .map((entry) => (
                                        <motion.div
                                            key={entry.id}
                                            whileHover={{ scale: 1.02, x: 5 }}
                                            className="p-4 rounded-xl bg-accent/30 border border-border/50 transition-all cursor-default group"
                                        >
                                            <div className="flex justify-between items-start mb-3">
                                                <div>
                                                    <h4 className="font-black text-foreground group-hover:text-primary transition-colors">
                                                        {entry.section_detail.course_detail.course_code}
                                                    </h4>
                                                    <p className="text-[10px] text-muted-foreground font-black uppercase tracking-wider">
                                                        Section {entry.section_detail.section_number}
                                                    </p>
                                                </div>
                                                <Badge className={cn(
                                                    "text-[9px] font-black uppercase tracking-tighter px-2",
                                                    entry.section_detail.course_detail.course_type === 'LAB' ? "bg-purple-500/10 text-purple-500 border-purple-500/20" : "bg-blue-500/10 text-blue-500 border-blue-500/20"
                                                )}>
                                                    {entry.section_detail.course_detail.course_type}
                                                </Badge>
                                            </div>

                                            <div className="space-y-2">
                                                <div className="flex items-center gap-2 text-xs font-bold text-foreground/80">
                                                    <Clock className="w-3 h-3 text-muted-foreground" />
                                                    {entry.timeslot_detail.start_time.substring(0, 5)} - {entry.timeslot_detail.end_time.substring(0, 5)}
                                                    <span className="text-[10px] text-muted-foreground ml-auto uppercase tracking-widest font-black">
                                                        {entry.timeslot_detail.code}
                                                    </span>
                                                </div>
                                                <div className="flex items-center gap-2 text-xs font-bold text-foreground/80">
                                                    <MapPin className="w-3 h-3 text-muted-foreground" />
                                                    {entry.room_detail.building} {entry.room_detail.room_number}
                                                </div>
                                                <div className="flex items-center gap-2 text-xs font-bold text-foreground/80">
                                                    <BookOpen className="w-3 h-3 text-muted-foreground" />
                                                    <span className="truncate">{entry.section_detail.course_detail.course_title}</span>
                                                </div>
                                            </div>
                                        </motion.div>
                                    ))
                            ) : (
                                <div className="py-12 flex flex-col items-center justify-center text-muted-foreground">
                                    <div className="w-12 h-12 rounded-full bg-accent/50 flex items-center justify-center mb-4">
                                        <Calendar className="w-6 h-6 opacity-20" />
                                    </div>
                                    <span className="text-xs font-black uppercase tracking-[0.2em]">No Classes Scheduled</span>
                                </div>
                            )}
                        </CardContent>
                    </Card>
                ))}
            </div>
        </div>
    );
}

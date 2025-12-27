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

// Day mapping - Friday to Thursday
const DAYS = ['F', 'S', 'T', 'M', 'W', 'R', 'A'] as const;
const DAY_NAMES: Record<string, string> = {
    'F': 'Friday',
    'S': 'Saturday',
    'T': 'Sunday',
    'M': 'Monday',
    'W': 'Wednesday',
    'R': 'Thursday',
    'A': 'Tuesday'
};

// Helper to check if a day pattern contains a specific day
const containsDay = (pattern: string, day: string): boolean => {
    return pattern.includes(day);
};

export default function InstructorRoutinePage() {
    const [scheduleEntries, setScheduleEntries] = useState<ScheduleEntry[]>([]);
    const [instructorName, setInstructorName] = useState('');
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState('');

    useEffect(() => {
        const fetchRoutine = async () => {
            try {
                const response = await api.get('instructor/routine/');
                // Flatten the routine object into a single array of entries
                const entries: ScheduleEntry[] = [];
                Object.values(response.data.routine).forEach((dayEntries: any) => {
                    entries.push(...dayEntries);
                });
                setScheduleEntries(entries);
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

    // Generate all time slots from 8:00 AM with 90-minute intervals
    const generateTimeSlots = () => {
        const slots: string[] = [];
        let currentTime = 8 * 60; // Start at 8:00 AM (in minutes)
        
        // Find the latest end time from schedule entries
        let latestTime = 18 * 60; // Default to 6:00 PM
        scheduleEntries.forEach(entry => {
            const [hours, minutes] = entry.timeslot_detail.end_time.split(':').map(Number);
            const endTime = hours * 60 + minutes;
            if (endTime > latestTime) {
                latestTime = endTime;
            }
        });
        
        // Generate 90-minute slots
        while (currentTime < latestTime) {
            const startHour = Math.floor(currentTime / 60);
            const startMin = currentTime % 60;
            const endTime = currentTime + 90;
            const endHour = Math.floor(endTime / 60);
            const endMin = endTime % 60;
            
            const startStr = `${String(startHour).padStart(2, '0')}:${String(startMin).padStart(2, '0')}:00`;
            const endStr = `${String(endHour).padStart(2, '0')}:${String(endMin).padStart(2, '0')}:00`;
            slots.push(`${startStr}-${endStr}`);
            
            currentTime += 100;
        }
        
        return slots;
    };

    const timeSlots = generateTimeSlots();

    // Function to check if entry overlaps with time slot
    const getEntryForDayAndTime = (day: string, timeSlot: string): ScheduleEntry | undefined => {
        const [slotStart, slotEnd] = timeSlot.split('-');
        
        return scheduleEntries.find(entry => {
            if (!containsDay(entry.timeslot_detail.day_pattern, day)) {
                return false;
            }
            
            const entryStart = entry.timeslot_detail.start_time;
            const entryEnd = entry.timeslot_detail.end_time;
            
            // Check if entry starts within or at this time slot
            return entryStart >= slotStart && entryStart < slotEnd;
        });
    };
    
    // Function to check if this cell should be hidden (part of a lab spanning multiple rows)
    const shouldSkipCell = (day: string, timeSlotIndex: number): boolean => {
        if (timeSlotIndex === 0) return false;
        
        const currentSlot = timeSlots[timeSlotIndex];
        const [currentStart] = currentSlot.split('-');
        
        // Check if any entry from previous slots is a lab that spans into this slot
        for (let i = 0; i < timeSlotIndex; i++) {
            const prevSlot = timeSlots[i];
            const entry = getEntryForDayAndTime(day, prevSlot);
            
            if (entry && entry.section_detail.course_detail.course_type === 'LAB') {
                const entryEnd = entry.timeslot_detail.end_time;
                // If lab ends after current slot starts, this cell should be skipped
                if (entryEnd > currentStart) {
                    return true;
                }
            }
        }
        
        return false;
    };

    const formatTime = (timeStr: string) => {
        if (!timeStr) return '';
        const [hours, minutes] = timeStr.split(':');
        let h = parseInt(hours);
        const ampm = h >= 12 ? 'PM' : 'AM';
        h = h % 12 || 12;
        return `${h}:${minutes} ${ampm}`;
    };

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
        <div className="space-y-6">
            <header className="flex justify-between items-end">
                <div>
                    <h1 className="text-4xl font-black tracking-tight">
                        Weekly <span className="text-premium">Routine</span>
                    </h1>
                </div>
                <Badge variant="outline" className="px-4 py-2 h-fit bg-premium/10 border-premium/30 text-premium font-bold uppercase tracking-widest text-[10px]">
                    Fall 2025 Semester
                </Badge>
            </header>

            {scheduleEntries.length === 0 ? (
                <Card className="border-border/50 bg-card/50">
                    <CardContent className="py-16 flex flex-col items-center justify-center text-muted-foreground">
                        <div className="w-16 h-16 rounded-full bg-accent/50 flex items-center justify-center mb-4">
                            <Calendar className="w-8 h-8 opacity-20" />
                        </div>
                        <h3 className="text-xl font-bold mb-2">No Classes Scheduled</h3>
                        <p className="text-sm">Your routine is empty for this semester.</p>
                    </CardContent>
                </Card>
            ) : (
                <Card className="border-border/40 bg-card/30 backdrop-blur-md overflow-hidden">
                    <div className="overflow-x-auto">
                        <div className="min-w-max">
                            {/* Header Row - Days */}
                            <div className="grid grid-cols-8 border-b-2 border-border/60 bg-muted/50 sticky top-0 z-10">
                                <div className="p-4 font-black text-[10px] uppercase tracking-[0.2em] text-muted-foreground border-r border-border/40 bg-muted/80">
                                    Time
                                </div>
                                {DAYS.map(day => (
                                    <div key={day} className="p-4 text-center border-r border-border/40 last:border-r-0">
                                        <div className="font-black text-sm text-foreground">{DAY_NAMES[day]}</div>
                                        <div className="text-[9px] text-muted-foreground uppercase tracking-widest font-bold mt-0.5">
                                            {day === 'F' ? 'Week Start' : day === 'A' ? 'Week End' : ''}
                                        </div>
                                    </div>
                                ))}
                            </div>

                            {/* Time Slot Rows */}
                            {timeSlots.map((timeSlot, index) => {
                                const [startTime, endTime] = timeSlot.split('-');
                                return (
                                    <div key={timeSlot} className={cn(
                                        "grid grid-cols-8 border-b border-border/30",
                                        index % 2 === 0 ? "bg-background/50" : "bg-muted/20"
                                    )}>
                                        {/* Time Column */}
                                        <div className="p-3 border-r border-border/40 bg-muted/30">
                                            <div className="flex flex-col items-center justify-center h-full">
                                                <div className="flex items-center gap-1.5 text-xs font-black text-foreground">
                                                    <Clock className="w-3.5 h-3.5 text-primary" />
                                                    <span>{formatTime(startTime)}</span>
                                                </div>
                                                <div className="text-[10px] text-muted-foreground font-bold">to</div>
                                                <div className="text-xs font-black text-foreground">{formatTime(endTime)}</div>
                                            </div>
                                        </div>

                                        {/* Day Columns */}
                                        {DAYS.map(day => {
                                            // Skip this cell if it's part of a lab spanning multiple rows
                                            if (shouldSkipCell(day, index)) {
                                                return null;
                                            }
                                            
                                            const entry = getEntryForDayAndTime(day, timeSlot);
                                            const isLab = entry?.section_detail.course_detail.course_type === 'LAB';
                                            
                                            return (
                                                <div 
                                                    key={day} 
                                                    className={cn(
                                                        "p-2 border-r border-border/40 last:border-r-0 min-h-[120px]",
                                                        isLab && "row-span-2"
                                                    )}
                                                    style={isLab ? { gridRow: `span 2` } : undefined}
                                                >
                                                    {entry ? (
                                                        <motion.div
                                                            initial={{ opacity: 0, scale: 0.95 }}
                                                            animate={{ opacity: 1, scale: 1 }}
                                                            whileHover={{ scale: 1.02 }}
                                                            className={cn(
                                                                "h-full p-3 rounded-lg border-2 cursor-default transition-all",
                                                                isLab
                                                                    ? "bg-purple-500/10 border-purple-500/30 hover:bg-purple-500/20 hover:border-purple-500/50"
                                                                    : "bg-blue-500/10 border-blue-500/30 hover:bg-blue-500/20 hover:border-blue-500/50"
                                                            )}
                                                        >
                                                            <div className="flex flex-col h-full gap-2">
                                                                <div className="flex items-start justify-between gap-2">
                                                                    <h4 className="font-black text-sm text-foreground leading-tight">
                                                                        {entry.section_detail.course_detail.course_code}
                                                                    </h4>
                                                                    <Badge className={cn(
                                                                        "text-[8px] font-black uppercase px-1.5 py-0.5 h-5",
                                                                        isLab
                                                                            ? "bg-purple-500 text-white"
                                                                            : "bg-blue-500 text-white"
                                                                    )}>
                                                                        {entry.section_detail.course_detail.course_type}
                                                                    </Badge>
                                                                </div>
                                                                
                                                                <div className="text-[10px] font-bold text-muted-foreground uppercase tracking-wide">
                                                                    Section {entry.section_detail.section_number}
                                                                </div>

                                                                <div className="flex-1 flex flex-col justify-end gap-1.5">
                                                                    <div className="flex items-center gap-1.5 text-[10px] font-bold text-foreground/80">
                                                                        <Clock className="w-3 h-3 text-muted-foreground flex-shrink-0" />
                                                                        <span className="text-[9px]">
                                                                            {formatTime(entry.timeslot_detail.start_time)} - {formatTime(entry.timeslot_detail.end_time)}
                                                                        </span>
                                                                    </div>
                                                                    <div className="flex items-center gap-1.5 text-[10px] font-bold text-foreground/80">
                                                                        <MapPin className="w-3 h-3 text-muted-foreground flex-shrink-0" />
                                                                        <span className="truncate">
                                                                            {entry.room_detail.building}{entry.room_detail.room_number}
                                                                        </span>
                                                                    </div>
                                                                    <div className="text-[9px] text-muted-foreground font-black uppercase tracking-wider">
                                                                        {entry.timeslot_detail.code}
                                                                    </div>
                                                                </div>
                                                            </div>
                                                        </motion.div>
                                                    ) : (
                                                        <div className="h-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                                                            <div className="text-[10px] text-muted-foreground/30 font-bold">—</div>
                                                        </div>
                                                    )}
                                                </div>
                                            );
                                        })}
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                </Card>
            )}

            {/* Legend */}
            <div className="flex items-center justify-center gap-6 text-xs">
                <div className="flex items-center gap-2">
                    <div className="w-4 h-4 rounded bg-blue-500/20 border-2 border-blue-500/50"></div>
                    <span className="font-bold text-muted-foreground uppercase tracking-wide">Theory</span>
                </div>
                <div className="flex items-center gap-2">
                    <div className="w-4 h-4 rounded bg-purple-500/20 border-2 border-purple-500/50"></div>
                    <span className="font-bold text-muted-foreground uppercase tracking-wide">Laboratory</span>
                </div>
            </div>
        </div>
    );
}

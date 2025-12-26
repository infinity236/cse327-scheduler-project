'use client';

import React, { useState, useMemo, useEffect } from 'react';
import useSWR from 'swr';
import api from '@/lib/api';
import { motion, AnimatePresence } from 'framer-motion';
import {
    Plus,
    Calendar,
    Search,
    AlertTriangle,
    CheckCircle,
    X,
    User,
    MapPin,
    Clock,
    BookOpen,
    Trash2,
    Layers,
    Edit
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { EmptyState } from '@/components/empty-state';
import { DeleteConfirmModal } from '@/components/delete-confirm-modal';

const fetcher = (url: string) => api.get(url).then((res) => res.data);

const formatTime = (timeStr: string) => {
    if (!timeStr) return '';
    const [hours, minutes] = timeStr.split(':');
    let h = parseInt(hours);
    const m = minutes;
    const ampm = h >= 12 ? 'PM' : 'AM';
    h = h % 12 || 12;
    return `${h}:${m} ${ampm}`;
};

export default function SchedulesPage() {
    const [searchQuery, setSearchQuery] = useState('');
    const [page, setPage] = useState(0);
    const limit = 50;

    const { data: scheduleData, mutate, isLoading } = useSWR(`schedules/?limit=${limit}&offset=${page * limit}${searchQuery ? `&search=${searchQuery}` : ''}`, fetcher);
    const schedules = scheduleData?.results || [];
    const totalCount = scheduleData?.count || 0;

    const [courseDeptFilter, setCourseDeptFilter] = useState('all');
    const { data: courseData } = useSWR(`courses/?limit=500${courseDeptFilter !== 'all' ? `&department=${courseDeptFilter}` : ''}`, fetcher);
    const courses = courseData?.results || [];

    const { data: instructors } = useSWR('instructors/?limit=500', fetcher);
    const instructorsList = instructors?.results || [];

    const { data: rooms } = useSWR('rooms/?limit=500', fetcher);
    const roomsList = rooms?.results || [];

    const { data: timeslotData } = useSWR('timeslots/?limit=500', fetcher);
    const timeslots = timeslotData?.results || [];

    const { data: deptData } = useSWR('departments/?limit=500', fetcher);
    const departments = deptData?.results || [];

    const [isModalOpen, setIsModalOpen] = useState(false);
    const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
    const [editingId, setEditingId] = useState<number | null>(null);
    const [scheduleToDelete, setScheduleToDelete] = useState<any>(null);
    const [isDeleting, setIsDeleting] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [success, setSuccess] = useState(false);

    const [formData, setFormData] = useState({
        course_id: '',
        section_number: 1,
        instructor_id: '',
        room_id: '',
        timeslot_id: '',
        dept_id: 'all'
    });

    const availableInstructors = useMemo(() => {
        if (!instructorsList) return [];
        let filtered = [...instructorsList];
        if (formData.dept_id !== 'all') {
            filtered = filtered.filter((i: any) => i.department.toString() === formData.dept_id);
        }
        if (!formData.timeslot_id || !schedules) return filtered;
        const bookedInstructorIds = schedules
            .filter((s: any) => s.timeslot === parseInt(formData.timeslot_id) && s.id !== editingId)
            .map((s: any) => s.instructor);
        return filtered.filter((i: any) => !bookedInstructorIds.includes(i.id));
    }, [instructorsList, formData.timeslot_id, formData.dept_id, schedules, editingId]);

    const availableRooms = useMemo(() => {
        if (!roomsList || !schedules) return [];
        let filtered = [...roomsList];
        if (formData.course_id) {
            const course = courses?.find((c: any) => c.id === parseInt(formData.course_id));
            if (course) filtered = filtered.filter((r: any) => r.room_type === course.course_type);
        }
        if (formData.timeslot_id) {
            const bookedRoomIds = schedules
                .filter((s: any) => s.timeslot === parseInt(formData.timeslot_id) && s.id !== editingId)
                .map((s: any) => s.room);
            filtered = filtered.filter((r: any) => !bookedRoomIds.includes(r.id));
        }
        return filtered;
    }, [roomsList, formData.timeslot_id, formData.course_id, courses, schedules, editingId]);

    const availableTimeslots = useMemo(() => {
        if (!timeslots || !schedules) return [];
        let filtered = [...timeslots];
        if (formData.instructor_id) {
            const bookedSlotIds = schedules
                .filter((s: any) => s.instructor === parseInt(formData.instructor_id) && s.id !== editingId)
                .map((s: any) => s.timeslot);
            filtered = filtered.filter((t: any) => !bookedSlotIds.includes(t.id));
        }
        if (formData.room_id) {
            const bookedSlotIds = schedules
                .filter((s: any) => s.room === parseInt(formData.room_id) && s.id !== editingId)
                .map((s: any) => s.timeslot);
            filtered = filtered.filter((t: any) => !bookedSlotIds.includes(t.id));
        }
        return filtered;
    }, [timeslots, formData.instructor_id, formData.room_id, schedules, editingId]);

    const handleAddSchedule = async (e: React.FormEvent) => {
        e.preventDefault();
        setError(null);
        setSuccess(false);
        try {
            const sectionRes = await api.post('sections/', {
                course: parseInt(formData.course_id),
                section_number: formData.section_number
            });
            await api.post('schedules/', {
                section: sectionRes.data.id,
                instructor: parseInt(formData.instructor_id),
                room: parseInt(formData.room_id),
                timeslot: parseInt(formData.timeslot_id)
            });
            setSuccess(true);
            setTimeout(() => {
                setIsModalOpen(false);
                setSuccess(false);
                setFormData({ course_id: '', section_number: 1, instructor_id: '', room_id: '', timeslot_id: '', dept_id: 'all' });
                mutate();
            }, 1000);
        } catch (err: any) {
            setError(err.response?.data ? JSON.stringify(err.response.data) : "An unexpected error occurred.");
        }
    };

    const handleEdit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!editingId) return;
        setError(null);
        setSuccess(false);
        try {
            const currentSchedule = schedules.find((s: any) => s.id === editingId);
            await api.patch(`sections/${currentSchedule.section}/`, {
                course: parseInt(formData.course_id),
                section_number: formData.section_number
            });
            await api.patch(`schedules/${editingId}/`, {
                instructor: parseInt(formData.instructor_id),
                room: parseInt(formData.room_id),
                timeslot: parseInt(formData.timeslot_id)
            });
            setSuccess(true);
            setTimeout(() => {
                setIsModalOpen(false);
                setSuccess(false);
                setEditingId(null);
                setFormData({ course_id: '', section_number: 1, instructor_id: '', room_id: '', timeslot_id: '', dept_id: 'all' });
                mutate();
            }, 1000);
        } catch (err: any) {
            setError(err.response?.data ? JSON.stringify(err.response.data) : "An unexpected error occurred.");
        }
    };

    const startEdit = (item: any) => {
        setEditingId(item.id);
        setFormData({
            course_id: item.section_detail.course.toString(),
            section_number: item.section_detail.section_number,
            instructor_id: item.instructor.toString(),
            room_id: item.room.toString(),
            timeslot_id: item.timeslot.toString(),
            dept_id: item.instructor_detail.department.toString()
        });
        setIsModalOpen(true);
    };

    const handleDelete = async () => {
        if (!scheduleToDelete) return;
        setIsDeleting(true);
        try {
            // Deleting the section will cascade delete the schedule entry
            await api.delete(`sections/${scheduleToDelete.section_id}/`);
            setIsDeleteModalOpen(false);
            setScheduleToDelete(null);
            mutate();
        } catch (err) {
            // Fallback if section delete fails for some reason
            try {
                await api.delete(`schedules/${scheduleToDelete.id}/`);
                setIsDeleteModalOpen(false);
                setScheduleToDelete(null);
                mutate();
            } catch (err2) {
                console.error('Failed to delete schedule', err2);
            }
        } finally {
            setIsDeleting(false);
        }
    };

    const [viewMode, setViewMode] = useState<'list' | 'building'>('list');
    const [selectedBuilding, setSelectedBuilding] = useState('');
    const [selectedDayPattern, setSelectedDayPattern] = useState('ST');
    const [timeValue, setTimeValue] = useState(480); // Default to 8:00 AM (8 * 60)

    const buildings = useMemo(() => {
        const uniqueBuildings = new Set(roomsList?.map((r: any) => r.building));
        return Array.from(uniqueBuildings).sort();
    }, [roomsList]);

    useEffect(() => {
        if (buildings.length > 0 && !selectedBuilding) {
            setSelectedBuilding(buildings[0] as string);
        }
    }, [buildings, selectedBuilding]);

    const timeToMinutes = (timeStr: string) => {
        if (!timeStr) return 0;
        const [h, m] = timeStr.split(':').map(Number);
        return h * 60 + m;
    };

    const roomsByLevel = useMemo(() => {
        const filtered = roomsList?.filter((r: any) => r.building === selectedBuilding) || [];
        const levels: Record<string, any[]> = {};
        filtered.forEach((r: any) => {
            // Extract level (e.g., 3 from 307, or handle labels like B101)
            const level = /^\d/.test(r.room_number) ? r.room_number[0] : (r.room_number[0] === 'B' ? 'Basement' : 'Other');
            if (!levels[level]) levels[level] = [];
            levels[level].push(r);
        });
        // Sort levels: numeric descending, then others
        return Object.entries(levels).sort((a, b) => {
            if (!isNaN(Number(a[0])) && !isNaN(Number(b[0]))) return Number(b[0]) - Number(a[0]);
            return b[0].localeCompare(a[0]);
        });
    }, [roomsList, selectedBuilding]);

    const getRoomStatusAtTime = (roomId: number) => {
        return schedules?.find((s: any) =>
            s.room === roomId &&
            s.timeslot_detail.day_pattern === selectedDayPattern &&
            timeToMinutes(s.timeslot_detail.start_time) <= timeValue &&
            timeToMinutes(s.timeslot_detail.end_time) >= timeValue
        );
    };

    const formatMinutesToTime = (minutes: number) => {
        const h = Math.floor(minutes / 60);
        const m = minutes % 60;
        const ampm = h >= 12 ? 'PM' : 'AM';
        const displayH = h % 12 || 12;
        return `${displayH}:${m.toString().padStart(2, '0')} ${ampm}`;
    };

    return (
        <div className="space-y-6 pb-20 overflow-x-hidden">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-4xl font-black tracking-tight mb-2 text-foreground">
                        Master <span className="text-premium">Schedule</span>
                    </h1>
                    <div className="flex items-center gap-4 mt-2">
                        <div className="flex p-1 bg-muted/50 rounded-xl border border-border/20 backdrop-blur-sm">
                            <button
                                onClick={() => setViewMode('list')}
                                className={cn(
                                    "px-4 py-1.5 rounded-lg text-xs font-black uppercase tracking-widest transition-all",
                                    viewMode === 'list' ? "bg-background text-foreground shadow-lg" : "text-muted-foreground hover:text-foreground"
                                )}
                            >
                                Master List
                            </button>
                            <button
                                onClick={() => setViewMode('building')}
                                className={cn(
                                    "px-4 py-1.5 rounded-lg text-xs font-black uppercase tracking-widest transition-all",
                                    viewMode === 'building' ? "bg-background text-foreground shadow-lg" : "text-muted-foreground hover:text-foreground"
                                )}
                            >
                                Building View
                            </button>
                        </div>
                        <p className="text-muted-foreground font-medium text-sm border-l border-border/40 pl-4">Construct and manage the core academic timetable.</p>
                    </div>
                </div>
                <Button onClick={() => { setEditingId(null); setIsModalOpen(true); }} variant="premium" size="lg" className="gap-2">
                    <Plus className="w-5 h-5" />
                    Construct Class
                </Button>
            </div>

            {viewMode === 'list' ? (
                <Card className="border-border/40 bg-card/30 backdrop-blur-md overflow-hidden animate-in zoom-in-95 duration-300">
                    <CardHeader className="flex-row items-center justify-between space-y-0 border-b border-border/40 px-6 py-4">
                        <div className="flex gap-4 items-center w-full">
                            <div className="relative flex-1 max-w-sm">
                                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                                <Input
                                    placeholder="Search by course or instructor..."
                                    className="pl-9 h-11 bg-background/50 border-border/50 focus-visible:ring-primary/20"
                                    value={searchQuery}
                                    onChange={(e) => {
                                        setSearchQuery(e.target.value);
                                        setPage(0);
                                    }}
                                />
                            </div>
                        </div>
                    </CardHeader>
                    <CardContent className="p-0">
                        <Table>
                            <TableHeader className="bg-muted/30">
                                <TableRow className="border-border/40">
                                    <TableHead className="py-5 font-black uppercase tracking-widest text-[10px]">Course & Section</TableHead>
                                    <TableHead className="font-black uppercase tracking-widest text-[10px]">Instructor</TableHead>
                                    <TableHead className="font-black uppercase tracking-widest text-[10px]">Room</TableHead>
                                    <TableHead className="font-black uppercase tracking-widest text-[10px]">Timeslot</TableHead>
                                    <TableHead className="text-right font-black uppercase tracking-widest text-[10px]">Actions</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {isLoading ? (
                                    <TableRow>
                                        <TableCell colSpan={5} className="py-12 text-center text-muted-foreground">Loading Schedule...</TableCell>
                                    </TableRow>
                                ) : schedules?.map((item: any) => (
                                    <TableRow key={item.id} className="group hover:bg-muted/40 border-border/40 transition-colors">
                                        <TableCell>
                                            <div className="flex items-center gap-4 py-1">
                                                <div className="w-10 h-10 bg-blue-500/10 rounded-xl flex items-center justify-center border border-blue-500/10 group-hover:border-blue-500/30 transition-all">
                                                    <BookOpen className="w-5 h-5 text-blue-500" />
                                                </div>
                                                <div>
                                                    <p className="font-black text-foreground">{item.section_detail.course_detail.course_code}</p>
                                                    <p className="text-[10px] text-muted-foreground font-bold uppercase tracking-wider">Sec {item.section_detail.section_number} • {item.section_detail.course_detail.course_type}</p>
                                                </div>
                                            </div>
                                        </TableCell>
                                        <TableCell>
                                            <div className="flex items-center gap-2">
                                                <User className="w-4 h-4 text-muted-foreground" />
                                                <div>
                                                    <p className="font-bold text-foreground text-sm">{item.instructor_detail.name}</p>
                                                    <p className="text-[10px] font-black text-muted-foreground uppercase">{item.instructor_detail.department_detail.code}</p>
                                                </div>
                                            </div>
                                        </TableCell>
                                        <TableCell>
                                            <div className="flex items-center gap-2">
                                                <MapPin className="w-4 h-4 text-muted-foreground" />
                                                <span className="font-black text-foreground">{item.room_detail.building}{item.room_detail.room_number}</span>
                                                <span className="text-[9px] font-black bg-muted px-1.5 py-0.5 rounded text-muted-foreground uppercase">{item.room_detail.room_type}</span>
                                            </div>
                                        </TableCell>
                                        <TableCell>
                                            <div className="flex items-center gap-3">
                                                <div className="w-8 h-8 rounded-lg bg-orange-500/10 flex items-center justify-center">
                                                    <Clock className="w-4 h-4 text-orange-500" />
                                                </div>
                                                <div>
                                                    <p className="font-black text-orange-600 dark:text-orange-400 text-sm">{formatTime(item.timeslot_detail.start_time)} — {formatTime(item.timeslot_detail.end_time)}</p>
                                                    <p className="text-[10px] text-muted-foreground font-black uppercase tracking-widest">{item.timeslot_detail.day_pattern} ({item.timeslot_detail.code})</p>
                                                </div>
                                            </div>
                                        </TableCell>
                                        <TableCell className="text-right">
                                            <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-foreground" onClick={() => startEdit(item)}>
                                                <Edit className="w-4 h-4" />
                                            </Button>
                                            <Button
                                                variant="ghost"
                                                size="icon"
                                                className="opacity-0 group-hover:opacity-100 transition-opacity text-muted-foreground hover:text-red-500"
                                                onClick={() => {
                                                    setScheduleToDelete({ id: item.id, section_id: item.section, course_code: item.course_code });
                                                    setIsDeleteModalOpen(true);
                                                }}
                                            >
                                                <Trash2 className="w-4 h-4" />
                                            </Button>
                                        </TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                        {totalCount > limit && (
                            <div className="p-6 border-t border-border/40 flex items-center justify-between bg-muted/10">
                                <p className="text-xs text-muted-foreground font-bold">Showing {schedules.length} of {totalCount} classes</p>
                                <div className="flex gap-2">
                                    <Button variant="outline" size="sm" disabled={page === 0} onClick={() => setPage(page - 1)}>Previous</Button>
                                    <Button variant="outline" size="sm" disabled={totalCount <= (page + 1) * limit} onClick={() => setPage(page + 1)}>Next</Button>
                                </div>
                            </div>
                        )}
                    </CardContent>
                </Card>
            ) : (
                <div className="space-y-8 animate-in slide-in-from-bottom-4 duration-500">
                    <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-end bg-card/10 p-6 rounded-3xl border border-border/20 backdrop-blur-sm">
                        <div className="md:col-span-3 space-y-2">
                            <label className="text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground ml-1">Academic Building</label>
                            <Select value={selectedBuilding} onValueChange={setSelectedBuilding}>
                                <SelectTrigger className="h-12 bg-background/50 border-border/40 rounded-xl">
                                    <SelectValue placeholder="Select Building" />
                                </SelectTrigger>
                                <SelectContent>
                                    {buildings.map((b: any) => (
                                        <SelectItem key={b} value={b}>{b}</SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
                        <div className="md:col-span-3 space-y-2">
                            <label className="text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground ml-1">Day Pattern</label>
                            <Select value={selectedDayPattern} onValueChange={setSelectedDayPattern}>
                                <SelectTrigger className="h-12 bg-background/50 border-border/40 rounded-xl">
                                    <SelectValue placeholder="Select Days" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="ST">ST (Sun-Tue)</SelectItem>
                                    <SelectItem value="MW">MW (Mon-Wed)</SelectItem>
                                    <SelectItem value="RA">RA (Thu-Sat)</SelectItem>
                                    <SelectItem value="S">S (Sun)</SelectItem>
                                    <SelectItem value="M">M (Mon)</SelectItem>
                                    <SelectItem value="T">T (Tue)</SelectItem>
                                    <SelectItem value="W">W (Wed)</SelectItem>
                                    <SelectItem value="R">R (Thu)</SelectItem>
                                    <SelectItem value="F">F (Fri)</SelectItem>
                                    <SelectItem value="A">A (Sat)</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                        <div className="md:col-span-6 space-y-4">
                            <div className="flex items-center justify-between px-1">
                                <label className="text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground">Visual Time Slider</label>
                                <span className="text-sm font-black text-premium">{formatMinutesToTime(timeValue)}</span>
                            </div>
                            <input
                                type="range"
                                min={480}
                                max={1200}
                                step={1}
                                value={timeValue}
                                onChange={(e) => setTimeValue(parseInt(e.target.value))}
                                className="w-full h-2 bg-muted/50 rounded-lg appearance-none cursor-pointer accent-premium"
                            />
                            <div className="flex justify-between px-1 text-[8px] font-black text-muted-foreground tracking-tighter uppercase">
                                <span>08:00 AM</span>
                                <span>12:00 PM</span>
                                <span>04:00 PM</span>
                                <span>08:00 PM</span>
                            </div>
                        </div>
                    </div>

                    <div className="space-y-12">
                        {roomsByLevel.map(([level, rooms]) => (
                            <div key={level} className="space-y-4">
                                <div className="flex items-center gap-4">
                                    <div className="h-px flex-1 bg-gradient-to-r from-transparent via-border/40 to-transparent" />
                                    <h3 className="text-[10px] font-black uppercase tracking-[0.3em] text-muted-foreground flex items-center gap-2">
                                        <Layers className="w-3 h-3 text-secondary" />
                                        Level {level}
                                    </h3>
                                    <div className="h-px flex-1 bg-gradient-to-r from-transparent via-border/40 to-transparent" />
                                </div>
                                <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
                                    {rooms.sort((a, b) => a.room_number.localeCompare(b.room_number)).map((room: any) => {
                                        const session = getRoomStatusAtTime(room.id);
                                        return (
                                            <motion.div
                                                key={room.id}
                                                whileHover={{ y: -4 }}
                                                className={cn(
                                                    "relative p-4 rounded-2xl border transition-all duration-300 overflow-hidden",
                                                    session
                                                        ? "bg-blue-500/10 border-blue-500/30 ring-1 ring-blue-500/10"
                                                        : "bg-muted/80 border-border/20 opacity-40 grayscale-[0.5]"
                                                )}
                                            >
                                                <div className="relative z-10">
                                                    <div className="flex items-center justify-between mb-2">
                                                        <span className="text-xs font-black tracking-widest text-muted-foreground">{room.room_number}</span>
                                                        <span className="text-[8px] px-1.5 py-0.5 rounded-full bg-muted border border-border/40 font-black uppercase">{room.room_type}</span>
                                                    </div>
                                                    {session ? (
                                                        <div className="space-y-1 animate-in fade-in zoom-in-95 duration-300">
                                                            <p className="text-[11px] font-black text-foreground truncate">{session.section_detail.course_detail.course_code}</p>
                                                            <div className="flex items-center justify-between">
                                                                <p className="text-[9px] font-bold text-blue-600 dark:text-blue-400 uppercase tracking-widest">Sec {session.section_detail.section_number}</p>
                                                                <p className="text-[9px] font-black text-muted-foreground px-1 bg-background/50 rounded">{session.instructor_detail.initial || '??'}</p>
                                                            </div>
                                                        </div>
                                                    ) : (
                                                        <div className="py-4 text-center">
                                                            <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">Vacant</p>
                                                        </div>
                                                    )}
                                                </div>
                                                {session && (
                                                    <div className="absolute top-0 right-0 w-12 h-12 bg-blue-500/10 rounded-full -mr-6 -mt-6 blur-xl" />
                                                )}
                                            </motion.div>
                                        );
                                    })}
                                </div>
                            </div>
                        ))}
                        {roomsByLevel.length === 0 && (
                            <div className="py-24 text-center">
                                <MapPin className="w-12 h-12 text-muted mx-auto mb-6" />
                                <p className="text-muted-foreground font-black uppercase tracking-widest text-xs">No rooms found for this building.</p>
                            </div>
                        )}
                    </div>
                </div>
            )}

            <AnimatePresence>
                {isModalOpen && (
                    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                        <motion.div 
                            initial={{ opacity: 0 }} 
                            animate={{ opacity: 1 }} 
                            exit={{ opacity: 0 }} 
                            onClick={() => setIsModalOpen(false)} 
                            className="absolute inset-0 bg-background/80 backdrop-blur-xl" 
                        />
                        <motion.div 
                            initial={{ opacity: 0, scale: 0.98, y: 10 }} 
                            animate={{ opacity: 1, scale: 1, y: 0 }} 
                            exit={{ opacity: 0, scale: 0.98, y: 10 }} 
                            transition={{ duration: 0.2 }}
                            className="w-full max-w-3xl relative z-10"
                        >
                            <Card className="border-border/40 shadow-2xl glass overflow-hidden">
                                <CardHeader className="pb-6 border-b border-border/20 bg-muted/30">
                                    <div className="flex items-center justify-between">
                                        <div>
                                            <CardTitle className="text-3xl font-black tracking-tight text-foreground">
                                                {editingId ? 'Modify' : 'Construct'} <span className="text-premium">Class</span>
                                            </CardTitle>
                                            <CardDescription className="mt-1 font-bold text-muted-foreground uppercase text-[10px] tracking-widest">
                                                Constraint-aware scheduling engine
                                            </CardDescription>
                                        </div>
                                        <Button variant="ghost" size="icon" onClick={() => setIsModalOpen(false)} className="rounded-full h-10 w-10 hover:bg-background/50">
                                            <X className="w-6 h-6" />
                                        </Button>
                                    </div>
                                </CardHeader>
                                <CardContent className="p-0 max-h-[75vh] overflow-y-auto">
                                    <form onSubmit={editingId ? handleEdit : handleAddSchedule} className="p-8 space-y-8">
                                        {/* Step 1: Course Selection */}
                                        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                                            <div className="md:col-span-2 space-y-2">
                                                <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground ml-1">1. Select Course</label>
                                                <div className="relative group">
                                                    <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground group-focus-within:text-premium transition-colors" />
                                                    <Input
                                                        placeholder="Search by code or title..."
                                                        className="pl-11 h-14 rounded-2xl bg-muted/30 border-border/40 focus:bg-background transition-all font-bold"
                                                        value={formData.course_id ? courses.find((c: any) => c.id.toString() === formData.course_id)?.course_code || '' : searchQuery}
                                                        onChange={(e) => {
                                                            setSearchQuery(e.target.value);
                                                            if (formData.course_id) setFormData({ ...formData, course_id: '' });
                                                        }}
                                                    />
                                                    {searchQuery && !formData.course_id && (
                                                        <div className="absolute top-full left-0 right-0 mt-2 z-50 bg-background/95 backdrop-blur-md border border-border/40 rounded-2xl shadow-2xl overflow-hidden">
                                                            <div className="max-h-60 overflow-y-auto p-2">
                                                                {courses
                                                                    .filter((c: any) => 
                                                                        c.course_code.toLowerCase().includes(searchQuery.toLowerCase()) || 
                                                                        c.course_title.toLowerCase().includes(searchQuery.toLowerCase())
                                                                    )
                                                                    .slice(0, 10) // Performance optimization: limit DOM nodes
                                                                    .map((c: any) => (
                                                                    <button
                                                                        key={c.id}
                                                                        type="button"
                                                                        className="w-full p-3 text-left hover:bg-premium/10 rounded-xl flex items-center justify-between transition-colors group/item"
                                                                        onClick={() => {
                                                                            const existingSections = schedules.filter((s: any) => s.section_detail.course === c.id);
                                                                            const nextSec = existingSections.length > 0 
                                                                                ? Math.max(...existingSections.map((s: any) => s.section_detail.section_number)) + 1 
                                                                                : 1;
                                                                            
                                                                            setFormData({ ...formData, course_id: c.id.toString(), section_number: nextSec });
                                                                            setSearchQuery('');
                                                                        }}
                                                                    >
                                                                        <div>
                                                                            <p className="font-black text-sm group-hover/item:text-premium">{c.course_code}</p>
                                                                            <p className="text-[10px] text-muted-foreground font-bold uppercase">{c.course_title}</p>
                                                                        </div>
                                                                        <Badge variant="outline" className="text-[9px] font-black">{c.course_type}</Badge>
                                                                    </button>
                                                                ))}
                                                            </div>
                                                        </div>
                                                    )}
                                                </div>
                                            </div>
                                            <div className="space-y-2">
                                                <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground ml-1">Section</label>
                                                <div className="relative">
                                                    <Input 
                                                        type="number" 
                                                        readOnly
                                                        className="h-14 rounded-2xl bg-muted/50 border-border/40 font-black text-center text-lg focus:ring-0 cursor-default" 
                                                        value={formData.section_number} 
                                                    />
                                                    <div className="absolute -top-2 -right-2 bg-indigo-600 text-[8px] font-black text-white px-2 py-0.5 rounded-full shadow-lg uppercase tracking-tighter">Auto-filled</div>
                                                </div>
                                            </div>
                                        </div>

                                        {/* Step 2: Logistics */}
                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 p-6 bg-muted/20 rounded-[2rem] border border-border/20">
                                            <div className="space-y-2">
                                                <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground ml-1">2. Timeslot</label>
                                                <Select value={formData.timeslot_id} onValueChange={(v) => setFormData({ ...formData, timeslot_id: v, instructor_id: '', room_id: '' })}>
                                                    <SelectTrigger className="h-12 rounded-xl bg-background border-border/40 font-bold">
                                                        <SelectValue placeholder="Select Time & Days" />
                                                    </SelectTrigger>
                                                    <SelectContent>
                                                        {availableTimeslots?.map((t: any) => (
                                                            <SelectItem key={t.id} value={t.id.toString()} className="font-medium">
                                                                <span className="font-black mr-2">{t.code}</span> {formatTime(t.start_time)} - {formatTime(t.end_time)} ({t.day_pattern})
                                                            </SelectItem>
                                                        ))}
                                                    </SelectContent>
                                                </Select>
                                            </div>

                                            <div className="space-y-2">
                                                <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground ml-1">3. Room Allocation</label>
                                                <Select value={formData.room_id} onValueChange={(v) => setFormData({ ...formData, room_id: v })} disabled={!formData.timeslot_id}>
                                                    <SelectTrigger className="h-12 rounded-xl bg-background border-border/40 font-bold">
                                                        <SelectValue placeholder={formData.timeslot_id ? "Choose Room" : "Select Timeslot First"} />
                                                    </SelectTrigger>
                                                    <SelectContent>
                                                        {availableRooms?.map((r: any) => (
                                                            <SelectItem key={r.id} value={r.id.toString()}>
                                                                <div className="flex items-center justify-between w-full gap-4">
                                                                    <span className="font-black">{r.building}{r.room_number}</span>
                                                                    <Badge variant="secondary" className="text-[8px]">{r.room_type}</Badge>
                                                                </div>
                                                            </SelectItem>
                                                        ))}
                                                    </SelectContent>
                                                </Select>
                                            </div>

                                            <div className="md:col-span-2 space-y-2">
                                                <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground ml-1">4. Assign Instructor</label>
                                                <Select value={formData.instructor_id} onValueChange={(v) => setFormData({ ...formData, instructor_id: v })} disabled={!formData.timeslot_id}>
                                                    <SelectTrigger className="h-12 rounded-xl bg-background border-border/40 font-bold">
                                                        <SelectValue placeholder={formData.timeslot_id ? "Select Available Faculty" : "Select Timeslot First"} />
                                                    </SelectTrigger>
                                                    <SelectContent>
                                                        {availableInstructors?.map((i: any) => (
                                                            <SelectItem key={i.id} value={i.id.toString()}>
                                                                <span className="font-black">{i.name}</span> <span className="text-muted-foreground ml-2">({i.initial})</span>
                                                            </SelectItem>
                                                        ))}
                                                    </SelectContent>
                                                </Select>
                                            </div>
                                        </div>

                                        {error && (
                                            <div className="p-4 rounded-2xl bg-red-500/10 border border-red-500/20 flex gap-3 text-red-600 text-xs font-bold">
                                                <AlertTriangle className="w-4 h-4 shrink-0" />
                                                <span>{error}</span>
                                            </div>
                                        )}

                                        <div className="flex gap-4 pt-4">
                                            <Button type="button" variant="outline" className="flex-1 h-14 rounded-2xl font-black uppercase tracking-widest text-[10px]" onClick={() => setIsModalOpen(false)}>
                                                Cancel
                                            </Button>
                                            <Button 
                                                type="submit" 
                                                variant="premium" 
                                                className="flex-[2] h-14 rounded-2xl text-base font-black shadow-xl shadow-premium/20" 
                                                disabled={!formData.course_id || !formData.instructor_id || !formData.room_id || !formData.timeslot_id || success}
                                            >
                                                {success ? <CheckCircle className="w-6 h-6 animate-in zoom-in" /> : (editingId ? 'Update Schedule' : 'Commit to Schedule')}
                                            </Button>
                                        </div>
                                    </form>
                                </CardContent>
                            </Card>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>
            <DeleteConfirmModal 
                isOpen={isDeleteModalOpen}
                onClose={() => setIsDeleteModalOpen(false)}
                onConfirm={handleDelete}
                itemName={scheduleToDelete ? `${scheduleToDelete.course_code} Session` : ''}
                isLoading={isDeleting}
                description="This will remove the class session from the master schedule."
            />
            <DeleteConfirmModal 
                isOpen={isDeleteModalOpen}
                onClose={() => setIsDeleteModalOpen(false)}
                onConfirm={handleDelete}
                itemName={scheduleToDelete ? `${scheduleToDelete.course_code} Session` : ''}
                isLoading={isDeleting}
                description="This will remove the class session from the master schedule."
            />
        </div>
    );
}

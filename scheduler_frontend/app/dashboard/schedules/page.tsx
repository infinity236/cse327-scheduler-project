'use client';

import React, { useState, useMemo } from 'react';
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
    const [editingId, setEditingId] = useState<number | null>(null);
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

    const handleDelete = async (id: number) => {
        if (confirm('Remove this class from the schedule?')) {
            await api.delete(`schedules/${id}/`);
            mutate();
        }
    };

    return (
        <div className="space-y-6 pb-20 overflow-x-hidden">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-4xl font-black tracking-tight mb-2 text-foreground">
                        Master <span className="text-premium">Schedule</span>
                    </h1>
                    <p className="text-muted-foreground font-medium">Construct and manage the core academic timetable.</p>
                </div>
                <Button onClick={() => { setEditingId(null); setIsModalOpen(true); }} variant="premium" size="lg" className="gap-2">
                    <Plus className="w-5 h-5" />
                    Construct Class
                </Button>
            </div>

            <Card className="border-border/40 bg-card/30 backdrop-blur-md overflow-hidden">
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
                                            onClick={() => handleDelete(item.id)}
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

            <AnimatePresence>
                {isModalOpen && (
                    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setIsModalOpen(false)} className="absolute inset-0 bg-background/80 backdrop-blur-md" />
                        <motion.div initial={{ opacity: 0, scale: 0.9, y: 30 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.9, y: 30 }} className="w-full max-w-2xl relative z-10">
                            <Card className="border-border/40 shadow-2xl glass overscroll-contain">
                                <CardHeader className="pb-8 border-b border-border/20">
                                    <div className="flex items-center justify-between">
                                        <div>
                                            <CardTitle className="text-3xl font-black tracking-tight text-foreground">{editingId ? 'Edit Class' : 'Construct Class'}</CardTitle>
                                            <CardDescription className="mt-1 font-medium text-muted-foreground">Validating constraints & availability dynamically.</CardDescription>
                                        </div>
                                        <Button variant="ghost" size="icon" onClick={() => setIsModalOpen(false)} className="rounded-full h-10 w-10 hover:bg-muted"><X className="w-6 h-6" /></Button>
                                    </div>
                                </CardHeader>
                                <CardContent className="pt-8 overflow-y-auto max-h-[70vh]">
                                    <form onSubmit={editingId ? handleEdit : handleAddSchedule} className="space-y-8">
                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                                            <div className="space-y-4">
                                                <div className="space-y-2">
                                                    <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground ml-1">Academic Department</label>
                                                    <Select value={courseDeptFilter} onValueChange={(v) => {
                                                        setCourseDeptFilter(v);
                                                        setFormData({ ...formData, course_id: '' });
                                                    }}>
                                                        <SelectTrigger className="h-11 rounded-xl bg-muted/50 border-border/50">
                                                            <SelectValue placeholder="All Departments" />
                                                        </SelectTrigger>
                                                        <SelectContent>
                                                            <SelectItem value="all">All Departments</SelectItem>
                                                            {departments.map((d: any) => (
                                                                <SelectItem key={d.id} value={d.id.toString()}>{d.name} ({d.code})</SelectItem>
                                                            ))}
                                                        </SelectContent>
                                                    </Select>
                                                </div>

                                                <div className="space-y-2 relative">
                                                    <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground ml-1 block">Select Course</label>
                                                    <div className="relative group/search">
                                                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground z-10 group-focus-within/search:text-primary transition-colors" />
                                                        <Input
                                                            placeholder="Type code or title..."
                                                            className="pl-9 h-12 rounded-xl bg-muted/50 border-border/50 focus:bg-background transition-all"
                                                            value={formData.course_id ? courses.find((c: any) => c.id.toString() === formData.course_id)?.course_code || '' : searchQuery}
                                                            onChange={(e) => {
                                                                setSearchQuery(e.target.value);
                                                                if (formData.course_id) setFormData({ ...formData, course_id: '' });
                                                            }}
                                                        />
                                                        {searchQuery && !formData.course_id && (
                                                            <div className="absolute top-full left-0 right-0 mt-1 z-50 bg-background border border-border/60 rounded-xl shadow-2xl overflow-hidden animate-in fade-in slide-in-from-top-1">
                                                                <div className="max-h-48 overflow-y-auto">
                                                                    {courses.filter((c: any) =>
                                                                        c.course_code.toLowerCase().includes(searchQuery.toLowerCase()) ||
                                                                        c.course_title.toLowerCase().includes(searchQuery.toLowerCase())
                                                                    ).slice(0, 10).map((c: any) => (
                                                                        <button
                                                                            key={c.id}
                                                                            type="button"
                                                                            className="w-full px-4 py-3 text-left hover:bg-primary/5 flex items-center justify-between border-b border-border/20 last:border-0 transition-colors"
                                                                            onClick={() => {
                                                                                setFormData({ ...formData, course_id: c.id.toString(), room_id: '' });
                                                                                setSearchQuery('');
                                                                            }}
                                                                        >
                                                                            <div>
                                                                                <p className="font-black text-xs text-foreground">{c.course_code}</p>
                                                                                <p className="text-[10px] text-muted-foreground font-medium truncate max-w-37.5">{c.course_title}</p>
                                                                            </div>
                                                                            <span className={cn(
                                                                                "px-2 py-0.5 rounded-full text-[8px] font-black uppercase tracking-tighter border",
                                                                                c.course_type === 'LAB' ? "bg-purple-500/10 text-purple-600 border-purple-500/20" : "bg-blue-500/10 text-blue-600 border-blue-500/20"
                                                                            )}>{c.course_type}</span>
                                                                        </button>
                                                                    ))}
                                                                </div>
                                                            </div>
                                                        )}
                                                    </div>
                                                </div>
                                            </div>
                                            <div className="space-y-2">
                                                <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground ml-1">Section No.</label>
                                                <Input type="number" min="1" required className="h-12 rounded-xl font-black bg-muted/50 border-border/50" value={formData.section_number} onChange={(e) => setFormData({ ...formData, section_number: parseInt(e.target.value) })} />
                                            </div>
                                        </div>

                                        <div className="space-y-6 bg-muted/20 p-6 rounded-3xl border border-border/40">
                                            <div className="space-y-2">
                                                <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground ml-1 flex items-center gap-2">
                                                    <Layers className="w-3 h-3" />
                                                    Filter Instructor by Department
                                                </label>
                                                <Select value={formData.dept_id} onValueChange={(v) => setFormData({ ...formData, dept_id: v, instructor_id: '' })}>
                                                    <SelectTrigger className="h-12 rounded-xl bg-background border-border/50">
                                                        <SelectValue placeholder="All Departments" />
                                                    </SelectTrigger>
                                                    <SelectContent>
                                                        <SelectItem value="all">All Departments</SelectItem>
                                                        {departments.map((d: any) => (
                                                            <SelectItem key={d.id} value={d.id.toString()}>{d.name} ({d.code})</SelectItem>
                                                        ))}
                                                    </SelectContent>
                                                </Select>
                                            </div>

                                            <div className="space-y-2">
                                                <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground ml-1">Lead Instructor</label>
                                                <Select value={formData.instructor_id} onValueChange={(v) => setFormData({ ...formData, instructor_id: v })}>
                                                    <SelectTrigger className="h-14 rounded-2xl bg-background border-border/50">
                                                        <SelectValue placeholder={formData.timeslot_id ? "Choose Available Instructor" : "Select Timeslot first to see available"} />
                                                    </SelectTrigger>
                                                    <SelectContent>
                                                        {availableInstructors?.map((i: any) => (
                                                            <SelectItem key={i.id} value={i.id.toString()}>{i.name} ({i.employee_id})</SelectItem>
                                                        ))}
                                                    </SelectContent>
                                                </Select>
                                            </div>
                                        </div>

                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                                            <div className="space-y-2">
                                                <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground ml-1">Room Allocation</label>
                                                <Select value={formData.room_id} onValueChange={(v) => setFormData({ ...formData, room_id: v })}>
                                                    <SelectTrigger className="h-14 rounded-2xl bg-muted/50 border-border/50">
                                                        <SelectValue placeholder="Select Available Room" />
                                                    </SelectTrigger>
                                                    <SelectContent>
                                                        {availableRooms?.map((r: any) => (
                                                            <SelectItem key={r.id} value={r.id.toString()} className="border-b border-border/40 last:border-0">
                                                                <div className="flex items-center justify-between w-full min-w-50 gap-4">
                                                                    <span className="font-bold">{r.building}{r.room_number}</span>
                                                                    <span className={cn("px-2 py-0.5 rounded-full text-[8px] font-black uppercase tracking-widest border shrink-0", r.room_type === 'LAB' ? "bg-purple-500/10 text-purple-600 border-purple-500/20" : "bg-blue-500/10 text-blue-600 border-blue-500/20")}>{r.room_type}</span>
                                                                </div>
                                                            </SelectItem>
                                                        ))}
                                                    </SelectContent>
                                                </Select>
                                            </div>
                                            <div className="space-y-2">
                                                <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground ml-1">Timeslot Code</label>
                                                <Select value={formData.timeslot_id} onValueChange={(v) => setFormData({ ...formData, timeslot_id: v })}>
                                                    <SelectTrigger className="h-14 rounded-2xl bg-muted/50 border-border/50">
                                                        <SelectValue placeholder="Select Available Slot" />
                                                    </SelectTrigger>
                                                    <SelectContent>
                                                        {availableTimeslots?.map((t: any) => (
                                                            <SelectItem key={t.id} value={t.id.toString()}>
                                                                <div className="flex items-center justify-between w-full min-w-50 gap-2">
                                                                    <span className="font-bold">{t.code}</span>
                                                                    <span>{formatTime(t.start_time)} - {formatTime(t.end_time)}</span>
                                                                </div>
                                                            </SelectItem>
                                                        ))}
                                                    </SelectContent>
                                                </Select>
                                            </div>
                                        </div>

                                        {error && (
                                            <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="p-5 rounded-2xl bg-red-500/10 border border-red-500/20 flex gap-4 text-red-600 dark:text-red-400 text-sm font-bold">
                                                <AlertTriangle className="w-5 h-5 shrink-0" />
                                                <span>{error}</span>
                                            </motion.div>
                                        )}

                                        {success && (
                                            <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="p-5 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 flex gap-4 text-emerald-600 dark:text-emerald-400 text-sm font-bold">
                                                <CheckCircle className="w-5 h-5 shrink-0" />
                                                <span>Constraint Validation Passed.</span>
                                            </motion.div>
                                        )}

                                        <Button type="submit" variant="premium" className="w-full py-6 text-lg tracking-tight" size="lg" disabled={!formData.course_id || !formData.instructor_id || !formData.room_id || !formData.timeslot_id}>
                                            {editingId ? 'Update Schedule' : 'Finalize & Commit Schedule'}
                                        </Button>
                                    </form>
                                </CardContent>
                            </Card>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>
        </div>
    );
}

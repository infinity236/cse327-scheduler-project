'use client';

import React, { useState } from 'react';
import api from '@/lib/api';
import { motion, AnimatePresence } from 'framer-motion';
import { Play, Save, RotateCcw, CheckCircle, AlertTriangle, Calendar, Layers, Users, Clock, Search } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { toast } from "sonner";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

export default function AutoSchedulePage() {
    const [isGenerating, setIsGenerating] = useState(false);
    const [generatedSchedule, setGeneratedSchedule] = useState<any[]>([]);
    const [stats, setStats] = useState<any>(null);
    const [isSaving, setIsSaving] = useState(false);

    // Resources for editing
    const [instructors, setInstructors] = useState<any[]>([]);
    const [rooms, setRooms] = useState<any[]>([]);
    const [timeslots, setTimeslots] = useState<any[]>([]);
    const [courses, setCourses] = useState<any[]>([]);

    // Selection filters
    const [selectedCourses, setSelectedCourses] = useState<number[]>([]);
    const [selectedRooms, setSelectedRooms] = useState<number[]>([]);

    // Search states
    const [courseSearch, setCourseSearch] = useState('');
    const [roomSearch, setRoomSearch] = useState('');

    React.useEffect(() => {
        const fetchResources = async () => {
            try {
                const [iRes, rRes, tRes, cRes] = await Promise.all([
                    api.get('instructors/?limit=1000'),
                    api.get('rooms/?limit=1000'),
                    api.get('timeslots/?limit=1000'),
                    api.get('courses/?limit=1000')
                ]);
                setInstructors(iRes.data.results);
                setRooms(rRes.data.results);
                setTimeslots(tRes.data.results);
                setCourses(cRes.data.results);

                // Select all by default
                setSelectedCourses(cRes.data.results.map((c: any) => c.id));
                setSelectedRooms(rRes.data.results.map((r: any) => r.id));
            } catch (e) {
                console.error("Failed to fetch resources for editing");
            }
        };
        fetchResources();
    }, []);

    const updateAssignment = (index: number, field: string, value: any) => {
        const newSchedule = [...generatedSchedule];
        newSchedule[index] = { ...newSchedule[index], [field]: value };
        // Determine label updates for UI consistency, though backend ID is what matters for save
        if (field === 'instructor_id') {
            const instr = instructors.find(i => i.id.toString() === value.toString());
            if (instr) newSchedule[index].instructor_name = instr.name || instr.initial;
        }
        if (field === 'room_id') {
            const room = rooms.find(r => r.id.toString() === value.toString());
            if (room) newSchedule[index].room_number = `${room.building} ${room.room_number}`;
        }
        if (field === 'timeslot_id') {
            const ts = timeslots.find(t => t.id.toString() === value.toString());
            if (ts) newSchedule[index].timeslot_code = ts.code;
        }
        setGeneratedSchedule(newSchedule);
    };

    const handleGenerate = async () => {
        if (selectedCourses.length === 0) {
            toast.error("Please select at least one course");
            return;
        }
        if (selectedRooms.length === 0) {
            toast.error("Please select at least one room");
            return;
        }

        setIsGenerating(true);
        setGeneratedSchedule([]);
        setStats(null);
        try {
            const res = await api.post('generate-schedule/', {
                course_ids: selectedCourses,
                room_ids: selectedRooms
            });
            if (res.data.success) {
                setGeneratedSchedule(res.data.schedule);
                setStats(res.data.stats);
                toast.success(res.data.message || "Schedule Generated");
            } else {
                toast.error(res.data.message || "Generation Failed");
            }
        } catch (error: any) {
            toast.error(error.response?.data?.message || "Failed to generate schedule");
        } finally {
            setIsGenerating(false);
        }
    };

    const handleSave = async () => {
        if (generatedSchedule.length === 0) return;
        setIsSaving(true);
        try {
            // Removed unused 'res'
            await api.post('commit-schedule/', {
                schedule: generatedSchedule
            });
            toast.success("Schedule Saved Successfully");
            setGeneratedSchedule([]); // Clear after save
            setStats(null);
        } catch (error: any) {
            toast.error("Save Failed: Could not save the schedule to database.");
        } finally {
            setIsSaving(false);
        }
    };

    return (
        <div className="space-y-6 animate-in fade-in duration-500">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-4xl font-black tracking-tight mb-2 text-foreground">
                        Automatic <span className="text-premium">Scheduler</span>
                    </h1>
                    <p className="text-muted-foreground font-medium">Generate conflict-free schedules</p>
                </div>
                <div className="flex gap-2">
                    {generatedSchedule.length > 0 && (
                        <>
                            <Button variant="outline" onClick={() => { setGeneratedSchedule([]); setStats(null); }} disabled={isSaving}>
                                <RotateCcw className="w-4 h-4 mr-2" />
                                Discard
                            </Button>
                            <Button variant="premium" onClick={handleSave} disabled={isSaving}>
                                {isSaving ? <span className="animate-spin mr-2">⏳</span> : <Save className="w-4 h-4 mr-2" />}
                                Commit Schedule
                            </Button>
                        </>
                    )}
                </div>
            </div>

            {/* Control Panel */}
            <Card className="border-border/40 bg-card/30 backdrop-blur-md">
                <CardHeader>
                    <CardTitle>Generator Control</CardTitle>
                    <CardDescription>Select which courses and rooms to include in the schedule, then run the generator.</CardDescription>
                </CardHeader>
                <CardContent>
                    {!isGenerating && generatedSchedule.length === 0 && (
                        <div className="space-y-6">
                            {/* Course Selection */}
                            <div className="space-y-3">
                                <div className="flex items-center justify-between">
                                    <label className="text-sm font-bold">Courses to Schedule</label>
                                    <div className="flex gap-2">
                                        <Button size="sm" variant="outline" onClick={() => {
                                            const filtered = courses.filter((course) =>
                                                course.course_code.toLowerCase().includes(courseSearch.toLowerCase()) ||
                                                course.course_name?.toLowerCase().includes(courseSearch.toLowerCase())
                                            );
                                            setSelectedCourses(filtered.map(c => c.id));
                                        }}>
                                            Select All
                                        </Button>
                                        <Button size="sm" variant="outline" onClick={() => setSelectedCourses([])}>
                                            Clear
                                        </Button>
                                    </div>
                                </div>
                                {/* Search Bar */}
                                <div className="relative">
                                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                                    <input
                                        type="text"
                                        placeholder="Search courses..."
                                        value={courseSearch}
                                        onChange={(e) => setCourseSearch(e.target.value)}
                                        className="w-full pl-9 pr-4 py-2 rounded-lg border border-border/40 bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary/50"
                                    />
                                </div>
                                <div className="max-h-48 overflow-y-auto p-4 border border-border/40 rounded-lg bg-muted/20 grid grid-cols-2 md:grid-cols-3 gap-2">
                                    {courses.filter((course) =>
                                        course.course_code.toLowerCase().includes(courseSearch.toLowerCase()) ||
                                        course.course_name?.toLowerCase().includes(courseSearch.toLowerCase())
                                    ).map((course) => (
                                        <label key={course.id} className="flex items-center gap-2 p-2 rounded hover:bg-accent/50 cursor-pointer">
                                            <input
                                                type="checkbox"
                                                checked={selectedCourses.includes(course.id)}
                                                onChange={(e) => {
                                                    if (e.target.checked) {
                                                        setSelectedCourses([...selectedCourses, course.id]);
                                                    } else {
                                                        setSelectedCourses(selectedCourses.filter(id => id !== course.id));
                                                    }
                                                }}
                                                className="rounded border-border"
                                            />
                                            <span className="text-sm font-medium">{course.course_code}</span>
                                        </label>
                                    ))}
                                </div>
                                <p className="text-xs text-muted-foreground">{selectedCourses.length} course(s) selected</p>
                            </div>

                            {/* Room Selection */}
                            <div className="space-y-3">
                                <div className="flex items-center justify-between">
                                    <label className="text-sm font-bold">Available Rooms</label>
                                    <div className="flex gap-2">
                                        <Button size="sm" variant="outline" onClick={() => {
                                            const filtered = rooms.filter((room) => {
                                                const displayText = `${room.building} ${room.room_number}`.toLowerCase();
                                                return displayText.includes(roomSearch.toLowerCase());
                                            });
                                            setSelectedRooms(filtered.map(r => r.id));
                                        }}>
                                            Select All
                                        </Button>
                                        <Button size="sm" variant="outline" onClick={() => setSelectedRooms([])}>
                                            Clear
                                        </Button>
                                    </div>
                                </div>
                                {/* Search Bar */}
                                <div className="relative">
                                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                                    <input
                                        type="text"
                                        placeholder="Search rooms..."
                                        value={roomSearch}
                                        onChange={(e) => setRoomSearch(e.target.value)}
                                        className="w-full pl-9 pr-4 py-2 rounded-lg border border-border/40 bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary/50"
                                    />
                                </div>
                                <div className="max-h-48 overflow-y-auto p-4 border border-border/40 rounded-lg bg-muted/20 grid grid-cols-2 md:grid-cols-3 gap-2">
                                    {rooms.filter((room) => {
                                        const displayText = `${room.building} ${room.room_number}`.toLowerCase();
                                        return displayText.includes(roomSearch.toLowerCase());
                                    }).map((room) => (
                                        <label key={room.id} className="flex items-center gap-2 p-2 rounded hover:bg-accent/50 cursor-pointer">
                                            <input
                                                type="checkbox"
                                                checked={selectedRooms.includes(room.id)}
                                                onChange={(e) => {
                                                    if (e.target.checked) {
                                                        setSelectedRooms([...selectedRooms, room.id]);
                                                    } else {
                                                        setSelectedRooms(selectedRooms.filter(id => id !== room.id));
                                                    }
                                                }}
                                                className="rounded border-border"
                                            />
                                            <span className="text-sm font-medium">{room.building} {room.room_number}</span>
                                        </label>
                                    ))}
                                </div>
                                <p className="text-xs text-muted-foreground">{selectedRooms.length} room(s) selected</p>
                            </div>

                            <div className="flex flex-col items-center justify-center pt-6 space-y-4 border-t border-border/40">
                                <div className="w-20 h-20 bg-premium/10 rounded-full flex items-center justify-center">
                                    <Calendar className="w-10 h-10 text-premium" />
                                </div>
                                <h3 className="text-xl font-bold">Ready to Schedule</h3>
                                <p className="text-muted-foreground text-center max-w-md">
                                    The algorithm will respect instructor availability, room capacities, and timeslot constraints.
                                </p>
                                <Button size="lg" variant="premium" onClick={handleGenerate} className="mt-4">
                                    <Play className="w-5 h-5 mr-2" />
                                    Run Auto-Scheduler
                                </Button>
                            </div>
                        </div>
                    )}

                    {isGenerating && (
                        <div className="flex flex-col items-center justify-center py-12 space-y-4">
                            <div className="animate-spin w-12 h-12 border-4 border-premium border-t-transparent rounded-full" />
                            <p className="font-medium text-muted-foreground animate-pulse">Solving constraints...</p>
                        </div>
                    )}

                    {generatedSchedule.length > 0 && stats && (
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
                            <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center gap-4">
                                <div className="p-2 bg-emerald-500/20 rounded-lg">
                                    <CheckCircle className="w-6 h-6 text-emerald-500" />
                                </div>
                                <div>
                                    <p className="text-xs font-bold text-muted-foreground uppercase tracking-wider">Assigned</p>
                                    <p className="text-2xl font-black text-foreground">{stats.total_assigned}</p>
                                </div>
                            </div>
                            <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center gap-4">
                                <div className="p-2 bg-amber-500/20 rounded-lg">
                                    <AlertTriangle className="w-6 h-6 text-amber-500" />
                                </div>
                                <div>
                                    <p className="text-xs font-bold text-muted-foreground uppercase tracking-wider">Unassigned</p>
                                    <p className="text-2xl font-black text-foreground">{stats.unassigned}</p>
                                </div>
                            </div>
                        </div>
                    )}
                </CardContent>
            </Card>

            {/* Results Table */}
            {generatedSchedule.length > 0 && (
                <Card className="border-border/40 bg-card/30 backdrop-blur-md">
                    <CardHeader className="border-b border-border/40">
                        <CardTitle>Generated Assignments</CardTitle>
                    </CardHeader>
                    <CardContent className="p-0">
                        <Table>
                            <TableHeader className="bg-muted/30">
                                <TableRow>
                                    <TableHead>Section Reference</TableHead>
                                    <TableHead>Instructor</TableHead>
                                    <TableHead>Room</TableHead>
                                    <TableHead>Timeslot</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {generatedSchedule.map((item, idx) => (
                                    <TableRow key={idx} className="group hover:bg-muted/40 transition-colors">
                                        <TableCell className="font-medium">
                                            {item.section_str}
                                        </TableCell>
                                        <TableCell>
                                            <Select
                                                value={item.instructor_id?.toString()}
                                                onValueChange={(val) => updateAssignment(idx, 'instructor_id', val)}
                                            >
                                                <SelectTrigger className="h-8 w-[180px] bg-transparent border-transparent hover:border-border focus:border-primary">
                                                    <div className="flex items-center gap-2">
                                                        <Users className="w-4 h-4 text-muted-foreground" />
                                                        <SelectValue>{item.instructor_name}</SelectValue>
                                                    </div>
                                                </SelectTrigger>
                                                <SelectContent>
                                                    {instructors.map((i) => (
                                                        <SelectItem key={i.id} value={i.id.toString()}>{i.name || i.initial} ({i.employee_id})</SelectItem>
                                                    ))}
                                                </SelectContent>
                                            </Select>
                                        </TableCell>
                                        <TableCell>
                                            <Select
                                                value={item.room_id?.toString()}
                                                onValueChange={(val) => updateAssignment(idx, 'room_id', val)}
                                            >
                                                <SelectTrigger className="h-8 w-[180px] bg-transparent border-transparent hover:border-border focus:border-primary">
                                                    <div className="flex items-center gap-2">
                                                        <Layers className="w-4 h-4 text-muted-foreground" />
                                                        <SelectValue>{item.room_number}</SelectValue>
                                                    </div>
                                                </SelectTrigger>
                                                <SelectContent>
                                                    {rooms.map((r) => (
                                                        <SelectItem key={r.id} value={r.id.toString()}>{r.room_number} ({r.building})</SelectItem>
                                                    ))}
                                                </SelectContent>
                                            </Select>
                                        </TableCell>
                                        <TableCell>
                                            <Select
                                                value={item.timeslot_id?.toString()}
                                                onValueChange={(val) => updateAssignment(idx, 'timeslot_id', val)}
                                            >
                                                <SelectTrigger className="h-8 w-[160px] bg-transparent border-transparent hover:border-border focus:border-primary">
                                                    <div className="flex items-center gap-2">
                                                        <Clock className="w-4 h-4 text-muted-foreground" />
                                                        <SelectValue><Badge variant="outline" className="mr-2">{item.timeslot_code}</Badge></SelectValue>
                                                    </div>
                                                </SelectTrigger>
                                                <SelectContent>
                                                    {timeslots.map((t) => (
                                                        <SelectItem key={t.id} value={t.id.toString()}>{t.code} ({t.day_pattern})</SelectItem>
                                                    ))}
                                                </SelectContent>
                                            </Select>
                                        </TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    </CardContent>
                </Card>
            )}
        </div>
    );
}

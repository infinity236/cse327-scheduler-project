'use client';

import React, { useState } from 'react';
import useSWR from 'swr';
import api from '@/lib/api';
import { motion, AnimatePresence } from 'framer-motion';
import { Plus, Search, Users, Trash2, Edit, X, Check, Layers } from 'lucide-react';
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

export default function InstructorsPage() {
    const [searchQuery, setSearchQuery] = useState('');
    const [page, setPage] = useState(0);
    const limit = 50;

    const { data, mutate, isLoading } = useSWR(`instructors/?limit=${limit}&offset=${page * limit}${searchQuery ? `&search=${searchQuery}` : ''}`, fetcher);
    const instructors = data?.results || [];
    const totalCount = data?.count || 0;

    const { data: deptData } = useSWR('departments/?limit=500', fetcher);
    const departments = deptData?.results || [];

    const { data: timeslotsData } = useSWR('timeslots/?limit=1000', fetcher);
    const timeslots = timeslotsData?.results || [];

    const { data: coursesData } = useSWR('courses/?limit=1000', fetcher);
    const courses = coursesData?.results || [];

    const [courseSearch, setCourseSearch] = useState('');
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
    const [editingInstructor, setEditingInstructor] = useState<any>(null);
    const [instructorToDelete, setInstructorToDelete] = useState<any>(null);
    const [isDeleting, setIsDeleting] = useState(false);
    const [formData, setFormData] = useState({
        name: '',
        employee_id: '',
        initial: '',
        email: '',
        department: '',
        expertise: [] as number[],
        preferred_timeslots: [] as number[],
        course_preferences_data: [] as any[]
    });

    const formatTime = (timeStr: string) => {
        if (!timeStr) return '';
        const [hours, minutes] = timeStr.split(':');
        let h = parseInt(hours);
        const ampm = h >= 12 ? 'PM' : 'AM';
        h = h % 12 || 12;
        return `${h}:${minutes} ${ampm}`;
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        try {
            if (editingInstructor) {
                await api.patch(`instructors/${editingInstructor.id}/`, formData);
            } else {
                await api.post('instructors/', formData);
            }
            setIsModalOpen(false);
            setEditingInstructor(null);
            setFormData({ name: '', employee_id: '', initial: '', email: '', department: '', expertise: [], preferred_timeslots: [], course_preferences_data: [] });
            mutate();
        } catch (error: any) {
            alert(error.response?.data ? JSON.stringify(error.response.data) : "Failed to save instructor");
        }
    };

    const handleEdit = (instructor: any) => {
        setEditingInstructor(instructor);
        setFormData({
            name: instructor.name || '',
            employee_id: instructor.employee_id,
            initial: instructor.initial || '',
            email: instructor.email || '',
            department: instructor.department?.toString() || '',
            expertise: instructor.expertise || [],
            preferred_timeslots: instructor.preferred_timeslots || [],
            course_preferences_data: instructor.course_preferences?.map((p: any) => ({ course_id: p.course, number_of_sections_to_take: p.number_of_sections_to_take })) || []
        });
        setIsModalOpen(true);
    };

    const toggleCourse = (courseId: number) => {
        setFormData(prev => {
            const isQualified = prev.expertise.includes(courseId);
            const isPreferred = prev.course_preferences_data.find(p => p.course_id === courseId);

            if (!isQualified) {
                // Not qualified -> Add to qualified
                return { ...prev, expertise: [...prev.expertise, courseId] };
            } else if (!isPreferred) {
                // Qualified but not preferred -> Add to preferred
                return {
                    ...prev,
                    course_preferences_data: [...prev.course_preferences_data, { course_id: courseId, number_of_sections_to_take: 1 }]
                };
            } else {
                // Qualified and Preferred -> Remove both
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

    const handleDelete = async () => {
        if (!instructorToDelete) return;
        setIsDeleting(true);
        try {
            await api.delete(`instructors/${instructorToDelete.id}/`);
            setIsDeleteModalOpen(false);
            setInstructorToDelete(null);
            mutate();
        } catch (error) {
            console.error('Failed to delete instructor', error);
        } finally {
            setIsDeleting(false);
        }
    };

    const filteredInstructors = instructors;

    return (
        <div className="space-y-6 animate-in fade-in duration-500">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-4xl font-black tracking-tight mb-2 text-foreground">
                        Academic <span className="text-premium">Instructors</span>
                    </h1>
                    <p className="text-muted-foreground font-medium">Manage faculty members and their departmental affiliations.</p>
                </div>
                <Button onClick={() => { setEditingInstructor(null); setFormData({ name: '', employee_id: '', initial: '', email: '', department: '', expertise: [], preferred_timeslots: [], course_preferences_data: [] }); setIsModalOpen(true); }} variant="premium" size="lg" className="gap-2">
                    <Plus className="w-5 h-5" />
                    Add Instructor
                </Button>
            </div>

            <Card className="border-border/40 bg-card/30 backdrop-blur-md">
                <CardHeader className="p-0 border-b border-border/40">
                    <div className="p-4">
                        <div className="relative">
                            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                            <Input
                                placeholder="Search instructors by name or ID..."
                                className="pl-11 h-12 bg-background/50 border-input focus-visible:ring-primary/20"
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
                                <TableHead className="py-5 font-black uppercase tracking-widest text-[10px]">Instructor</TableHead>
                                <TableHead className="font-black uppercase tracking-widest text-[10px]">Initial</TableHead>
                                <TableHead className="font-black uppercase tracking-widest text-[10px]">Employee ID</TableHead>
                                <TableHead className="font-black uppercase tracking-widest text-[10px]">Department</TableHead>
                                <TableHead className="font-black uppercase tracking-widest text-[10px]">Preferences</TableHead>
                                <TableHead className="text-right font-black uppercase tracking-widest text-[10px]">Actions</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {isLoading ? (
                                <TableRow>
                                    <TableCell colSpan={6} className="py-12 text-center text-muted-foreground">Loading...</TableCell>
                                </TableRow>
                            ) : filteredInstructors?.map((instructor: any) => (
                                <TableRow key={instructor.id} className="group hover:bg-muted/40 transition-colors border-border/40">
                                    <TableCell>
                                        <div className="flex items-center gap-4 py-1">
                                            <div className="w-10 h-10 rounded-xl bg-blue-500/10 flex items-center justify-center text-blue-500 font-black text-xs border border-blue-500/20 group-hover:scale-110 transition-transform">
                                                {instructor.initial || (instructor.name ? instructor.name.split(' ').filter((n: string) => n.length > 1).map((n: string) => n[0]).join('') : '??')}
                                            </div>
                                            <span className="font-bold text-foreground">{instructor.name}</span>
                                        </div>
                                    </TableCell>
                                    <TableCell className="font-black text-primary">{instructor.initial}</TableCell>
                                    <TableCell className="font-mono text-xs text-muted-foreground">{instructor.employee_id}</TableCell>
                                    <TableCell>
                                        <div className="flex items-center gap-2">
                                            <Layers className="w-3.5 h-3.5 text-muted-foreground" />
                                            <span className="px-3 py-1 rounded-full bg-muted border border-border text-[10px] font-black uppercase tracking-widest text-muted-foreground">
                                                {instructor.department_detail?.name || 'N/A'}
                                            </span>
                                        </div>
                                    </TableCell>
                                    <TableCell>
                                        <div className="flex flex-wrap gap-1 max-w-[200px]">
                                            {instructor.course_preferences?.map((p: any) => (
                                                <Badge key={p.id} variant="secondary" className="text-[8px] font-black uppercase">
                                                    {p.course_detail.course_code} ({p.number_of_sections_to_take})
                                                </Badge>
                                            ))}
                                            {instructor.preferred_timeslots_detail?.map((t: any) => (
                                                <Badge key={t.id} variant="outline" className="text-[8px] font-black uppercase border-orange-500/30 text-orange-600">
                                                    {t.code}
                                                </Badge>
                                            ))}
                                        </div>
                                    </TableCell>
                                    <TableCell className="text-right">
                                        <div className="flex items-center justify-end gap-2 px-4 opacity-0 group-hover:opacity-100 transition-all">
                                            <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-foreground" onClick={() => handleEdit(instructor)}><Edit className="w-4 h-4" /></Button>
                                            <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-red-500" onClick={() => {
                                                setInstructorToDelete(instructor);
                                                setIsDeleteModalOpen(true);
                                            }}><Trash2 className="w-4 h-4" /></Button>
                                        </div>
                                    </TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                    {totalCount > limit && (
                        <div className="p-4 border-t border-border/40 flex items-center justify-between bg-muted/10">
                            <p className="text-xs text-muted-foreground font-bold">Showing {instructors.length} of {totalCount} instructors</p>
                            <div className="flex gap-2">
                                <Button
                                    variant="outline"
                                    size="sm"
                                    disabled={page === 0}
                                    onClick={() => setPage(page - 1)}
                                >
                                    Previous
                                </Button>
                                <Button
                                    variant="outline"
                                    size="sm"
                                    disabled={totalCount <= (page + 1) * limit}
                                    onClick={() => setPage(page + 1)}
                                >
                                    Next
                                </Button>
                            </div>
                        </div>
                    )}
                    {!isLoading && filteredInstructors?.length === 0 && (
                        <EmptyState
                            icon={Users}
                            title="No instructors found matching your criteria"
                        />
                    )}
                </CardContent>
            </Card>

            <AnimatePresence>
                {isModalOpen && (
                    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setIsModalOpen(false)} className="absolute inset-0 bg-background/80 backdrop-blur-md" />
                        <motion.div initial={{ opacity: 0, scale: 0.95, y: 20 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.95, y: 20 }} className="w-full max-w-2xl relative z-10">
                            <Card className="glass shadow-2xl max-h-[90vh] overflow-y-auto">
                                <CardHeader className="border-b border-border/20 pb-6 sticky top-0 bg-background/50 backdrop-blur-md z-10">
                                    <div className="flex items-center justify-between">
                                        <CardTitle className="text-2xl font-black tracking-tight text-foreground">{editingInstructor ? 'Edit Profile' : 'New Instructor'}</CardTitle>
                                        <Button variant="ghost" size="icon" onClick={() => setIsModalOpen(false)} className="rounded-full"><X className="w-5 h-5" /></Button>
                                    </div>
                                </CardHeader>
                                <CardContent className="pt-6">
                                    <form onSubmit={handleSubmit} className="space-y-6">
                                        <div className="grid grid-cols-2 gap-4">
                                            <div className="space-y-2">
                                                <label className="text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground ml-1">Full Name</label>
                                                <Input required className="h-12 bg-muted/50" placeholder="e.g. Dr. Younus" value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} />
                                            </div>
                                            <div className="space-y-2">
                                                <label className="text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground ml-1">Initial</label>
                                                <Input required className="h-12 bg-muted/50" placeholder="e.g. YUN" value={formData.initial} onChange={(e) => setFormData({ ...formData, initial: e.target.value })} />
                                            </div>
                                        </div>
                                        <div className="grid grid-cols-2 gap-4">
                                            <div className="space-y-2">
                                                <label className="text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground ml-1">Employee ID</label>
                                                <Input required className="h-12 bg-muted/50" placeholder="e.g. 231142" value={formData.employee_id} onChange={(e) => setFormData({ ...formData, employee_id: e.target.value })} />
                                            </div>
                                            <div className="space-y-2">
                                                <label className="text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground ml-1">Work Email</label>
                                                <Input type="email" required className="h-12 bg-muted/50" placeholder="e.g. unus@northsouth.edu" value={formData.email} onChange={(e) => setFormData({ ...formData, email: e.target.value })} />
                                            </div>
                                        </div>
                                        <div className="space-y-2">
                                            <label className="text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground ml-1">Affiliated Department</label>
                                            <Select value={formData.department} onValueChange={(v) => setFormData({ ...formData, department: v })}>
                                                <SelectTrigger className="h-12 bg-muted/50">
                                                    <SelectValue placeholder="Select Department" />
                                                </SelectTrigger>
                                                <SelectContent>
                                                    {departments.map((d: any) => (
                                                        <SelectItem key={d.id} value={d.id.toString()}>{d.name} ({d.code})</SelectItem>
                                                    ))}
                                                </SelectContent>
                                            </Select>
                                        </div>

                                        <div className="space-y-4">
                                            <div className="flex items-center gap-2 border-b border-border/20 pb-2">
                                                <Check className="w-4 h-4 text-emerald-500" />
                                                <h4 className="text-xs font-black uppercase tracking-widest">Specialize & Preferences</h4>
                                            </div>

                                            <div className="space-y-3">
                                                <div className="flex items-center justify-between">
                                                    <label className="text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground ml-1">Qualified Courses & Sections Wanted</label>
                                                    <div className="relative w-48">
                                                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3 h-3 text-muted-foreground" />
                                                        <Input
                                                            placeholder="Search courses..."
                                                            className="h-8 pl-8 text-[10px] bg-muted/30"
                                                            value={courseSearch}
                                                            onChange={(e) => setCourseSearch(e.target.value)}
                                                        />
                                                    </div>
                                                </div>
                                                <div className="border border-border/40 rounded-xl bg-muted/50 p-4 max-h-[350px] overflow-y-auto space-y-2">
                                                    {courses.filter((c: any) =>
                                                        c.course_code.toLowerCase().includes(courseSearch.toLowerCase()) ||
                                                        c.course_title.toLowerCase().includes(courseSearch.toLowerCase())
                                                    ).map((course: any) => {
                                                        const isQualified = formData.expertise.includes(course.id);
                                                        const pref = formData.course_preferences_data.find(p => p.course_id === course.id);

                                                        return (
                                                            <div key={course.id} className={cn(
                                                                "p-3 rounded-lg border transition-all",
                                                                isQualified ? "bg-background border-primary/20 shadow-sm" : "bg-background/20 border-transparent opacity-60 hover:opacity-100"
                                                            )}>
                                                                <div className="flex items-center justify-between">
                                                                    <div className="flex items-center gap-3 flex-1 cursor-pointer" onClick={() => toggleCourse(course.id)}>
                                                                        <div className={cn(
                                                                            "w-4 h-4 rounded border flex items-center justify-center transition-colors",
                                                                            isQualified ? "bg-primary border-primary text-white" : "border-muted-foreground/30"
                                                                        )}>
                                                                            {isQualified && <Check className="w-3 h-3 stroke-[4]" />}
                                                                        </div>
                                                                        <div>
                                                                            <p className="text-sm font-bold leading-none">{course.course_code}</p>
                                                                            <p className="text-[9px] text-muted-foreground mt-1 uppercase font-bold tracking-tight">{course.course_title}</p>
                                                                        </div>
                                                                    </div>

                                                                    {isQualified && (
                                                                        <div className="flex items-center gap-3 animate-in fade-in slide-in-from-right-2">
                                                                            <Badge
                                                                                onClick={() => toggleCourse(course.id)} // This will handle the "isQualified && isPreferred" case
                                                                                className={cn(
                                                                                    "cursor-pointer text-[9px] transition-all px-2.5 py-0.5",
                                                                                    pref
                                                                                        ? "bg-emerald-500 hover:bg-emerald-600 text-white border-transparent"
                                                                                        : "bg-muted text-muted-foreground hover:bg-muted/80 border-border"
                                                                                )}
                                                                            >
                                                                                {pref ? "Preferred ⭐" : "Make Pref?"}
                                                                            </Badge>

                                                                            {pref && (
                                                                                <div className="flex items-center gap-2 border-l border-border/40 pl-3">
                                                                                    <span className="text-[9px] font-black text-muted-foreground uppercase">Cap:</span>
                                                                                    <Input
                                                                                        type="number"
                                                                                        min="1"
                                                                                        max="10"
                                                                                        className="h-6 w-12 text-[10px] font-black text-center p-0"
                                                                                    value={pref.number_of_sections_to_take}
                                                                                        onChange={(e) => updatePreferredSections(course.id, parseInt(e.target.value) || 1)}
                                                                                    />
                                                                                </div>
                                                                            )}
                                                                        </div>
                                                                    )}
                                                                </div>
                                                            </div>
                                                        );
                                                    })}
                                                </div>
                                            </div>

                                            <div className="space-y-3">
                                                <label className="text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground ml-1">Preferred Timeslots</label>
                                                <div className="border border-border/40 rounded-xl bg-muted/30 p-4 max-h-[250px] overflow-y-auto">
                                                    <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                                                        {timeslots.map((ts: any) => {
                                                            const isSelected = formData.preferred_timeslots.includes(ts.id);
                                                            return (
                                                                <div
                                                                    key={ts.id}
                                                                    onClick={() => {
                                                                        const newTS = isSelected
                                                                            ? formData.preferred_timeslots.filter(id => id !== ts.id)
                                                                            : [...formData.preferred_timeslots, ts.id];
                                                                        setFormData({ ...formData, preferred_timeslots: newTS });
                                                                    }}
                                                                    className={cn(
                                                                        "flex flex-col p-2.5 rounded-xl border cursor-pointer transition-all hover:scale-[1.02]",
                                                                        isSelected
                                                                            ? "bg-orange-500/10 border-orange-500/30 ring-1 ring-orange-500/20"
                                                                            : "bg-background/40 border-border/40 opacity-70 hover:opacity-100 hover:bg-background/60"
                                                                    )}
                                                                >
                                                                    <div className="flex items-center justify-between mb-1">
                                                                        <span className={cn("text-[10px] font-black uppercase tracking-tighter", isSelected ? "text-orange-600" : "text-muted-foreground")}>{ts.code}</span>
                                                                        {isSelected && <div className="w-1.5 h-1.5 rounded-full bg-orange-500 animate-pulse" />}
                                                                    </div>
                                                                    <p className="text-[9px] font-bold text-foreground">
                                                                        {formatTime(ts.start_time)} - {formatTime(ts.end_time)}
                                                                    </p>
                                                                    <p className="text-[7px] font-black text-muted-foreground uppercase tracking-[0.1em] mt-0.5">{ts.day_pattern}</p>
                                                                </div>
                                                            );
                                                        })}
                                                    </div>
                                                </div>
                                            </div>
                                        </div>

                                        <Button type="submit" variant="premium" className="w-full py-8 font-black tracking-widest text-sm uppercase shadow-xl hover:shadow-primary/20 transition-all">
                                            {editingInstructor ? 'Sync Profile Update' : 'Initialize Faculty Account'}
                                        </Button>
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
                itemName={instructorToDelete?.name || instructorToDelete?.initial}
                isLoading={isDeleting}
                description="This will delete the instructor profile and all their preferences and schedules."
            />
        </div>
    );
}

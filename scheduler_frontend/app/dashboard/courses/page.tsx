'use client';

import React, { useState } from 'react';
import useSWR from 'swr';
import api from '@/lib/api';
import { motion, AnimatePresence } from 'framer-motion';
import { Plus, Search, BookOpen, Trash2, Edit, X, Check, Layers } from 'lucide-react';
import { cn } from '@/lib/utils';
import { DeleteConfirmModal } from '@/components/delete-confirm-modal';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { EmptyState } from '@/components/empty-state';

const fetcher = (url: string) => api.get(url).then((res) => res.data);

export default function CoursesPage() {
    const [searchQuery, setSearchQuery] = useState('');
    const [page, setPage] = useState(0);
    const limit = 50;

    const { data, mutate, isLoading } = useSWR(`courses/?limit=${limit}&offset=${page * limit}${searchQuery ? `&search=${searchQuery}` : ''}`, fetcher);
    const courses = data?.results || [];
    const totalCount = data?.count || 0;

    const { data: deptData } = useSWR('departments/?limit=500', fetcher);
    const departments = deptData?.results || [];

    const [isModalOpen, setIsModalOpen] = useState(false);
    const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
    const [editingCourse, setEditingCourse] = useState<any>(null);
    const [courseToDelete, setCourseToDelete] = useState<any>(null);
    const [isDeleting, setIsDeleting] = useState(false);
    const [formData, setFormData] = useState({
        course_code: '',
        course_title: '',
        department: '',
        has_theory: true,
        has_lab: false,
        target_sections: 1
    });

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        try {
            const components = [];
            if (formData.has_theory) components.push('THEORY');
            if (formData.has_lab) components.push('LAB');

            if (components.length === 0) {
                alert("Please select at least one component (Theory or Lab)");
                return;
            }

            if (editingCourse) {
                await api.patch(`courses/${editingCourse.id}/`, {
                    course_code: formData.course_code,
                    course_title: formData.course_title,
                    course_type: formData.has_theory ? 'THEORY' : 'LAB',
                    department: parseInt(formData.department)
                });
            } else {
                for (const type of components) {
                    await api.post('courses/', {
                        course_code: type === 'LAB' ? `${formData.course_code}L` : formData.course_code,
                        course_title: formData.course_title,
                        course_type: type,
                        department: parseInt(formData.department),
                        target_sections: formData.target_sections
                    });
                }
            }

            setIsModalOpen(false);
            setEditingCourse(null);
            setFormData({ course_code: '', course_title: '', department: '', has_theory: true, has_lab: false, target_sections: 1 });
            mutate();
        } catch (error: any) {
            alert(error.response?.data ? JSON.stringify(error.response.data) : "Failed to save course");
        }
    };

    const handleEdit = (course: any) => {
        setEditingCourse(course);
        setFormData({
            course_code: course.course_code,
            course_title: course.course_title,
            department: course.department?.toString() || '',
            has_theory: course.course_type === 'THEORY',
            has_lab: course.course_type === 'LAB',
            target_sections: course.target_sections || 1
        });
        setIsModalOpen(true);
    };

    const handleDelete = async () => {
        if (!courseToDelete) return;
        setIsDeleting(true);
        try {
            await api.delete(`courses/${courseToDelete.id}/`);
            setIsDeleteModalOpen(false);
            setCourseToDelete(null);
            mutate();
        } catch (error) {
            console.error('Failed to delete course', error);
        } finally {
            setIsDeleting(false);
        }
    };

    const filteredCourses = courses;

    return (
        <div className="space-y-6 animate-in fade-in duration-500">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-4xl font-black tracking-tight mb-2 text-foreground">
                        Academic <span className="text-premium">Courses</span>
                    </h1>
                    <p className="text-muted-foreground font-medium">Manage course definitions and departmental associations.</p>
                </div>
                <Button onClick={() => { setEditingCourse(null); setFormData({ course_code: '', course_title: '', department: '', has_theory: true, has_lab: false, target_sections: 1 }); setIsModalOpen(true); }} variant="premium" size="lg" className="gap-2">
                    <Plus className="w-5 h-5" />
                    Add Course
                </Button>
            </div>

            <Card className="border-border/40 bg-card/30 backdrop-blur-md">
                <CardHeader className="p-0 border-b border-border/40">
                    <div className="p-4">
                        <div className="relative">
                            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                            <Input
                                placeholder="Search courses by code or title..."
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
                                <TableHead className="py-5 font-black uppercase tracking-widest text-[10px]">Course Code</TableHead>
                                <TableHead className="font-black uppercase tracking-widest text-[10px]">Title</TableHead>
                                <TableHead className="font-black uppercase tracking-widest text-[10px]">Department</TableHead>
                                <TableHead className="font-black uppercase tracking-widest text-[10px]">Type</TableHead>
                                <TableHead className="font-black uppercase tracking-widest text-[10px]">Sections</TableHead>
                                <TableHead className="text-right font-black uppercase tracking-widest text-[10px]">Actions</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {isLoading ? (
                                <TableRow>
                                    <TableCell colSpan={5} className="py-12 text-center text-muted-foreground">Loading...</TableCell>
                                </TableRow>
                            ) : filteredCourses?.map((course: any) => (
                                <TableRow key={course.id} className="group hover:bg-muted/40 transition-colors border-border/40">
                                    <TableCell>
                                        <span className="font-black text-blue-600 dark:text-blue-400 text-base">{course.course_code}</span>
                                    </TableCell>
                                    <TableCell className="font-bold text-foreground">{course.course_title}</TableCell>
                                    <TableCell>
                                        <div className="flex items-center gap-2">
                                            <Layers className="w-3.5 h-3.5 text-muted-foreground" />
                                            <span className="px-3 py-1 rounded-full bg-muted border border-border text-[10px] font-black uppercase tracking-widest text-muted-foreground">
                                                {course.department_detail?.name || course.department || 'N/A'}
                                            </span>
                                        </div>
                                    </TableCell>
                                    <TableCell>
                                        <span className={cn(
                                            "px-3 py-1 rounded-full text-[9px] font-black uppercase tracking-widest border",
                                            course.course_type === 'LAB'
                                                ? "bg-purple-500/10 text-purple-600 border-purple-500/20"
                                                : "bg-blue-500/10 text-blue-600 border-blue-500/20"
                                        )}>
                                            {course.course_type}
                                        </span>
                                    </TableCell>
                                    <TableCell>
                                        <div className="flex items-center gap-2">
                                            <div className="px-3 py-1 rounded-lg bg-premium/10 flex items-center justify-center border border-premium/20">
                                                <span className="text-[10px] font-black tracking-widest text-premium">
                                                    {course.sections_count || 0} / {course.target_sections || 1}
                                                </span>
                                            </div>
                                        </div>
                                    </TableCell>
                                    <TableCell className="text-right">
                                        <div className="flex items-center justify-end gap-2 opacity-0 group-hover:opacity-100 transition-all px-4">
                                            <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-foreground" onClick={() => handleEdit(course)}><Edit className="w-4 h-4" /></Button>
                                            <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-red-500" onClick={() => {
                                                setCourseToDelete(course);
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
                            <p className="text-xs text-muted-foreground font-bold">Showing {courses.length} of {totalCount} courses</p>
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
                    {!isLoading && filteredCourses?.length === 0 && (
                        <EmptyState
                            icon={BookOpen}
                            title="No courses found matching your search"
                        />
                    )}
                </CardContent>
            </Card>

            <AnimatePresence>
                {isModalOpen && (
                    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setIsModalOpen(false)} className="absolute inset-0 bg-background/80 backdrop-blur-md" />
                        <motion.div initial={{ opacity: 0, scale: 0.95, y: 20 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.95, y: 20 }} className="w-full max-w-md relative z-10">
                            <Card className="glass shadow-2xl overflow-hidden">
                                <CardHeader className="border-b border-border/20 pb-6">
                                    <div className="flex items-center justify-between">
                                        <CardTitle className="text-2xl font-black tracking-tight">{editingCourse ? 'Edit Course' : 'Add New Course'}</CardTitle>
                                        <Button variant="ghost" size="icon" onClick={() => setIsModalOpen(false)}><X className="w-5 h-5" /></Button>
                                    </div>
                                    <CardDescription>Consolidated creation flow for theory and laboratory components.</CardDescription>
                                </CardHeader>
                                <CardContent className="pt-6">
                                    <form onSubmit={handleSubmit} className="space-y-6">
                                        <div className="space-y-2">
                                            <label className="text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground ml-1">Offering Department</label>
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

                                        <div className="grid grid-cols-1 gap-6">
                                            <div className="space-y-2">
                                                <label className="text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground ml-1">Base Course Code</label>
                                                <Input required placeholder="e.g. CSE327" className="h-12 bg-muted/50" value={formData.course_code} onChange={(e) => setFormData({ ...formData, course_code: e.target.value })} />
                                            </div>
                                            <div className="space-y-2">
                                                <label className="text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground ml-1">Course Title</label>
                                                <Input required placeholder="e.g. Software Engineering" className="h-12 bg-muted/50" value={formData.course_title} onChange={(e) => setFormData({ ...formData, course_title: e.target.value })} />
                                            </div>
                                            <div className="space-y-2">
                                                <label className="text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground ml-1">Target Sections</label>
                                                <Input type="number" min="1" required className="h-12 bg-muted/50" value={formData.target_sections} onChange={(e) => setFormData({ ...formData, target_sections: parseInt(e.target.value) || 1 })} />
                                            </div>
                                        </div>

                                        <div className="p-4 rounded-2xl bg-primary/5 border border-primary/10 space-y-4">
                                            <label className="text-[10px] font-black uppercase tracking-[0.3em] text-primary/60 ml-1">Included Component</label>
                                            <div className="grid grid-cols-2 gap-4">
                                                <button
                                                    type="button"
                                                    onClick={() => setFormData({ ...formData, has_theory: true, has_lab: false })}
                                                    className={cn(
                                                        "flex items-center justify-center gap-2 p-4 rounded-xl border-2 transition-all font-bold text-sm",
                                                        formData.has_theory ? "bg-primary text-primary-foreground border-primary" : "bg-background text-muted-foreground border-border/50"
                                                    )}
                                                >
                                                    {formData.has_theory && <Check className="w-4 h-4" />} Theory
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => setFormData({ ...formData, has_theory: false, has_lab: true })}
                                                    className={cn(
                                                        "flex items-center justify-center gap-2 p-4 rounded-xl border-2 transition-all font-bold text-sm",
                                                        formData.has_lab ? "bg-primary text-primary-foreground border-primary" : "bg-background text-muted-foreground border-border/50"
                                                    )}
                                                >
                                                    {formData.has_lab && <Check className="w-4 h-4" />} Laboratory
                                                </button>
                                            </div>
                                            {editingCourse && (
                                                <p className="text-[9px] text-muted-foreground text-center font-medium mt-2">
                                                    Note: Changing the type during edit will only affect this specific entity.
                                                </p>
                                            )}
                                        </div>

                                        <Button type="submit" variant="premium" className="w-full py-7 font-black tracking-tight" size="lg">
                                            {editingCourse ? 'Update Course Component' : 'Generate Course Entities'}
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
                itemName={courseToDelete ? `${courseToDelete.course_code}: ${courseToDelete.course_title}` : ''}
                isLoading={isDeleting}
                description="This will delete the course component and all associated sections and schedules."
            />
        </div>
    );
}

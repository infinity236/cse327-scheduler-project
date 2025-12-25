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

    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingInstructor, setEditingInstructor] = useState<any>(null);
    const [formData, setFormData] = useState({ name: '', employee_id: '', department: '' });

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
            setFormData({ name: '', employee_id: '', department: '' });
            mutate();
        } catch (error: any) {
            alert(error.response?.data ? JSON.stringify(error.response.data) : "Failed to save instructor");
        }
    };

    const handleEdit = (instructor: any) => {
        setEditingInstructor(instructor);
        setFormData({
            name: instructor.name,
            employee_id: instructor.employee_id,
            department: instructor.department?.toString() || ''
        });
        setIsModalOpen(true);
    };

    const handleDelete = async (id: number) => {
        if (confirm('Are you sure you want to delete this instructor?')) {
            try {
                await api.delete(`instructors/${id}/`);
                mutate();
            } catch (error) {
                console.error('Failed to delete instructor', error);
            }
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
                <Button onClick={() => { setEditingInstructor(null); setFormData({ name: '', employee_id: '', department: '' }); setIsModalOpen(true); }} variant="premium" size="lg" className="gap-2">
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
                                <TableHead className="font-black uppercase tracking-widest text-[10px]">Employee ID</TableHead>
                                <TableHead className="font-black uppercase tracking-widest text-[10px]">Department</TableHead>
                                <TableHead className="text-right font-black uppercase tracking-widest text-[10px]">Actions</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {isLoading ? (
                                <TableRow>
                                    <TableCell colSpan={4} className="py-12 text-center text-muted-foreground">Loading...</TableCell>
                                </TableRow>
                            ) : filteredInstructors?.map((instructor: any) => (
                                <TableRow key={instructor.id} className="group hover:bg-muted/40 transition-colors border-border/40">
                                    <TableCell>
                                        <div className="flex items-center gap-4 py-1">
                                            <div className="w-10 h-10 rounded-xl bg-blue-500/10 flex items-center justify-center text-blue-500 font-black text-xs border border-blue-500/20 group-hover:scale-110 transition-transform">
                                                {instructor.name ? instructor.name.split(' ').filter((n: string) => n.length > 1).map((n: string) => n[0]).join('') : '??'}
                                            </div>
                                            <span className="font-bold text-foreground">{instructor.name}</span>
                                        </div>
                                    </TableCell>
                                    <TableCell className="font-mono text-xs text-muted-foreground">{instructor.employee_id}</TableCell>
                                    <TableCell>
                                        <div className="flex items-center gap-2">
                                            <Layers className="w-3.5 h-3.5 text-muted-foreground" />
                                            <span className="px-3 py-1 rounded-full bg-muted border border-border text-[10px] font-black uppercase tracking-widest text-muted-foreground">
                                                {instructor.department_detail?.name || 'N/A'}
                                            </span>
                                        </div>
                                    </TableCell>
                                    <TableCell className="text-right">
                                        <div className="flex items-center justify-end gap-2 px-4 opacity-0 group-hover:opacity-100 transition-all">
                                            <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-foreground" onClick={() => handleEdit(instructor)}><Edit className="w-4 h-4" /></Button>
                                            <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-red-500" onClick={() => handleDelete(instructor.id)}><Trash2 className="w-4 h-4" /></Button>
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
                        <div className="py-24 text-center">
                            <Users className="w-12 h-12 text-muted mx-auto mb-6" />
                            <p className="text-muted-foreground font-bold uppercase tracking-widest text-xs">No instructors found matching your criteria.</p>
                        </div>
                    )}
                </CardContent>
            </Card>

            <AnimatePresence>
                {isModalOpen && (
                    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setIsModalOpen(false)} className="absolute inset-0 bg-background/80 backdrop-blur-md" />
                        <motion.div initial={{ opacity: 0, scale: 0.95, y: 20 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.95, y: 20 }} className="w-full max-w-md relative z-10">
                            <Card className="glass shadow-2xl">
                                <CardHeader className="border-b border-border/20 pb-6">
                                    <div className="flex items-center justify-between">
                                        <CardTitle className="text-2xl font-black tracking-tight text-foreground">{editingInstructor ? 'Edit Profile' : 'New Instructor'}</CardTitle>
                                        <Button variant="ghost" size="icon" onClick={() => setIsModalOpen(false)} className="rounded-full"><X className="w-5 h-5" /></Button>
                                    </div>
                                </CardHeader>
                                <CardContent className="pt-6">
                                    <form onSubmit={handleSubmit} className="space-y-6">
                                        <div className="space-y-2">
                                            <label className="text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground ml-1">Full Name</label>
                                            <Input required className="h-12 bg-muted/50" placeholder="e.g. Dr. John Doe" value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} />
                                        </div>
                                        <div className="space-y-2">
                                            <label className="text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground ml-1">Employee ID</label>
                                            <Input required className="h-12 bg-muted/50" placeholder="e.g. 231142" value={formData.employee_id} onChange={(e) => setFormData({ ...formData, employee_id: e.target.value })} />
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
                                        <Button type="submit" variant="premium" className="w-full py-7 font-black tracking-tight" size="lg">{editingInstructor ? 'Update Profile' : 'Create Account'}</Button>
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

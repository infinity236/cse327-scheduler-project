'use client';

import React, { useState } from 'react';
import useSWR from 'swr';
import api from '@/lib/api';
import { motion, AnimatePresence } from 'framer-motion';
import { Plus, Search, Layers, Trash2, Edit, X, Check, Hash } from 'lucide-react';
import { cn } from '@/lib/utils';
import { EmptyState } from '@/components/empty-state';
import { DeleteConfirmModal } from '@/components/delete-confirm-modal';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';

const fetcher = (url: string) => api.get(url).then((res) => res.data);

export default function DepartmentsPage() {
    const [searchQuery, setSearchQuery] = useState('');
    const [page, setPage] = useState(0);
    const limit = 50;

    const { data, mutate, isLoading } = useSWR(`departments/?limit=${limit}&offset=${page * limit}${searchQuery ? `&search=${searchQuery}` : ''}`, fetcher);
    const departments = data?.results || [];
    const totalCount = data?.count || 0;

    const [isModalOpen, setIsModalOpen] = useState(false);
    const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
    const [editingDept, setEditingDept] = useState<any>(null);
    const [deptToDelete, setDeptToDelete] = useState<any>(null);
    const [isDeleting, setIsDeleting] = useState(false);
    const [formData, setFormData] = useState({ name: '', code: '' });

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        try {
            if (editingDept) {
                await api.patch(`departments/${editingDept.id}/`, formData);
            } else {
                await api.post('departments/', formData);
            }
            setIsModalOpen(false);
            setEditingDept(null);
            setFormData({ name: '', code: '' });
            mutate();
        } catch (error: any) {
            alert(error.response?.data ? JSON.stringify(error.response.data) : "Failed to save department");
        }
    };

    const handleEdit = (dept: any) => {
        setEditingDept(dept);
        setFormData({ name: dept.name, code: dept.code });
        setIsModalOpen(true);
    };

    const handleDelete = async () => {
        if (!deptToDelete) return;
        setIsDeleting(true);
        try {
            await api.delete(`departments/${deptToDelete.id}/`);
            setIsDeleteModalOpen(false);
            setDeptToDelete(null);
            mutate();
        } catch (error) {
            console.error('Failed to delete department', error);
        } finally {
            setIsDeleting(false);
        }
    };

    // Sorting is handled on client for small sets or we can let backend do it
    const sortedDepts = [...departments].sort((a: any, b: any) => a.code.localeCompare(b.code));

    return (
        <div className="space-y-10 animate-in fade-in duration-500">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-4xl font-black tracking-tight mb-2 text-foreground">
                        Academic <span className="text-premium">Departments</span>
                    </h1>
                    <p className="text-muted-foreground font-medium">Manage institutional units and classification codes.</p>
                </div>
                <Button onClick={() => { setEditingDept(null); setFormData({ name: '', code: '' }); setIsModalOpen(true); }} variant="premium" size="xl" className="gap-2">
                    <Plus className="w-5 h-5" />
                    Add Department
                </Button>
            </div>

            <Card className="border-border/40 bg-card/30 backdrop-blur-md">
                <CardHeader className="p-0 border-b border-border/40">
                    <div className="p-6">
                        <div className="relative">
                            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                            <Input
                                placeholder="Search departments by name or code..."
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
                                <TableHead className="py-5 font-black uppercase tracking-widest text-[10px] w-[120px]">Code</TableHead>
                                <TableHead className="font-black uppercase tracking-widest text-[10px]">Department Name</TableHead>
                                <TableHead className="text-right font-black uppercase tracking-widest text-[10px]">Actions</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {isLoading ? (
                                <TableRow>
                                    <TableCell colSpan={3} className="py-12 text-center text-muted-foreground">Loading...</TableCell>
                                </TableRow>
                            ) : sortedDepts.map((dept: any) => (
                                <TableRow key={dept.id} className="group hover:bg-muted/40 transition-colors border-border/40">
                                    <TableCell>
                                        <div className="flex items-center gap-3">
                                            <div className="w-9 h-9 bg-primary/10 rounded-xl flex items-center justify-center border border-primary/10 group-hover:border-primary/30 transition-all">
                                                <Hash className="w-4 h-4 text-primary" />
                                            </div>
                                            <span className="font-black text-foreground">{dept.code}</span>
                                        </div>
                                    </TableCell>
                                    <TableCell className="font-bold text-foreground text-lg">{dept.name}</TableCell>
                                    <TableCell className="text-right">
                                        <div className="flex items-center justify-end gap-2 opacity-0 group-hover:opacity-100 transition-all px-4">
                                            <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-foreground" onClick={() => handleEdit(dept)}><Edit className="w-4 h-4" /></Button>
                                            <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-red-500" onClick={() => {
                                                setDeptToDelete(dept);
                                                setIsDeleteModalOpen(true);
                                            }}><Trash2 className="w-4 h-4" /></Button>
                                        </div>
                                    </TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                    {!isLoading && departments.length === 0 && (
                        <EmptyState
                            icon={Layers}
                            title="No departments found matching your criteria"
                        />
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
                                        <CardTitle className="text-2xl font-black tracking-tight">{editingDept ? 'Edit Department' : 'New Department'}</CardTitle>
                                        <Button variant="ghost" size="icon" onClick={() => setIsModalOpen(false)} className="rounded-full"><X className="w-5 h-5" /></Button>
                                    </div>
                                </CardHeader>
                                <CardContent className="pt-6">
                                    <form onSubmit={handleSubmit} className="space-y-6">
                                        <div className="space-y-2">
                                            <label className="text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground ml-1">Dept Code</label>
                                            <Input required placeholder="e.g. 42" className="h-12 bg-muted/50" value={formData.code} onChange={(e) => setFormData({ ...formData, code: e.target.value })} />
                                        </div>
                                        <div className="space-y-2">
                                            <label className="text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground ml-1">Department Name</label>
                                            <Input required placeholder="e.g. Computer Science & Engineering" className="h-12 bg-muted/50" value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} />
                                        </div>
                                        <Button type="submit" variant="premium" className="w-full py-7 font-black tracking-tight" size="lg">{editingDept ? 'Update Department' : 'Create Department'}</Button>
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
                itemName={deptToDelete ? `${deptToDelete.name} (${deptToDelete.code})` : ''}
                isLoading={isDeleting}
                description="This will delete the department and may affect linked instructors and courses."
            />
        </div>
    );
}

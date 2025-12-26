'use client';

import React, { useState } from 'react';
import useSWR from 'swr';
import api from '@/lib/api';
import { motion, AnimatePresence } from 'framer-motion';
import { Plus, Clock, Trash2, Edit, X, Check, Search } from 'lucide-react';
import { cn } from '@/lib/utils';
import { EmptyState } from '@/components/empty-state';
import { DeleteConfirmModal } from '@/components/delete-confirm-modal';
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

export default function TimeslotsPage() {
    const [page, setPage] = useState(0);
    const limit = 50;
    const { data, mutate, isLoading } = useSWR(`timeslots/?limit=${limit}&offset=${page * limit}`, fetcher);
    const timeslots = data?.results || [];
    const totalCount = data?.count || 0;

    const [isModalOpen, setIsModalOpen] = useState(false);
    const [isBulkModalOpen, setIsBulkModalOpen] = useState(false);
    const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
    const [editingTimeslot, setEditingTimeslot] = useState<any>(null);
    const [slotToDelete, setSlotToDelete] = useState<any>(null);
    const [isDeleting, setIsDeleting] = useState(false);
    const [formData, setFormData] = useState({ code: '', day_pattern: 'ST', start_time: '08:00', end_time: '09:30' });
    const [bulkFormData, setBulkFormData] = useState({
        days: [] as string[],
        start_time: '08:00',
        end_time: '18:00',
        duration: '90',
        gap: '10'
    });

    const DAYS_OF_WEEK = [
        { label: 'S', value: 'S' },
        { label: 'M', value: 'M' },
        { label: 'T', value: 'T' },
        { label: 'W', value: 'W' },
        { label: 'R', value: 'R' },
        { label: 'F', value: 'F' },
        { label: 'A', value: 'A' },
    ];

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        try {
            if (editingTimeslot) {
                await api.patch(`timeslots/${editingTimeslot.id}/`, formData);
            } else {
                await api.post('timeslots/', formData);
            }
            setIsModalOpen(false);
            setEditingTimeslot(null);
            mutate();
        } catch (error) {
            console.error('Failed to save timeslot', error);
        }
    };

    const handleBulkSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        try {
            await api.post('timeslots/bulk_create/', bulkFormData);
            setIsBulkModalOpen(false);
            mutate();
        } catch (error) {
            console.error('Failed to bulk generate timeslots', error);
        }
    };

    const handleEdit = (slot: any) => {
        setEditingTimeslot(slot);
        setFormData({
            code: slot.code,
            day_pattern: slot.day_pattern,
            start_time: slot.start_time.substring(0, 5),
            end_time: slot.end_time.substring(0, 5)
        });
        setIsModalOpen(true);
    };

    const handleDelete = async () => {
        if (!slotToDelete) return;
        setIsDeleting(true);
        try {
            await api.delete(`timeslots/${slotToDelete.id}/`);
            setIsDeleteModalOpen(false);
            setSlotToDelete(null);
            mutate();
        } catch (error) {
            console.error('Failed to delete timeslot', error);
        } finally {
            setIsDeleting(false);
        }
    };

    return (
        <div className="space-y-10">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-4xl font-black tracking-tight mb-2 text-foreground">
                        Academic <span className="text-premium">Timeslots</span>
                    </h1>
                    <p className="text-muted-foreground font-medium">Standardized academic timing patterns and durations.</p>
                </div>
                <div className="flex gap-4">
                    <Button onClick={() => setIsBulkModalOpen(true)} variant="outline" size="xl" className="gap-2">
                        <Plus className="w-5 h-5" />
                        Bulk Generate
                    </Button>
                    <Button onClick={() => { setEditingTimeslot(null); setFormData({ code: '', day_pattern: '', start_time: '08:00', end_time: '09:30' }); setIsModalOpen(true); }} variant="premium" size="xl" className="gap-2">
                        <Plus className="w-5 h-5" />
                        Add Slot
                    </Button>
                </div>
            </div>

            <Card className="border-border/40 bg-card/30 backdrop-blur-md">
                <CardContent className="p-0">
                    <Table>
                        <TableHeader className="bg-muted/30">
                            <TableRow className="border-border/40">
                                <TableHead className="py-5 font-black uppercase tracking-widest text-[10px] w-[150px]">Slot Code</TableHead>
                                <TableHead className="font-black uppercase tracking-widest text-[10px]">Day Pattern</TableHead>
                                <TableHead className="font-black uppercase tracking-widest text-[10px]">Time Range (AM/PM)</TableHead>
                                <TableHead className="font-black uppercase tracking-widest text-[10px]">Duration</TableHead>
                                <TableHead className="text-right font-black uppercase tracking-widest text-[10px]">Actions</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {isLoading ? (
                                <TableRow>
                                    <TableCell colSpan={5} className="py-12 text-center text-muted-foreground">Loading...</TableCell>
                                </TableRow>
                            ) : [...timeslots].sort((a: any, b: any) => a.code.localeCompare(b.code)).map((slot: any) => {
                                const isLab = slot.code.includes('L');
                                return (
                                    <TableRow key={slot.id} className="group hover:bg-muted/40 transition-colors border-border/40">
                                        <TableCell>
                                            <div className="flex items-center gap-3">
                                                <div className={cn("w-8 h-8 rounded-lg flex items-center justify-center", isLab ? "bg-purple-500/10" : "bg-blue-500/10")}>
                                                    <Clock className={cn("w-4 h-4", isLab ? "text-purple-500" : "text-blue-500")} />
                                                </div>
                                                <span className="font-black text-foreground">{slot.code}</span>
                                            </div>
                                        </TableCell>
                                        <TableCell>
                                            <span className={cn(
                                                "px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest border",
                                                slot.day_pattern.length === 1 ? "bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/20" :
                                                    "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20"
                                            )}>
                                                {slot.day_pattern}
                                            </span>
                                        </TableCell>
                                        <TableCell className="font-bold text-foreground">
                                            {formatTime(slot.start_time)} <span className="text-muted-foreground px-2">—</span> {formatTime(slot.end_time)}
                                        </TableCell>
                                        <TableCell className="text-muted-foreground font-black uppercase text-[10px] tracking-widest">
                                            {isLab ? '180 mins (Lab)' : '90 mins (Theory)'}
                                        </TableCell>
                                        <TableCell className="text-right">
                                            <div className="flex items-center justify-end gap-2 px-4 opacity-0 group-hover:opacity-100 transition-all">
                                                <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-foreground" onClick={() => handleEdit(slot)}><Edit className="w-4 h-4" /></Button>
                                                <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-red-500" onClick={() => {
                                                    setSlotToDelete(slot);
                                                    setIsDeleteModalOpen(true);
                                                }}><Trash2 className="w-4 h-4" /></Button>
                                            </div>
                                        </TableCell>
                                    </TableRow>
                                );
                            })}
                        </TableBody>
                    </Table>
                    {!isLoading && timeslots.length === 0 && (
                        <EmptyState
                            icon={Clock}
                            title="No timeslots defined yet"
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
                                <CardHeader>
                                    <div className="flex items-center justify-between">
                                        <CardTitle className="text-2xl font-black tracking-tight">{editingTimeslot ? 'Edit Timeslot' : 'Add Timeslot'}</CardTitle>
                                        <Button variant="ghost" size="icon" onClick={() => setIsModalOpen(false)}><X className="w-5 h-5" /></Button>
                                    </div>
                                </CardHeader>
                                <CardContent>
                                    <form onSubmit={handleSubmit} className="space-y-6">
                                        <div className="space-y-2">
                                            <label className="text-xs font-black uppercase tracking-widest text-muted-foreground ml-1 ">Code (e.g. ST1 or STL1)</label>
                                            <Input className="bg-muted/50" placeholder="ST1" required value={formData.code} onChange={(e) => setFormData({ ...formData, code: e.target.value })} />
                                        </div>
                                        <div className="space-y-4">
                                            <label className="text-xs font-black uppercase tracking-widest text-muted-foreground ml-1">Day Selection</label>
                                            <div className="flex gap-2 bg-muted/30 p-2 rounded-2xl border border-border/40">
                                                {DAYS_OF_WEEK.map((day) => (
                                                    <button
                                                        key={day.value}
                                                        type="button"
                                                        onClick={() => {
                                                            const current = formData.day_pattern.split('');
                                                            const next = current.includes(day.value)
                                                                ? current.filter(d => d !== day.value)
                                                                : [...current, day.value];
                                                            // Sort to keep standard order
                                                            const sorted = next.sort((a, b) =>
                                                                DAYS_OF_WEEK.findIndex(d => d.value === a) -
                                                                DAYS_OF_WEEK.findIndex(d => d.value === b)
                                                            );
                                                            const newPattern = sorted.join('');
                                                            setFormData({
                                                                ...formData,
                                                                day_pattern: newPattern,
                                                                code: editingTimeslot ? formData.code : `${newPattern}-${formData.start_time.replace(':', '')}`
                                                            });
                                                        }}
                                                        
                                                        className={cn(
                                                            "px-4 py-2 rounded-xl font-black text-xs border transition-all",
                                                            formData.day_pattern.includes(day.value) ?  "bg-amber-500/10 text-amber-600 border-amber-500/50 dark:bg-amber-500/20 dark:text-amber-400 shadow-[0_0_15px_rgba(245,158,11,0.1)]"
                                                                : "bg-muted/30 text-muted-foreground border-border/40 hover:bg-muted"
                                                        )}
                                                    >
                                                        {day.label}
                                                    </button>
                                                ))}
                                            </div>
                                        </div>
                                        <div className="grid grid-cols-2 gap-4">
                                            <div className="space-y-2">
                                                <label className="text-xs font-black uppercase tracking-widest text-muted-foreground ml-1">Start Time</label>
                                                <input type="time" required className="w-full h-12 bg-muted/50 border border-border/50 rounded-xl px-4 text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20" value={formData.start_time} onChange={(e) => {
                                                    const newStart = e.target.value;
                                                    setFormData({
                                                        ...formData,
                                                        start_time: newStart,
                                                        code: editingTimeslot ? formData.code : `${formData.day_pattern}-${newStart.replace(':', '')}`
                                                    });
                                                }} />
                                            </div>
                                            <div className="space-y-2">
                                                <label className="text-xs font-black uppercase tracking-widest text-muted-foreground ml-1">End Time</label>
                                                <input type="time" required className="w-full h-12 bg-muted/50 border border-border/50 rounded-xl px-4 text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20" value={formData.end_time} onChange={(e) => setFormData({ ...formData, end_time: e.target.value })} />
                                            </div>
                                        </div>
                                        <Button type="submit" variant="premium" className="w-full py-6 mt-4" size="lg">{editingTimeslot ? 'Update Timeslot' : 'Create Timeslot'}</Button>
                                    </form>
                                </CardContent>
                            </Card>
                        </motion.div>
                    </div>
                )}
                {isBulkModalOpen && (
                    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setIsBulkModalOpen(false)} className="absolute inset-0 bg-background/80 backdrop-blur-md" />
                        <motion.div initial={{ opacity: 0, scale: 0.95, y: 20 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.95, y: 20 }} className="w-full max-w-lg relative z-10">
                            <Card className="glass shadow-2xl">
                                <CardHeader>
                                    <div className="flex items-center justify-between">
                                        <CardTitle className="text-2xl font-black tracking-tight text-premium">Bulk Generator</CardTitle>
                                        <Button variant="ghost" size="icon" onClick={() => setIsBulkModalOpen(false)}><X className="w-5 h-5" /></Button>
                                    </div>
                                    <CardDescription>Generate multiple slots automatically based on a pattern.</CardDescription>
                                </CardHeader>
                                <CardContent>
                                    <form onSubmit={handleBulkSubmit} className="space-y-6">
                                        <div className="space-y-4">
                                            <label className="text-xs font-black uppercase tracking-widest text-muted-foreground ml-1">Day Patterns</label>
                                            <div className="flex flex-wrap gap-2">
                                                {['ST', 'MW', 'RA', 'S', 'T', 'W', 'R', 'F', 'A'].map((pattern) => (
                                                    <button
                                                        key={pattern}
                                                        type="button"
                                                        onClick={() => {
                                                            const next = bulkFormData.days.includes(pattern)
                                                                ? bulkFormData.days.filter(d => d !== pattern)
                                                                : [...bulkFormData.days, pattern];
                                                            setBulkFormData({ ...bulkFormData, days: next });
                                                        }}
                                                        className={cn(
                                                            "px-4 py-2 rounded-xl font-black text-xs border transition-all",
                                                            bulkFormData.days.includes(pattern)
                                                                ? "bg-amber-500/10 text-amber-600 border-amber-500/50 dark:bg-amber-500/20 dark:text-amber-400 shadow-[0_0_15px_rgba(245,158,11,0.1)]"
                                                                : "bg-muted/30 text-muted-foreground border-border/40 hover:bg-muted"
                                                        )}
                                                    >
                                                        {pattern}
                                                    </button>
                                                ))}
                                            </div>
                                        </div>

                                        <div className="grid grid-cols-2 gap-4">
                                            <div className="space-y-2">
                                                <label className="text-xs font-black uppercase tracking-widest text-muted-foreground ml-1">Start Bound</label>
                                                <input type="time" required className="w-full h-12 bg-muted/50 border border-border/50 rounded-xl px-4 text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20" value={bulkFormData.start_time} onChange={(e) => setBulkFormData({ ...bulkFormData, start_time: e.target.value })} />
                                            </div>
                                            <div className="space-y-2">
                                                <label className="text-xs font-black uppercase tracking-widest text-muted-foreground ml-1">End Bound</label>
                                                <input type="time" required className="w-full h-12 bg-muted/50 border border-border/50 rounded-xl px-4 text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20" value={bulkFormData.end_time} onChange={(e) => setBulkFormData({ ...bulkFormData, end_time: e.target.value })} />
                                            </div>
                                        </div>

                                        <div className="grid grid-cols-2 gap-4">
                                            <div className="space-y-2">
                                                <label className="text-xs font-black uppercase tracking-widest text-muted-foreground ml-1">Duration (mins)</label>
                                                <Input type="number" required className="h-12 bg-muted/50" value={bulkFormData.duration} onChange={(e) => setBulkFormData({ ...bulkFormData, duration: e.target.value })} />
                                            </div>
                                            <div className="space-y-2">
                                                <label className="text-xs font-black uppercase tracking-widest text-muted-foreground ml-1">Break (mins)</label>
                                                <Input type="number" required className="h-12 bg-muted/50" value={bulkFormData.gap} onChange={(e) => setBulkFormData({ ...bulkFormData, gap: e.target.value })} />
                                            </div>
                                        </div>

                                        <Button type="submit" variant="premium" className="w-full py-6 mt-4 font-black uppercase tracking-widest text-xs" size="lg">Generate Intelligence Grid</Button>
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
                itemName={slotToDelete ? `${slotToDelete.code} ${slotToDelete.start_time}` : ''}
                isLoading={isDeleting}
                description="This will delete the timeslot and all scheduled classes associated with it."
            />
        </div>
    );
}

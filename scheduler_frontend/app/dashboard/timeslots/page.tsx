'use client';

import React, { useState } from 'react';
import useSWR from 'swr';
import api from '@/lib/api';
import { motion, AnimatePresence } from 'framer-motion';
import { Plus, Clock, Trash2, Edit, X, Check, Search } from 'lucide-react';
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

export default function TimeslotsPage() {
    const [page, setPage] = useState(0);
    const limit = 50;
    const { data, mutate, isLoading } = useSWR(`timeslots/?limit=${limit}&offset=${page * limit}`, fetcher);
    const timeslots = data?.results || [];
    const totalCount = data?.count || 0;

    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingTimeslot, setEditingTimeslot] = useState<any>(null);
    const [formData, setFormData] = useState({ code: '', day_pattern: 'ST', start_time: '08:00', end_time: '09:30' });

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
            setFormData({ code: '', day_pattern: 'ST', start_time: '08:00', end_time: '09:30' });
            mutate();
        } catch (error) {
            console.error('Failed to save timeslot', error);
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

    const handleDelete = async (id: number) => {
        if (confirm('Are you sure you want to delete this timeslot?')) {
            try {
                await api.delete(`timeslots/${id}/`);
                mutate();
            } catch (error) {
                console.error('Failed to delete timeslot', error);
            }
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
                <Button onClick={() => { setEditingTimeslot(null); setFormData({ code: '', day_pattern: 'ST', start_time: '08:00', end_time: '09:30' }); setIsModalOpen(true); }} variant="premium" size="xl" className="gap-2">
                    <Plus className="w-5 h-5" />
                    Add Timeslot
                </Button>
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
                                                slot.day_pattern === 'ST' ? "bg-orange-500/10 text-orange-600 dark:text-orange-400 border-orange-500/20" :
                                                    slot.day_pattern === 'MW' ? "bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/20" : "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20"
                                            )}>
                                                {slot.day_pattern === 'ST' ? 'Sun-Tue' : slot.day_pattern === 'MW' ? 'Mon-Wed' : 'Thu-Sat'}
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
                                                <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-red-500" onClick={() => handleDelete(slot.id)}><Trash2 className="w-4 h-4" /></Button>
                                            </div>
                                        </TableCell>
                                    </TableRow>
                                );
                            })}
                        </TableBody>
                    </Table>
                    {totalCount > limit && (
                        <div className="p-6 border-t border-border/40 flex items-center justify-between bg-muted/10">
                            <p className="text-xs text-muted-foreground font-bold">Showing {timeslots.length} of {totalCount} timeslots</p>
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
                                            <label className="text-xs font-black uppercase tracking-widest text-muted-foreground ml-1">Code (e.g. ST1 or STL1)</label>
                                            <Input placeholder="ST1" required value={formData.code} onChange={(e) => setFormData({ ...formData, code: e.target.value })} />
                                        </div>
                                        <div className="space-y-2">
                                            <label className="text-xs font-black uppercase tracking-widest text-muted-foreground ml-1">Day Pattern</label>
                                            <Select value={formData.day_pattern} onValueChange={(v) => setFormData({ ...formData, day_pattern: v })}>
                                                <SelectTrigger className="h-12 bg-muted/50">
                                                    <SelectValue placeholder="Select Pattern" />
                                                </SelectTrigger>
                                                <SelectContent>
                                                    <SelectItem value="ST">Sunday-Tuesday (ST)</SelectItem>
                                                    <SelectItem value="MW">Monday-Wednesday (MW)</SelectItem>
                                                    <SelectItem value="RA">Thursday-Saturday (RA)</SelectItem>
                                                </SelectContent>
                                            </Select>
                                        </div>
                                        <div className="grid grid-cols-2 gap-4">
                                            <div className="space-y-2">
                                                <label className="text-xs font-black uppercase tracking-widest text-muted-foreground ml-1">Start Time</label>
                                                <input type="time" required className="w-full h-12 bg-muted/50 border border-border/50 rounded-xl px-4 text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20" value={formData.start_time} onChange={(e) => setFormData({ ...formData, start_time: e.target.value })} />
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
            </AnimatePresence>
        </div>
    );
}

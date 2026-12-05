'use client';

import React, { useState } from 'react';
import useSWR from 'swr';
import api from '@/lib/api';
import { motion, AnimatePresence } from 'framer-motion';
import { Plus, Search, MapPin, Trash2, Edit, X, Check } from 'lucide-react';
import { cn } from '@/lib/utils';
import { EmptyState } from '@/components/empty-state';
import { DeleteConfirmModal } from '@/components/delete-confirm-modal';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

const fetcher = (url: string) => api.get(url).then((res) => res.data);

export default function RoomsPage() {
    const [searchQuery, setSearchQuery] = useState('');
    const [page, setPage] = useState(0);
    const limit = 50;

    const searchParams = new URLSearchParams({
        limit: String(limit),
        offset: String(page * limit),
    });

    if (searchQuery.trim()) {
        searchParams.set('search', searchQuery.trim());
    }

    const { data, mutate, isLoading } = useSWR(
        `rooms/?${searchParams.toString()}`,
        fetcher
    );
    const rooms = data?.results || [];
    const totalCount = data?.count || 0;

    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingRoom, setEditingRoom] = useState<any>(null);
    const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
    const [roomToDelete, setRoomToDelete] = useState<any>(null);
    const [isDeleting, setIsDeleting] = useState(false);
    const [formData, setFormData] = useState({ room_number: '', building: '', capacity: 40, room_type: 'THEORY' });

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        try {
            if (editingRoom) {
                await api.patch(`rooms/${editingRoom.id}/`, formData);
            } else {
                await api.post('rooms/', formData);
            }
            setIsModalOpen(false);
            setEditingRoom(null);
            setFormData({ room_number: '', building: '', capacity: 40, room_type: 'THEORY' });
            mutate();
        } catch (error) {
            console.error('Failed to save room', error);
        }
    };

    const handleEdit = (room: any) => {
        setEditingRoom(room);
        setFormData({
            room_number: room.room_number,
            building: room.building,
            capacity: room.capacity,
            room_type: room.room_type
        });
        setIsModalOpen(true);
    };

    const handleDelete = async () => {
        if (!roomToDelete) return;
        setIsDeleting(true);
        try {
            await api.delete(`rooms/${roomToDelete.id}/`);
            setIsDeleteModalOpen(false);
            setRoomToDelete(null);
            mutate();
        } catch (error) {
            console.error('Failed to delete room', error);
        } finally {
            setIsDeleting(false);
        }
    };

    // Filtered rooms is now redundant but kept for consistency if needed, 
    // though the server does the filtering now.
    const filteredRooms = rooms;

    return (
        <div className="space-y-6 animate-in fade-in duration-500">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-4xl font-black tracking-tight mb-2 text-foreground">
                        Academic <span className="text-premium">Rooms</span>
                    </h1>
                    <p className="text-muted-foreground font-medium">Manage facility allocations and capacities.</p>
                </div>
                <Button onClick={() => { setEditingRoom(null); setFormData({ room_number: '', building: '', capacity: 0, room_type: 'THEORY' }); setIsModalOpen(true); }} variant="premium" size="lg" className="gap-2">
                    <Plus className="w-5 h-5" />
                    Add Room
                </Button>
            </div>

            <Card className="border-border/40 bg-card/30 backdrop-blur-md">
                <CardHeader className="p-0 border-b border-border/40">
                    <div className="p-4">
                        <div className="relative">
                            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                            <Input
                                placeholder="Search by building or room (e.g. SAC503)..."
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
                                <TableHead className="py-5 font-black uppercase tracking-widest text-[10px]">Room Identifier</TableHead>
                                <TableHead className="font-black uppercase tracking-widest text-[10px]">Building</TableHead>
                                <TableHead className="font-black uppercase tracking-widest text-[10px]">Capacity</TableHead>
                                <TableHead className="font-black uppercase tracking-widest text-[10px]">Type</TableHead>
                                <TableHead className="text-right font-black uppercase tracking-widest text-[10px]">Actions</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {isLoading ? (
                                <TableRow>
                                    <TableCell colSpan={5} className="py-12 text-center text-muted-foreground font-black uppercase tracking-widest text-[10px]">Synchronizing hardware...</TableCell>
                                </TableRow>
                            ) : rooms.map((room: any) => (
                                <TableRow key={room.id} className="group hover:bg-muted/40 transition-colors border-border/40">
                                    <TableCell>
                                        <div className="flex items-center gap-3 py-1">
                                            <div className="w-10 h-10 bg-emerald-500/10 rounded-xl flex items-center justify-center border border-emerald-500/10 group-hover:border-emerald-500/30 transition-all">
                                                <MapPin className="w-5 h-5 text-emerald-500" />
                                            </div>
                                            <span className="font-black text-foreground text-lg">{room.building} {room.room_number}</span>
                                        </div>
                                    </TableCell>
                                    <TableCell className="font-bold text-muted-foreground">{room.building}</TableCell>
                                    <TableCell className="font-bold text-foreground">{room.capacity} seats</TableCell>
                                    {/* <TableCell className="font-black text-xs text-foreground uppercase tracking-tighter bg-muted/50 px-2 py-1 rounded inline-block mt-4">{room.capacity} seats</TableCell> */}
                                    <TableCell>
                                        <span className={cn(
                                            "px-3 py-1 rounded-full text-[9px] font-black uppercase tracking-widest border",
                                            room.room_type === 'LAB'
                                                ? "bg-purple-500/10 text-purple-600 border-purple-500/20"
                                                : "bg-emerald-500/10 text-emerald-600 border-emerald-500/20"
                                        )}>
                                            {room.room_type}
                                        </span>
                                    </TableCell>
                                    <TableCell className="text-right">
                                        <div className="flex items-center justify-end gap-2 opacity-0 group-hover:opacity-100 transition-all">
                                            <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-foreground" onClick={() => handleEdit(room)}><Edit className="w-4 h-4" /></Button>
                                            <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-red-500" onClick={() => {
                                                setRoomToDelete(room);
                                                setIsDeleteModalOpen(true);
                                            }}><Trash2 className="w-4 h-4" /></Button>
                                        </div>
                                    </TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                    {!isLoading && rooms.length === 0 && (
                        <EmptyState
                            icon={MapPin}
                            title="No rooms recorded in the system"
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
                                <CardHeader className="border-b border-border/20 pb-2">
                                    <div className="flex items-center justify-between">
                                        <CardTitle className="text-2xl font-black tracking-tight">{editingRoom ? 'Edit Room' : 'Add New Room'}</CardTitle>
                                        <Button variant="ghost" size="icon" onClick={() => setIsModalOpen(false)} className="rounded-full"><X className="w-5 h-" /></Button>
                                    </div>
                                    <CardDescription>Allocate facility details for the centralized scheduler.</CardDescription>
                                </CardHeader>
                                <CardContent className="pt-3">
                                    <form onSubmit={handleSubmit} className="space-y-6">
                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                            <div className="space-y-2">
                                                <label className="text-[10px] font-black uppercase tracking-[0.1em] text-muted-foreground ml-1 pb-1">Building Prefix</label>
                                                <Input required placeholder="e.g. SAC" className="h-12 bg-muted/50" value={formData.building} onChange={(e) => setFormData({ ...formData, building: e.target.value })} />
                                            </div>
                                            <div className="space-y-2">
                                                <label className="text-[10px] font-black uppercase tracking-[0.1em] text-muted-foreground ml-1 pb-1">Room Number</label>
                                                <Input required placeholder="e.g. 503" className="h-12 bg-muted/50" value={formData.room_number} onChange={(e) => setFormData({ ...formData, room_number: e.target.value })} />
                                            </div>
                                        </div>

                                        <div className="space-y-2">
                                            <label className="text-[10px] font-black uppercase tracking-[0.1em] text-muted-foreground ml-1">Seating Capacity</label>
                                            <Input required type="number" className="h-12 bg-muted/50" value={formData.capacity} onChange={(e) => setFormData({ ...formData, capacity: parseInt(e.target.value) })} />
                                        </div>

                                        <div className="space-y-4 p-3 rounded-2xl bg-primary/5 border border-primary/10">

                                            <label className="text-[10px] font-black uppercase tracking-[0.2em] text-primary/60 ml-1 ">Room Classification</label>
                                            <div className="grid grid-cols-2 gap-4">
                                                <button
                                                    type="button"
                                                    onClick={() => setFormData({ ...formData, room_type: 'THEORY' })}
                                                    className={cn(
                                                        "flex items-center justify-center gap-2 p-4 rounded-xl border-2 transition-all font-bold text-sm",
                                                        formData.room_type === 'THEORY' ? "bg-primary text-primary-foreground border-primary" : "bg-background text-muted-foreground border-border/50"
                                                    )}
                                                >
                                                    {formData.room_type === 'THEORY' && <Check className="w-4 h-4" />} Theory
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => setFormData({ ...formData, room_type: 'LAB' })}
                                                    className={cn(
                                                        "flex items-center justify-center gap-2 p-4 rounded-xl border-2 transition-all font-bold text-sm",
                                                        formData.room_type === 'LAB' ? "bg-primary text-primary-foreground border-primary" : "bg-background text-muted-foreground border-border/50"
                                                    )}
                                                >
                                                    {formData.room_type === 'LAB' && <Check className="w-4 h-4" />} Laboratory
                                                </button>
                                            </div>
                                        </div>
                                        <Button type="submit" variant="premium" className="w-full py-7 font-black tracking-tight" size="lg">{editingRoom ? 'Update Facility' : 'Register Room'}</Button>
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
                itemName={roomToDelete ? `${roomToDelete.building} ${roomToDelete.room_number}` : ''}
                isLoading={isDeleting}
                description="This action will permanently remove the room from the system and cannot be undone."
            />
        </div >
    );
}

'use client';

import { useState, useEffect } from 'react';
import api from '@/lib/api';
import { useAuth } from '@/context/AuthContext';
import { motion, AnimatePresence } from 'framer-motion';
import {
    ClipboardList, Plus, CheckCircle2, XCircle, Clock,
    ChevronRight, AlertCircle, Calendar, MapPin, MessageSquare,
    Filter, ArrowRight
} from 'lucide-react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import {
    Dialog, DialogContent, DialogHeader, DialogTitle,
    DialogDescription, DialogFooter, DialogTrigger
} from '@/components/ui/dialog';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { Textarea } from '@/components/ui/textarea';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';

interface Request {
    id: number;
    status: 'PENDING' | 'APPROVED' | 'REJECTED';
    reason: string;
    created_at: string;
    instructor_detail: { name: string };
    section_detail: { section_number: number; course_detail: { course_code: string } };
    requested_timeslot_detail: { code: string; day_pattern: string; start_time: string };
    requested_room_detail: { room_number: string; building: string };
    section: number;
    requested_timeslot: number;
    requested_room: number;
}

export default function ChangeRequestsPage() {
    const { user } = useAuth();
    const [requests, setRequests] = useState<Request[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [isSubmitting, setIsSubmitting] = useState(false);

    // Form data for new request
    const [mySections, setMySections] = useState<any[]>([]);
    const [timeslots, setTimeslots] = useState<any[]>([]);
    const [rooms, setRooms] = useState<any[]>([]);
    const [newRequest, setNewRequest] = useState({
        section: '',
        requested_timeslot: '',
        requested_room: '',
        reason: ''
    });
    const [isModalOpen, setIsModalOpen] = useState(false);

    useEffect(() => {
        fetchRequests();
        if (!user?.is_admin) {
            fetchFormData();
        }
    }, [user]);

    const fetchRequests = async () => {
        try {
            const response = await api.get('change-requests/');
            setRequests(response.data.results || response.data);
        } catch (err) {
            console.error(err);
        } finally {
            setIsLoading(false);
        }
    };

    const fetchFormData = async () => {
        try {
            const [secRes, timeRes, roomRes] = await Promise.all([
                api.get(`schedules/instructor/${user?.instructor_id}/`),
                api.get('timeslots/'),
                api.get('rooms/')
            ]);
            setMySections(secRes.data.map((s: any) => s.section_detail));
            setTimeslots(timeRes.data.results || timeRes.data);
            setRooms(roomRes.data.results || roomRes.data);
        } catch (err) {
            console.error(err);
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsSubmitting(true);
        try {
            await api.post('change-requests/', newRequest);
            toast.success("Request submitted successfully");
            setIsModalOpen(false);
            setNewRequest({ section: '', requested_timeslot: '', requested_room: '', reason: '' });
            fetchRequests();
        } catch (err: any) {
            toast.error(err.response?.data?.error || "Failed to submit request");
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleAction = async (id: number, action: 'approve' | 'reject') => {
        try {
            await api.post(`change-requests/${id}/${action}/`);
            toast.success(`Request ${action}d successfully`);
            fetchRequests();
        } catch (err: any) {
            toast.error(err.response?.data?.error || `Failed to ${action} request`);
        }
    };

    if (isLoading) {
        return <div className="flex items-center justify-center min-h-[400px]">
            <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin" />
        </div>;
    }

    return (
        <div className="space-y-8">
            <header className="flex justify-between items-center">
                <div>
                    <h1 className="text-4xl font-black tracking-tight">Change Requests</h1>
                    <p className="text-muted-foreground font-medium mt-1">
                        {user?.is_admin ? 'Manage instructor schedule modification requests' : 'Request modifications to your assigned sections'}
                    </p>
                </div>

                {!user?.is_admin && (
                    <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
                        <DialogTrigger asChild>
                            <Button variant="premium" className="px-6 py-6 h-fit bg-indigo-600 hover:bg-indigo-700 shadow-xl shadow-indigo-600/20">
                                <Plus className="w-5 h-5 mr-2" />
                                New Request
                            </Button>
                        </DialogTrigger>
                        <DialogContent className="sm:max-w-[500px] border-slate-700/50">
                            <form onSubmit={handleSubmit}>
                                <DialogHeader>
                                    <DialogTitle className="text-2xl font-black">Request Change</DialogTitle>
                                    <DialogDescription className="font-medium">
                                        Submit a proposal for a new room or timeslot.
                                    </DialogDescription>
                                </DialogHeader>
                                <div className="space-y-4 py-6">
                                    <div className="space-y-2">
                                        <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground ml-1">Your Section</label>
                                        <Select onValueChange={(v) => setNewRequest({ ...newRequest, section: v })} required>
                                            <SelectTrigger className="h-12 bg-accent/20">
                                                <SelectValue placeholder="Select assigned section" />
                                            </SelectTrigger>
                                            <SelectContent>
                                                {mySections.map((s) => (
                                                    <SelectItem key={s.id} value={s.id.toString()}>
                                                        {s.course_detail.course_code} - Section {s.section_number}
                                                    </SelectItem>
                                                ))}
                                            </SelectContent>
                                        </Select>
                                    </div>
                                    <div className="grid grid-cols-2 gap-4">
                                        <div className="space-y-2">
                                            <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground ml-1">New Timeslot</label>
                                            <Select onValueChange={(v) => setNewRequest({ ...newRequest, requested_timeslot: v })} required>
                                                <SelectTrigger className="h-12 bg-accent/20">
                                                    <SelectValue placeholder="Select" />
                                                </SelectTrigger>
                                                <SelectContent>
                                                    {timeslots.map((t) => (
                                                        <SelectItem key={t.id} value={t.id.toString()}>
                                                            {t.code} ({t.day_pattern})
                                                        </SelectItem>
                                                    ))}
                                                </SelectContent>
                                            </Select>
                                        </div>
                                        <div className="space-y-2">
                                            <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground ml-1">New Room</label>
                                            <Select onValueChange={(v) => setNewRequest({ ...newRequest, requested_room: v })} required>
                                                <SelectTrigger className="h-12 bg-accent/20">
                                                    <SelectValue placeholder="Select" />
                                                </SelectTrigger>
                                                <SelectContent>
                                                    {rooms.map((r) => (
                                                        <SelectItem key={r.id} value={r.id.toString()}>
                                                            {r.building}{r.room_number}
                                                        </SelectItem>
                                                    ))}
                                                </SelectContent>
                                            </Select>
                                        </div>
                                    </div>
                                    <div className="space-y-2">
                                        <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground ml-1">Reason for Change</label>
                                        <Textarea
                                            placeholder="Explain why this change is necessary..."
                                            className="min-h-[100px] bg-accent/20"
                                            value={newRequest.reason}
                                            onChange={(e) => setNewRequest({ ...newRequest, reason: e.target.value })}
                                            required
                                        />
                                    </div>
                                </div>
                                <DialogFooter>
                                    <Button type="submit" disabled={isSubmitting} className="w-full h-12 bg-indigo-600 hover:bg-indigo-700 font-bold uppercase tracking-widest text-xs">
                                        {isSubmitting ? 'Submitting...' : 'Submit Request'}
                                    </Button>
                                </DialogFooter>
                            </form>
                        </DialogContent>
                    </Dialog>
                )}
            </header>

            <div className="grid grid-cols-1 gap-4">
                {requests.length > 0 ? (
                    requests.map((req) => (
                        <Card key={req.id} className="border-slate-700/50 bg-card/30 backdrop-blur-sm overflow-hidden group">
                            <CardContent className="p-0">
                                <div className="flex flex-col md:flex-row items-stretch">
                                    {/* Status Indicator Bar */}
                                    <div className={cn(
                                        "w-2 hidden md:block",
                                        req.status === 'PENDING' ? "bg-amber-500/50" :
                                            req.status === 'APPROVED' ? "bg-emerald-500/50" : "bg-destructive/50"
                                    )} />

                                    <div className="flex-1 p-6 flex flex-col md:flex-row gap-6 items-start md:items-center">
                                        {/* Main Info */}
                                        <div className="flex-1 space-y-2">
                                            <div className="flex items-center gap-3">
                                                <Badge variant="outline" className={cn(
                                                    "px-3 py-1 font-black uppercase tracking-widest text-[10px] border-none shadow-sm",
                                                    req.status === 'PENDING' ? "bg-amber-500/10 text-amber-500" :
                                                        req.status === 'APPROVED' ? "bg-emerald-500/10 text-emerald-500" : "bg-destructive/10 text-destructive"
                                                )}>
                                                    {req.status}
                                                </Badge>
                                                <span className="text-xs text-muted-foreground font-medium italic">
                                                    Submitted {new Date(req.created_at).toLocaleDateString()}
                                                </span>
                                            </div>
                                            <h3 className="text-xl font-black">
                                                {req.section_detail.course_detail.course_code} - Sec {req.section_detail.section_number}
                                                {user?.is_admin && <span className="text-muted-foreground font-medium ml-2">by {req.instructor_detail.name}</span>}
                                            </h3>
                                            <div className="flex flex-wrap gap-4 text-sm font-bold text-foreground/80">
                                                <div className="flex items-center gap-2">
                                                    <Calendar className="w-4 h-4 text-primary/50" />
                                                    {req.requested_timeslot_detail.code}
                                                </div>
                                                <div className="flex items-center gap-2">
                                                    <MapPin className="w-4 h-4 text-primary/50" />
                                                    {req.requested_room_detail.building} {req.requested_room_detail.room_number}
                                                </div>
                                            </div>
                                            <div className="p-3 bg-accent/10 rounded-lg flex gap-3 items-start border border-accent/20">
                                                <MessageSquare className="w-4 h-4 text-muted-foreground mt-1 flex-shrink-0" />
                                                <p className="text-xs text-muted-foreground font-medium italic">{req.reason}</p>
                                            </div>
                                        </div>

                                        {/* Actions for Admin */}
                                        {user?.is_admin && req.status === 'PENDING' && (
                                            <div className="flex gap-2 w-full md:w-auto mt-4 md:mt-0">
                                                <Button
                                                    onClick={() => handleAction(req.id, 'approve')}
                                                    className="flex-1 md:flex-none bg-emerald-600 hover:bg-emerald-700 font-bold px-6"
                                                >
                                                    <CheckCircle2 className="w-4 h-4 mr-2" />
                                                    Approve
                                                </Button>
                                                <Button
                                                    variant="destructive"
                                                    onClick={() => handleAction(req.id, 'reject')}
                                                    className="flex-1 md:flex-none font-bold px-6"
                                                >
                                                    <XCircle className="w-4 h-4 mr-2" />
                                                    Reject
                                                </Button>
                                            </div>
                                        )}

                                        {/* Detail indicator for instructors or closed requests */}
                                        {(!user?.is_admin || req.status !== 'PENDING') && (
                                            <div className="hidden md:block">
                                                {req.status === 'APPROVED' ? (
                                                    <CheckCircle2 className="w-8 h-8 text-emerald-500/20" />
                                                ) : req.status === 'REJECTED' ? (
                                                    <XCircle className="w-8 h-8 text-destructive/20" />
                                                ) : (
                                                    <Clock className="w-8 h-8 text-amber-500/20" />
                                                )}
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </CardContent>
                        </Card>
                    ))
                ) : (
                    <div className="flex flex-col items-center justify-center py-20 bg-accent/5 rounded-3xl border border-dashed border-border/50">
                        <ClipboardList className="w-16 h-16 text-muted-foreground/20 mb-4" />
                        <h3 className="text-xl font-bold text-muted-foreground">No Change Requests Found</h3>
                        <p className="text-xs font-black uppercase tracking-widest text-muted-foreground/60 mt-2">All settled for now</p>
                    </div>
                )}
            </div>
        </div>
    );
}

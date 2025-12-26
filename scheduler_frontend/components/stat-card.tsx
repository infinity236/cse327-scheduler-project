'use client';

import { motion } from 'framer-motion';
import { Card, CardContent } from '@/components/ui/card';
import { cn } from '@/lib/utils';
import { LucideIcon } from 'lucide-react';

interface StatCardProps {
    name: string;
    value: string | number;
    icon: LucideIcon;
    color: string;
    bg: string;
    index?: number;
}

export function StatCard({ name, value, icon: Icon, color, bg, index = 0 }: StatCardProps) {
    return (
        <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: index * 0.1 }}
            className="flex h-full"
        >
            <Card className="border-border/40 bg-card/30 backdrop-blur-sm hover:border-primary/20 transition-all group w-full flex flex-col justify-between">
                <CardContent className="p-6">
                    <div className={cn("w-12 h-12 rounded-2xl flex items-center justify-center mb-5 group-hover:scale-110 transition-transform", bg)}>
                        <Icon className={cn("w-6 h-6", color)} />
                    </div>
                    <div>
                        <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground mb-1">{name}</p>
                        <h3 className="text-3xl font-black text-foreground">{value}</h3>
                    </div>
                </CardContent>
            </Card>
        </motion.div>
    );
}

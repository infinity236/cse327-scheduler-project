'use client';

import { motion } from 'framer-motion';
import { Card, CardContent } from '@/components/ui/card';
import { cn } from '@/lib/utils';
import { LucideIcon, TrendingUp } from 'lucide-react';

interface StatCardProps {
    name: string;
    value: string | number;
    icon: LucideIcon;
    color: string;
    bg: string;
    index?: number;
    trend?: number;
}

export function StatCard({ name, value, icon: Icon, color, bg, index = 0, trend }: StatCardProps) {
    return (
        <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.1, duration: 0.4 }}
            whileHover={{ y: -4 }}
            className="flex h-full"
        >
            <Card className="glass border-0 hover:shadow-xl hover:shadow-primary/5 transition-all duration-300 group w-full flex flex-col justify-between overflow-hidden relative">
                {/* Gradient accent */}
                <div className={cn("absolute top-0 left-0 w-full h-1 opacity-80", bg.replace('bg-', 'bg-gradient-to-r from-').replace('/10', ' to-transparent'))} />
                
                <CardContent className="p-6 relative">
                    {/* Background glow */}
                    <div className={cn("absolute -top-10 -right-10 w-32 h-32 rounded-full blur-3xl opacity-20 group-hover:opacity-30 transition-opacity", bg)} />
                    
                    <div className="flex items-start justify-between mb-4">
                        <motion.div 
                            whileHover={{ scale: 1.1, rotate: 5 }}
                            className={cn(
                                "w-14 h-14 rounded-2xl flex items-center justify-center shadow-lg relative overflow-hidden",
                                bg
                            )}
                        >
                            <div className="absolute inset-0 bg-gradient-to-br from-white/20 to-transparent" />
                            <Icon className={cn("w-6 h-6 relative z-10", color)} />
                        </motion.div>
                        
                        {trend !== undefined && (
                            <div className={cn(
                                "flex items-center gap-1 text-xs font-bold px-2 py-1 rounded-full",
                                trend >= 0 ? "text-emerald-600 bg-emerald-500/10" : "text-red-600 bg-red-500/10"
                            )}>
                                <TrendingUp className={cn("w-3 h-3", trend < 0 && "rotate-180")} />
                                {Math.abs(trend)}%
                            </div>
                        )}
                    </div>
                    
                    <div className="space-y-1">
                        <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">{name}</p>
                        <h3 className="text-4xl font-black text-foreground tracking-tight">{value}</h3>
                    </div>
                </CardContent>
            </Card>
        </motion.div>
    );
}

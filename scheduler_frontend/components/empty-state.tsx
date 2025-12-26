'use client';

import { motion } from 'framer-motion';
import { LucideIcon } from 'lucide-react';

interface EmptyStateProps {
    icon: LucideIcon;
    title: string;
    description?: string;
}

export function EmptyState({ icon: Icon, title, description }: EmptyStateProps) {
    return (
        <div className="py-24 text-center">
            <div className="w-16 h-16 bg-muted/30 rounded-full flex items-center justify-center mx-auto mb-6">
                <Icon className="w-8 h-8 text-muted-foreground" />
            </div>
            <p className="text-muted-foreground font-black uppercase tracking-widest text-[10px]">{title}</p>
            {description && <p className="text-muted-foreground mt-2 text-sm">{description}</p>}
        </div>
    );
}

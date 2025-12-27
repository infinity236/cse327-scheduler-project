'use client';

import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Trash2, AlertTriangle, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';

interface DeleteConfirmModalProps {
    isOpen: boolean;
    onClose: () => void;
    onConfirm: () => void;
    title?: string;
    description?: string;
    itemName?: string;
    isLoading?: boolean;
}

export function DeleteConfirmModal({
    isOpen,
    onClose,
    onConfirm,
    title = "Confirm Deletion",
    description = "This action cannot be undone. This will permanently delete the item.",
    itemName,
    isLoading = false
}: DeleteConfirmModalProps) {
    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={onClose}
                className="absolute inset-0 bg-background/80 backdrop-blur-md"
            />
            <motion.div
                initial={{ opacity: 0, scale: 0.95, y: 20 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95, y: 20 }}
                className="w-full max-w-md relative z-10"
            >
                <Card className="border-red-500/20 shadow-2xl overflow-hidden glass">
                    <div className="h-2 bg-red-500/20" />
                    <CardHeader className="pb-4">
                        <div className="flex items-center justify-between">
                            <div className="w-12 h-12 rounded-2xl bg-red-500/10 flex items-center justify-center border border-red-500/20">
                                <AlertTriangle className="w-6 h-6 text-red-500" />
                            </div>
                            <Button variant="ghost" size="icon" onClick={onClose} className="rounded-full h-8 w-8 hover:bg-muted">
                                <X className="w-4 h-4" />
                            </Button>
                        </div>
                        <CardTitle className="text-2xl font-black tracking-tight mt-4">{title}</CardTitle>
                        <CardDescription className="text-muted-foreground font-medium">
                            {description}
                            {itemName && itemName.trim() && (
                                <span className="block mt-2 font-black text-foreground">
                                    Item: <span className="text-red-500">{itemName}</span>
                                </span>
                            )}
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="pt-0 flex gap-3">
                        <Button
                            variant="outline"
                            className="flex-1 font-bold h-12 rounded-xl"
                            onClick={onClose}
                            disabled={isLoading}
                        >
                            Cancel
                        </Button>
                        <Button
                            variant="destructive"
                            className="flex-2 font-black h-12 rounded-xl bg-red-600 hover:bg-red-700 shadow-lg shadow-red-600/20 gap-2"
                            onClick={() => {
                                onConfirm();
                                // onClose is usually called by the parent after mutation
                            }}
                            disabled={isLoading}
                        >
                            <Trash2 className="w-4 h-4" />
                            {isLoading ? "Deleting..." : "Delete Permanently"}
                        </Button>
                    </CardContent>
                </Card>
            </motion.div>
        </div>
    );
}

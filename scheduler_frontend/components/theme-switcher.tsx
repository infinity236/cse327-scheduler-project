"use client"

import * as React from "react"
import { Moon, Sun } from "lucide-react"
import { useTheme } from "next-themes"

import { Button } from "@/components/ui/button"

export function ThemeSwitcher() {
    const { theme, setTheme } = useTheme()

    return (
        <Button
            variant="ghost"
            size="icon"
            className={`rounded-xl w-10 h-10 transition-all overflow-hidden relative ${
                theme === "dark"
                    ? "bg-slate-900/40 border border-slate-800/60 text-slate-400 hover:text-white"
                    : "bg-white/40 border border-slate-200/60 text-slate-600 hover:text-black"
            }`}
            onClick={() => setTheme(theme === "light" ? "dark" : "light")}
        >
            <div className="relative w-full h-full flex items-center justify-center">
                <Sun className="h-[1.2rem] w-[1.2rem] rotate-0 scale-100 transition-all dark:-rotate-90 dark:scale-0" />
                <Moon className="absolute h-[1.2rem] w-[1.2rem] rotate-90 scale-0 transition-all dark:rotate-0 dark:scale-100" />
            </div>
            <span className="sr-only">Toggle theme</span>
        </Button>
    )
}

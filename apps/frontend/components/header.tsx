"use client";

import { Menu } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/useAuth";
import { Skeleton } from "@/components/ui/skeleton";

export function Header() {
  const { user, isLoading } = useAuth();

  return (
    <header className="sticky top-0 z-50 w-full border-b border-border/40 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 transition-all duration-300">
      <div className="container mx-auto px-4 h-24 flex items-center justify-between gap-6">

        {/* Logo Section */}
        <div className="flex items-center gap-3 md:gap-6">
          <Button variant="ghost" size="icon" className="md:hidden">
            <Menu className="h-6 w-6" />
          </Button>

          <a
            href="https://mam.modern-academy.edu.eg/login/index.php"
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-4 group"
          >
            <div className="relative flex h-16 w-16 items-center justify-center rounded-2xl bg-white shadow-lg shadow-primary/10 ring-1 ring-black/5 group-hover:scale-105 transition-transform duration-300">
              <img
                src="/mam-logo.png"
                alt="MAM Logo"
                className="h-12 w-12 object-contain"
              />
            </div>
            <div className="hidden md:block space-y-0.5">
              <h1 className="text-2xl font-bold leading-none tracking-tight text-foreground group-hover:text-primary transition-colors">
                Modern Academy
              </h1>
              <p className="text-sm text-muted-foreground font-medium tracking-wide">
                Student Portal
              </p>
            </div>
          </a>
        </div>

        {/* Right Actions - User Welcome */}
        <div className="flex items-center gap-4">
          {isLoading ? (
            <div className="flex flex-col items-end space-y-1">
              <Skeleton className="h-4 w-32" />
              <Skeleton className="h-3 w-20" />
            </div>
          ) : user ? (
            <>
              <div className="flex flex-col items-end">
                <h2 className="text-lg font-semibold leading-none tracking-tight text-foreground">
                  Welcome, <span className="text-primary">{user.firstName}</span>
                </h2>
                <p className="text-sm text-muted-foreground font-medium font-mono mt-1">
                  ID: {user.studentId}
                </p>
              </div>
              <span className="text-2xl animate-in fade-in zoom-in duration-500 delay-300 -translate-y-1">😊</span>
            </>
          ) : null}
        </div>
      </div>
    </header>
  );
}

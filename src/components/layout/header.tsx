"use client";

import Link from "next/link";
import { useState } from "react";
import { usePathname } from "next/navigation";
import { Button } from "@/components/ui/button";
import {
  Menu,
  X,
  Home,
  Settings,
  Mic2,
  ListMusic,
  Sparkles,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { ApiKeyDialog } from "@/components/api-key-dialog";

export function Header() {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const pathname = usePathname();

  const navigation = [
    { name: "主页", href: "/", icon: Home },
    { name: "模型管理", href: "/models", icon: ListMusic },
    { name: "文本转语音", href: "/tts", icon: Mic2 },
    { name: "设置", href: "/settings", icon: Settings },
  ];

  const isActivePath = (path: string) => {
    if (path === "/") {
      return pathname === "/";
    }
    return pathname.startsWith(path);
  };

  return (
    <header className="sticky top-0 z-50 w-full border-b border-border/50 bg-background/60 backdrop-blur-2xl shadow-sm">
      <div className="container flex h-16 max-w-6xl items-center px-4 md:px-8">
        {/* Logo */}
        <Link href="/" className="mr-8 flex items-center space-x-3 group">
          <div className="p-2.5 rounded-xl bg-gradient-to-br from-primary to-primary/80 text-primary-foreground shadow-lg group-hover:shadow-xl transition-all duration-200 group-hover:scale-105">
            <Sparkles className="h-5 w-5" />
          </div>
          <div className="flex flex-col">
            <span className="font-bold text-lg bg-gradient-to-r from-foreground to-foreground/80 bg-clip-text text-transparent">
              声音克隆
            </span>
            <span className="text-xs text-muted-foreground font-medium">
              AI Voice Clone
            </span>
          </div>
        </Link>

        {/* Desktop Navigation */}
        <nav className="hidden md:flex items-center space-x-2">
          {navigation.map((item) => {
            const isActive = isActivePath(item.href);
            return (
              <Link
                key={item.name}
                href={item.href}
                className={cn(
                  "flex items-center space-x-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors hover:bg-secondary",
                  isActive
                    ? "bg-secondary text-secondary-foreground"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                <item.icon className="h-4 w-4" />
                <span>{item.name}</span>
              </Link>
            );
          })}
        </nav>

        <div className="ml-auto flex items-center space-x-3">
          {/* API Key Dialog */}
          <div className="hidden sm:block">
            <ApiKeyDialog
              trigger={
                <Button variant="outline" size="sm">
                  <Settings className="h-4 w-4 mr-2" />
                  API 设置
                </Button>
              }
            />
          </div>

          {/* Mobile menu button */}
          <Button
            variant="ghost"
            size="sm"
            className="md:hidden"
            onClick={() => setIsMenuOpen(!isMenuOpen)}
          >
            {isMenuOpen ? (
              <X className="h-5 w-5" />
            ) : (
              <Menu className="h-5 w-5" />
            )}
          </Button>
        </div>
      </div>

      {/* Mobile Navigation */}
      {isMenuOpen && (
        <div className="md:hidden border-t bg-background/95 backdrop-blur-xl">
          <nav className="container max-w-6xl px-4 md:px-8 py-4 space-y-2">
            {navigation.map((item) => {
              const isActive = isActivePath(item.href);
              return (
                <Link
                  key={item.name}
                  href={item.href}
                  className={cn(
                    "flex items-center space-x-3 rounded-lg px-4 py-3 text-sm font-medium transition-colors",
                    isActive
                      ? "bg-secondary text-secondary-foreground"
                      : "text-muted-foreground hover:bg-secondary hover:text-foreground"
                  )}
                  onClick={() => setIsMenuOpen(false)}
                >
                  <item.icon className="h-5 w-5" />
                  <span>{item.name}</span>
                </Link>
              );
            })}

            {/* Mobile API Settings */}
            <div className="pt-2 border-t">
              <ApiKeyDialog
                trigger={
                  <Button
                    variant="ghost"
                    className="w-full justify-start h-auto p-4 text-sm font-medium text-muted-foreground hover:bg-secondary hover:text-foreground"
                  >
                    <Settings className="h-5 w-5 mr-3" />
                    API 设置
                  </Button>
                }
              />
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}

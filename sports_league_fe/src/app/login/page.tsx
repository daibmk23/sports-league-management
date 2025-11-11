"use client";

import React, { useState, useEffect } from 'react';
// We'll use window.location for navigation to ensure compatibility
// import { useRouter } from 'next/navigation'; // Removed for now
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ShieldCheck, User, Lock } from 'lucide-react';
import Image from 'next/image';

// This is the User type we'll use across the app
// we can move this to a types.ts file later
type User = {
  id: string;
  username: string;
  role: 'Player' | 'Coach' | 'Referee' | 'Administrator' | 'Medical Staff';
};

export default function LoginPage() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  
  // If a user is already stored in localStorage, auto-redirect to dashboard
  useEffect(() => {
    try {
      const existing = localStorage.getItem('sport_league_user');
      if (existing) {
        // Send them to their dashboard automatically
        window.location.href = '/dashboard';
      }
    } catch (e) {
      // ignore storage errors
    }
  }, []);
  // const router = useRouter(); // Removed for compatibility

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    //mock authentication:
    if (!username || !password) {
      setError('Please enter both username and password.');
      return;
    }

    let role: User['role'] = 'Player';
    if (username.toLowerCase().includes('admin')) {
      role = 'Administrator';
    } else if (username.toLowerCase().includes('coach')) {
      role = 'Coach';
    } else if (username.toLowerCase().includes('ref')) {
      role = 'Referee';
    } else if (username.toLocaleLowerCase().includes('med')){
      role = 'Medical Staff';
    }

    const mockUser: User = {
      id: 'user-123',
      username: username,
      role: role,
    };

    //only for now:
    // 1. Save the user to localStorage to simulate a "session"
    try {
      localStorage.setItem('sport_league_user', JSON.stringify(mockUser));
    } catch (e) {
      setError('Failed to log in. Please enable cookies and local storage.');
      return;
    }

    let dashboardPath = '/dashboard';
      switch (role) {
        case 'Referee':
          dashboardPath = 'dashboard/referee';
          break;
        case 'Coach':
          dashboardPath = 'dashboard/coach';
          break;
        case 'Administrator':
          dashboardPath = 'dashboard/admin';
          break;
        case 'Player':
          dashboardPath = 'dashboard/player';
          break;
        case 'Medical Staff':
          dashboardPath = 'dashboard/medical-staff';
          break;
        default:
    }
    window.location.href = dashboardPath;
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 p-4">
      <Card className="w-full max-w-sm">
        <CardHeader>
          <div className="flex justify-center mb-4">
            <div className="h-30 w-30 rounded-full overflow-hidden">
                <Image src="/logo.jpg" alt="League logo" width={100} height={100} className="object-cover" />
            </div>
          </div>
          <CardTitle className="text-2xl text-center">
            Sports League Management System
          </CardTitle>
          <CardDescription className="text-center">
            Please sign in to access your dashboard
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="username">Username</Label>
              <Input
                id="username"
                placeholder="e.g., admin_user"
                // A standard implementation:
                // <div className="relative">
                //   <User className="absolute left-2.5 top-2.5 h-4 w-4 text-gray-400" />
                //   <Input id="username" placeholder="e.g., admin_user" className="pl-9" />
                // </div> wrapped in a div basically
                value={username}
                onChange={(e) => setUsername(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">Password</Label>
              <Input
                id="password"
                type="password"
                placeholder="••••••••"
                // icon={<Lock className="h-4 w-4 text-gray-400" />}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>
            {error && (
              <p className="text-sm text-red-600">{error}</p>
            )}
            <Button type="submit" className="w-full">
              Sign In
            </Button>
            <p className="text-center text-sm text-gray-600 mt-3">
              Don’t have an account?{" "}
              <a
                href="/register"
                className="text-blue-600 hover:underline font-medium"
              >
                Register here
              </a>
            </p>
          </form>
        </CardContent>
        <CardFooter>
          <p className="text-xs text-center text-gray-400 w-full">
            © 2025 CS353 - Group 10
          </p>
        </CardFooter>
      </Card>
    </div>
  );
}
"use client";

import React, { useState, useEffect } from 'react';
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
import { ShieldCheck, User, Lock } from 'lucide-react'; // Added Football icon
import Image from 'next/image';

// This is the User type we'll use across the app
type UserType = {
  id: string;
  username: string;
  role: 'Player' | 'Coach' | 'Referee' | 'Administrator' | 'Medical Staff';
};

// Helper component for input with an icon
const InputWithIcon = ({ id, label, placeholder, type = 'text', value, onChange, IconComponent }: {
    id: string;
    label: string;
    placeholder: string;
    type?: string;
    value: string;
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
    IconComponent: React.ElementType;
}) => (
    <div className="space-y-2">
        <Label htmlFor={id}>{label}</Label>
        <div className="relative">
            <IconComponent className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
            <Input
                id={id}
                type={type}
                placeholder={placeholder}
                className="pl-10"
                value={value}
                onChange={onChange}
            />
        </div>
    </div>
);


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

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    //mock authentication:
    if (!username || !password) {
      setError('Please enter both username and password.');
      return;
    }

    let role: UserType['role'] = 'Player';
    if (username.toLowerCase().includes('admin')) {
      role = 'Administrator';
    } else if (username.toLowerCase().includes('coach')) {
      role = 'Coach';
    } else if (username.toLowerCase().includes('ref')) {
      role = 'Referee';
    } else if (username.toLocaleLowerCase().includes('med')){
      role = 'Medical Staff';
    }

    const mockUser: UserType = {
      id: 'user-123',
      username: username,
      role: role,
    };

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
    <div className="flex min-h-screen items-center justify-center p-4 bg-linear-to-br from-blue-50 to-blue-50">
      <Card className="w-full max-w-md shadow-2xl border-t-8 border-t-blue-600">
        <CardHeader>
          <div className="flex flex-col items-center justify-center p-4 bg-white/70 rounded-lg">
            {/* Logo area - made slightly larger and centered */}
            <div className="h-24 w-24 mb-3 relative">
                {/* Placeholder for a football-related logo if the image path is not available */}
                <Image src="/logo.jpg" alt="Logo" fill className="object-cover rounded-full" />
            </div>
            <CardTitle className="text-3xl font-extrabold text-center text-gray-800 mb-1">
              SLMS
            </CardTitle>
            <CardDescription className="text-center text-md text-gray-600">
              Sports League Management System
            </CardDescription>
          </div>
        </CardHeader>
        <CardContent>
          <CardDescription className="text-center mb-6 font-medium text-gray-700">
              Please sign in to access your dashboard
          </CardDescription>
          <form onSubmit={handleSubmit} className="space-y-6">
            <InputWithIcon
                id="username"
                label="Username"
                placeholder="e.g., coach_user"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                IconComponent={User}
            />

            <InputWithIcon
                id="password"
                label="Password"
                type="password"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                IconComponent={Lock}
            />
            
            {error && (
              <p className="text-sm text-red-600 font-medium">{error}</p>
            )}
            
            <Button type="submit" className="w-full mt-6 py-2 h-10 bg-blue-600 hover:bg-blue-700 transition-colors">
              <ShieldCheck className="h-4 w-4 mr-2" /> Sign In Securely
            </Button>
            
            <p className="text-center text-sm text-gray-600 mt-4">
              Don’t have an account?{" "}
              <a
                href="/register"
                className="text-blue-600 hover:underline font-semibold"
              >
                Register here
              </a>
            </p>
          </form>
        </CardContent>
        <CardFooter className="bg-slate-50 border-t justify-center p-3">
          <p className="text-xs text-center text-gray-500">
            © 2025 CS353 - Group 10 | All rights reserved.
          </p>
        </CardFooter>
      </Card>
    </div>
  );
}
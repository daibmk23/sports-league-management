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
import { ShieldCheck, User, Lock } from 'lucide-react';
import Image from 'next/image';
import { MOCK_USERS } from "@/lib/mock-data"; 

// FIXED: Changed 'username' to 'name' to match MOCK_USERS and Dashboard expectations
type UserType = {
  id: string;
  name: string; 
  role: 'Player' | 'Coach' | 'Referee' | 'Administrator' | 'Medical Staff';
  team?: string;
};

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
  const [inputName, setInputName] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  
  useEffect(() => {
    try {
      const existing = localStorage.getItem('sport_league_user');
      if (existing) {
        window.location.href = '/dashboard';
      }
    } catch (e) {
      // ignore
    }
  }, []);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!inputName) {
      setError('Please enter a username.');
      return;
    }

    // 1. SEARCH MOCK DATA
    const foundUser = MOCK_USERS.find(
        (u) => u.name.toLowerCase() === inputName.toLowerCase()
    );

    let userToStore: UserType;

    if (foundUser) {
        // FIXED: Mapping foundUser.name to 'name' property
        userToStore = {
            id: foundUser.id,
            name: foundUser.name, 
            role: foundUser.role,
            team: foundUser.team,
        };
    } else {
        // Fallback for random names not in mock DB
        let role: UserType['role'] = 'Player';
        if (inputName.toLowerCase().includes('admin')) role = 'Administrator';
        else if (inputName.toLowerCase().includes('coach')) role = 'Coach';
        else if (inputName.toLowerCase().includes('ref')) role = 'Referee';
        else if (inputName.toLowerCase().includes('med')) role = 'Medical Staff';

        userToStore = {
            id: 'user-generic-' + Date.now(),
            name: inputName,
            role: role,
        };
    }

    // 2. Save session
    try {
      localStorage.setItem('sport_league_user', JSON.stringify(userToStore));
    } catch (e) {
      setError('LocalStorage failed.');
      return;
    }

    // 3. Redirect
    let dashboardPath = '/dashboard';
      switch (userToStore.role) {
        case 'Referee': dashboardPath = '/dashboard/referee'; break;
        case 'Coach': dashboardPath = '/dashboard/coach'; break;
        case 'Administrator': dashboardPath = '/dashboard/admin'; break;
        case 'Player': dashboardPath = '/dashboard/player-view'; break;
        case 'Medical Staff': dashboardPath = '/dashboard/medical-staff'; break;
        default: dashboardPath = '/dashboard';
      }
    window.location.href = dashboardPath;
  };

  return (
    <div className="flex min-h-screen items-center justify-center p-4 bg-gradient-to-br from-blue-50 to-indigo-50">
      <Card className="w-full max-w-md shadow-2xl border-t-8 border-t-blue-600">
        <CardHeader>
          <div className="flex flex-col items-center justify-center p-4">
            <div className="h-24 w-24 mb-3 relative bg-gray-200 rounded-full flex items-center justify-center overflow-hidden">
                {/* Fallback if image missing */}
                <ShieldCheck className="w-12 h-12 text-gray-400"/>
            </div>
            <CardTitle className="text-3xl font-extrabold text-center text-gray-800 mb-1">
              SLMS
            </CardTitle>
            <CardDescription>Sports League Management System</CardDescription>
          </div>
        </CardHeader>
        <CardContent>
          <CardDescription className="text-center mb-6 font-medium text-gray-700 bg-yellow-50 p-2 rounded border border-yellow-200">
              Dev Hint: Login as <b>player_baris</b> or <b>emiralp ilgen</b>
          </CardDescription>
          <form onSubmit={handleSubmit} className="space-y-6">
            <InputWithIcon
                id="username"
                label="Username"
                placeholder="e.g., player_baris"
                value={inputName}
                onChange={(e) => setInputName(e.target.value)}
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
            {error && <p className="text-sm text-red-600 font-medium">{error}</p>}
            
            <Button type="submit" className="w-full mt-6 bg-blue-600 hover:bg-blue-700">
              <ShieldCheck className="h-4 w-4 mr-2" /> Sign In
            </Button>
          </form>
        </CardContent>
        <CardFooter className="bg-slate-50 border-t justify-center p-3">
          <p className="text-xs text-gray-500">© 2025 CS353 - Group 10</p>
        </CardFooter>
      </Card>
    </div>
  );
}
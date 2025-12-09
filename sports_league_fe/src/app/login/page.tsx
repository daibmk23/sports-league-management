"use client";
import Link from "next/link";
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
  const [inputUserId, setInputUserId] = useState('');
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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!inputUserId || !password) {
      setError('Please enter both email and password.');
      return;
    }

    try {
      const { default: api } = await import('@/lib/api');

      const response = await api.post('/auth/login/', {
        email: inputUserId,
        password: password
      });

      const data = response.data;

      const normalizedRole = (data.role || 'player').toLowerCase();
      // Data should contain: { token, message, role, user_id, username, email, team_id?, team_name?, league_id?, league_name? }

      const userToStore = {
        id: data.user_id || data.id || inputUserId || 'unknown-id',
        name: data.username || inputUserId,
        email: data.email,
        role: normalizedRole,
        token: data.token,
        team_id: data.team_id,
        team_name: data.team_name,
        league_id: data.league_id,
        league_name: data.league_name,
      };

      // Save session
      try {
        localStorage.setItem('sport_league_user', JSON.stringify(userToStore));
      } catch (e) {
        setError('LocalStorage failed.');
        return;
      }

      // Redirect
      let dashboardPath = '/dashboard';
      // Normalize role string comparison
      const role = userToStore.role.toLowerCase();

      if (role.includes('referee')) dashboardPath = '/dashboard/referee';
      else if (role.includes('coach')) dashboardPath = '/dashboard/coach';
      else if (role.includes('admin')) dashboardPath = '/dashboard/admin';
      else if (role.includes('medical')) dashboardPath = '/dashboard/medical-staff';
      else dashboardPath = '/dashboard/player-view'; // Default to player view

      window.location.href = dashboardPath;

    } catch (err: any) {
      console.error("Login Error:", err);
      if (err.response && err.response.data && err.response.data.error) {
        setError(err.response.data.error);
      } else {
        setError('Login failed. Please check backend connection.');
      }
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center p-4 bg-gradient-to-br from-blue-50 to-indigo-50">
      <Card className="w-full max-w-md shadow-2xl border-t-8 border-t-blue-600">
        <CardHeader>
          <div className="flex flex-col items-center justify-center p-4">
            <div className="h-24 w-24 mb-3 relative bg-gray-200 rounded-full flex items-center justify-center overflow-hidden">
              {/* Fallback if image missing */}
              <ShieldCheck className="w-12 h-12 text-gray-400" />
            </div>
            <CardTitle className="text-3xl font-extrabold text-center text-gray-800 mb-1">
              SLMS
            </CardTitle>
            <CardDescription>Sports League Management System</CardDescription>
          </div>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-6">
            <InputWithIcon
              id="email"
              label="Email"
              placeholder="e.g., admin@league.com"
              value={inputUserId}
              onChange={(e) => setInputUserId(e.target.value)}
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

            <div className="text-xs text-gray-500 bg-gray-50 p-3 rounded-md">
              <p className="font-medium mb-1">Test Accounts (password: 123456):</p>
              <p>Admin: admin@league.com</p>
              <p>Coach: coach.gs@mail.com</p>
              <p>Medical: med.gs@mail.com</p>
              <p>Referee: ref1@mail.com</p>
              <p>Player: muslera@mail.com</p>
            </div>

            <Button type="submit" className="w-full mt-6 bg-blue-600 hover:bg-blue-700">
              <ShieldCheck className="h-4 w-4 mr-2" /> Sign In
            </Button>
          </form>
        </CardContent>
        <CardFooter className="bg-slate-50 border-t justify-between p-3 text-xs text-gray-500">
          <p>© 2025 CS353 - Group 10</p>
            <div>
                Don&apos;t have an account?{" "}
              <Link href="/register" className="text-blue-600 hover:underline">
                Register
              </Link>
            </div>
        </CardFooter>
      </Card>
    </div>
  );
}

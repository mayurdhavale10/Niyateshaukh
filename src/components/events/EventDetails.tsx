'use client';

import React, { useState } from 'react';
import { Lora } from 'next/font/google';
import TicketUI from './ticketui';

const lora = Lora({ subsets: ['latin'], weight: ['400', '600', '700'] });

type Props = {
  eventId?: string;
  eventName?: string;
  eventDate?: string;
  eventTime?: string;
  venue?: string;
};

type SuccessReg = {
  _id: string;
  userId: string;
  qrCode: string;
  name: string;
  registrationType: 'audience' | 'performer';
};

export default function EventDetails({ 
  eventId, 
  eventName,
  eventDate,
  eventTime,
  venue
}: Props) {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState<SuccessReg | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [alreadyRegistered, setAlreadyRegistered] = useState(false);

  // ✅ Phone validation function
  function validatePhone(phoneNumber: string): boolean {
    // Remove all spaces, dashes, and other non-digit characters except '+'
    const cleanedPhone = phoneNumber.replace(/[\s\-()]/g, '');
    
    // Indian phone number patterns:
    // 1. 10 digits: 9876543210
    // 2. With country code: +919876543210 or 919876543210
    // 3. With 0 prefix: 09876543210
    
    const patterns = [
      /^[6-9]\d{9}$/,           // 10 digits starting with 6-9
      /^\+91[6-9]\d{9}$/,       // +91 followed by 10 digits
      /^91[6-9]\d{9}$/,         // 91 followed by 10 digits
      /^0[6-9]\d{9}$/,          // 0 followed by 10 digits
    ];
    
    return patterns.some(pattern => pattern.test(cleanedPhone));
  }

  // ✅ Email validation function
  function validateEmail(email: string): boolean {
    if (!email) return true; // Email is optional
    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailPattern.test(email);
  }

  // ✅ Handle phone input (allow only digits, +, and limit length)
  function handlePhoneChange(value: string) {
    // Allow only digits, +, spaces, dashes, and parentheses
    const cleaned = value.replace(/[^\d+\s\-()]/g, '');
    // Limit to reasonable length (max 15 chars for international format)
    if (cleaned.length <= 15) {
      setPhone(cleaned);
    }
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setAlreadyRegistered(false);

    if (!eventId) {
      setError('Event unavailable right now.');
      return;
    }

    // ✅ Name validation
    if (!name.trim()) {
      setError('Please enter your name.');
      return;
    }

    if (name.trim().length < 2) {
      setError('Name must be at least 2 characters long.');
      return;
    }

    // ✅ Phone validation
    if (!phone.trim()) {
      setError('Please enter your phone number.');
      return;
    }

    if (!validatePhone(phone)) {
      setError('Please enter a valid Indian phone number (10 digits starting with 6-9).');
      return;
    }

    // ✅ Email validation (optional but must be valid if provided)
    if (email.trim() && !validateEmail(email)) {
      setError('Please enter a valid email address.');
      return;
    }

    setLoading(true);
    try {
      const res = await fetch('/api/registrations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          eventId,
          name: name.trim(),
          phone: phone.trim(),
          email: email.trim() || undefined,
          registrationType: 'audience',
        }),
      });
      const data = await res.json();
      
      // Check if this is an existing registration
      if (data.alreadyRegistered) {
        const r = data.registration;
        setSuccess({
          _id: r._id,
          userId: r.userId,
          qrCode: r.qrCode,
          name: r.name,
          registrationType: r.registrationType,
        });
        setAlreadyRegistered(true);
        return;
      }
      
      if (!res.ok) throw new Error(data?.error || 'Failed to register');

      const r = data.registration;
      setSuccess({
        _id: r._id,
        userId: r.userId,
        qrCode: r.qrCode,
        name: r.name,
        registrationType: r.registrationType,
      });
    } catch (err: any) {
      setError(err.message || 'Something went wrong');
    } finally {
      setLoading(false);
    }
  }

  function downloadTicket() {
    if (!success?.qrCode) return;
    const link = document.createElement('a');
    link.href = success.qrCode;
    link.download = `${success.userId}.png`;
    link.click();
  }

  function resetForm() {
    setSuccess(null);
    setAlreadyRegistered(false);
    setName('');
    setPhone('');
    setEmail('');
    setError(null);
  }

  async function handleEmailTicket() {
    if (!success || !email) return;
    try {
      await fetch('/api/send-ticket', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: success.userId,
          email,
        }),
      });
      alert('Ticket emailed!');
    } catch {
      alert('Email failed');
    }
  }

  return (
    <section className={`mt-12 w-full relative ${lora.className}`}>
      <h3 className="text-2xl md:text-3xl font-semibold mb-6 text-center bg-gradient-to-r from-white to-purple-200 bg-clip-text text-transparent">
        ENTER YOUR DETAILS FOR TICKETS
      </h3>

      {!success ? (
        <form onSubmit={onSubmit} className="space-y-5">
          {/* Name */}
          <div>
            <label className="block text-sm mb-2 opacity-90 font-medium text-white">Name</label>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded-2xl bg-white/[0.08] backdrop-blur-sm border border-white/20 px-4 py-3 outline-none text-white placeholder-gray-400 focus:bg-white/[0.12] focus:border-purple-400/50 transition-all duration-300 shadow-inner"
              placeholder="Your full name"
              maxLength={100}
            />
          </div>

          {/* Phone */}
          <div>
            <label className="block text-sm mb-2 opacity-90 font-medium text-white">Phone Number</label>
            <input
              type="tel"
              value={phone}
              onChange={(e) => handlePhoneChange(e.target.value)}
              className="w-full rounded-2xl bg-white/[0.08] backdrop-blur-sm border border-white/20 px-4 py-3 outline-none text-white placeholder-gray-400 focus:bg-white/[0.12] focus:border-purple-400/50 transition-all duration-300 shadow-inner"
              placeholder="9876543210 or +919876543210"
            />
            <p className="text-xs text-gray-400 mt-1.5">Enter 10-digit Indian mobile number</p>
          </div>

          {/* Email (optional) */}
          <div>
            <label className="block text-sm mb-2 opacity-90 font-medium text-white">Email (optional)</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-2xl bg-white/[0.08] backdrop-blur-sm border border-white/20 px-4 py-3 outline-none text-white placeholder-gray-400 focus:bg-white/[0.12] focus:border-purple-400/50 transition-all duration-300 shadow-inner"
              placeholder="you@example.com"
            />
          </div>

          {/* Error */}
          {error && (
            <div className="rounded-xl bg-red-500/10 border border-red-400/30 backdrop-blur-sm px-4 py-3 animate-in fade-in slide-in-from-top-1 duration-200">
              <p className="text-red-300 text-sm">{error}</p>
            </div>
          )}

          {/* Submit */}
          <div className="pt-2">
            <button
              type="submit"
              disabled={loading}
              className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-purple-600 to-purple-700 hover:from-purple-500 hover:to-purple-600 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-300 font-semibold shadow-lg shadow-purple-500/30 hover:shadow-purple-500/50 hover:scale-[1.02] active:scale-[0.98] text-white"
            >
              {loading ? 'Generating Ticket…' : 'Generate Ticket'}
            </button>
          </div>
        </form>
      ) : (
        <TicketUI
          userId={success.userId}
          name={success.name}
          registrationType={success.registrationType}
          qrCode={success.qrCode}
          eventName={eventName}
          email={email}
          onDownload={downloadTicket}
          onEmailTicket={email ? handleEmailTicket : undefined}
          onRegisterAnother={resetForm}
          alreadyRegistered={alreadyRegistered}
          eventDate={eventDate}
          eventTime={eventTime}
          venue={venue}
        />
      )}
    </section>
  );
}
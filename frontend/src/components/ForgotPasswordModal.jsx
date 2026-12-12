import React, { useState, useEffect } from 'react';
import {
  Mail,
  Lock,
  KeyRound,
  Eye,
  EyeOff,
  CheckCircle2,
  AlertCircle,
  X,
  ArrowRight,
  RefreshCw,
  ShieldCheck
} from 'lucide-react';
import {
  authRequestPasswordResetOtp,
  authVerifyPasswordResetOtp,
  authResetPassword
} from '../services/api';
import { isValidGmail, validatePasswordStrength } from '../utils/validators';
import { extractApiError } from '../context/AuthContext';

export default function ForgotPasswordModal({ isOpen, onClose, initialEmail = '', onPasswordResetSuccess, lightTheme = false }) {
  // Steps: 'request' | 'verify' | 'reset' | 'success'
  const [step, setStep] = useState('request');
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [resetToken, setResetToken] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [infoMessage, setInfoMessage] = useState('');

  // Resend cooldown timer
  const [countdown, setCountdown] = useState(0);

  useEffect(() => {
    if (isOpen) {
      setStep('request');
      setEmail(initialEmail || '');
      setOtp('');
      setResetToken('');
      setNewPassword('');
      setConfirmPassword('');
      setErrorMessage('');
      setInfoMessage('');
      setCountdown(0);
    }
  }, [isOpen, initialEmail]);

  useEffect(() => {
    let timer;
    if (countdown > 0) {
      timer = setTimeout(() => setCountdown(countdown - 1), 1000);
    }
    return () => clearTimeout(timer);
  }, [countdown]);

  if (!isOpen) return null;

  // Step 1: Send OTP to registered Gmail
  const handleRequestOtp = async (e) => {
    if (e) e.preventDefault();
    setErrorMessage('');
    setInfoMessage('');

    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail) {
      setErrorMessage('Please enter your registered Gmail address.');
      return;
    }

    if (!isValidGmail(cleanEmail)) {
      setErrorMessage('A valid Gmail address (ending in @gmail.com) is required.');
      return;
    }

    setIsLoading(true);
    try {
      const res = await authRequestPasswordResetOtp(cleanEmail);
      setIsLoading(false);
      if (res.success) {
        setStep('verify');
        setCountdown(60);
        setInfoMessage(res.message || `Verification code sent to ${cleanEmail}.`);
      } else {
        setErrorMessage(res.message || 'Unable to dispatch verification code. Please try again.');
      }
    } catch (err) {
      setIsLoading(false);
      setErrorMessage(extractApiError(err, 'Failed to send OTP code.'));
    }
  };

  // Step 2: Verify OTP
  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    setErrorMessage('');
    setInfoMessage('');

    const cleanOtp = otp.trim();
    if (!cleanOtp || cleanOtp.length !== 6) {
      setErrorMessage('Please enter the complete 6-digit verification code.');
      return;
    }

    setIsLoading(true);
    try {
      const res = await authVerifyPasswordResetOtp(email.trim().toLowerCase(), cleanOtp);
      setIsLoading(false);
      if (res.success && res.resetToken) {
        setResetToken(res.resetToken);
        setStep('reset');
        setInfoMessage('Code verified! Please enter your new password.');
      } else {
        setErrorMessage(res.message || 'Invalid verification code.');
      }
    } catch (err) {
      setIsLoading(false);
      setErrorMessage(extractApiError(err, 'Invalid verification code.'));
    }
  };

  // Step 3: Set New Password
  const handleResetPassword = async (e) => {
    e.preventDefault();
    setErrorMessage('');
    setInfoMessage('');

    const pwdCheck = validatePasswordStrength(newPassword, email);
    if (!pwdCheck.valid) {
      setErrorMessage(pwdCheck.error);
      return;
    }

    if (newPassword !== confirmPassword) {
      setErrorMessage('Passwords do not match. Please verify your entries.');
      return;
    }

    setIsLoading(true);
    try {
      const res = await authResetPassword(email.trim().toLowerCase(), resetToken, newPassword);
      setIsLoading(false);
      if (res.success) {
        setStep('success');
        if (onPasswordResetSuccess) {
          onPasswordResetSuccess(email.trim().toLowerCase(), newPassword);
        }
      } else {
        setErrorMessage(res.message || 'Password update failed.');
      }
    } catch (err) {
      setIsLoading(false);
      setErrorMessage(extractApiError(err, 'Failed to update password.'));
    }
  };

  return (
    <div className={`fixed inset-0 z-50 flex items-center justify-center p-4 backdrop-blur-sm animate-fadeIn ${lightTheme ? 'bg-slate-900/40' : 'bg-black/80'}`}>
      <div
        className={`relative rounded-3xl max-w-md w-full p-6 sm:p-8 space-y-5 border ${
          lightTheme
            ? 'bg-white border-emerald-200 text-slate-900 shadow-2xl'
            : 'bg-[#0c0620]/95 backdrop-blur-2xl text-gray-100 shadow-[0_20px_60px_rgba(0,0,0,0.9),0_0_35px_rgba(147,51,234,0.35)] border-purple-500/40'
        }`}
      >
        
        {/* Close Button */}
        <button
          onClick={onClose}
          className={`absolute top-5 right-5 p-1.5 rounded-full transition-colors cursor-pointer ${
            lightTheme
              ? 'text-slate-400 hover:text-slate-800 hover:bg-emerald-50'
              : 'text-gray-400 hover:text-white hover:bg-purple-950/60'
          }`}
          title="Close"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Top Header Badge */}
        <div className="text-center space-y-1">
          <div
            className={`w-14 h-14 mx-auto rounded-2xl border-2 flex items-center justify-center ${
              lightTheme
                ? 'bg-emerald-50 border-emerald-200 text-emerald-700 shadow-xs'
                : 'bg-[#140b2e] border-purple-500/60 text-purple-300 shadow-[0_0_20px_rgba(168,85,247,0.5)]'
            }`}
          >
            {step === 'success' ? (
              <CheckCircle2 className={`w-7 h-7 stroke-[2.4] ${lightTheme ? 'text-emerald-600' : 'text-emerald-400'}`} />
            ) : step === 'reset' ? (
              <KeyRound className="w-7 h-7 stroke-[2.4]" />
            ) : (
              <ShieldCheck className="w-7 h-7 stroke-[2.4]" />
            )}
          </div>
          <h3 className={`text-xl sm:text-2xl font-black tracking-tight ${lightTheme ? 'text-slate-900' : 'text-white'}`}>
            {step === 'request' && 'Reset Password'}
            {step === 'verify' && 'Verify 6-Digit OTP'}
            {step === 'reset' && 'Create New Password'}
            {step === 'success' && 'Password Updated!'}
          </h3>
          <p className={`text-xs max-w-xs mx-auto ${lightTheme ? 'text-slate-600' : 'text-gray-400'}`}>
            {step === 'request' && 'Enter your registered Gmail to receive an instant verification code.'}
            {step === 'verify' && `We dispatched a 6-digit code to ${email}`}
            {step === 'reset' && 'Choose a secure new password for your account.'}
            {step === 'success' && 'Your account credentials have been successfully updated.'}
          </p>
        </div>

        {/* Alerts */}
        {errorMessage && (
          <div
            className={`p-3 rounded-xl border text-xs flex items-center gap-2 animate-fadeIn ${
              lightTheme
                ? 'bg-red-50 border-red-200 text-red-700'
                : 'bg-red-950/60 border-red-500/40 text-red-300'
            }`}
          >
            <AlertCircle className={`w-4 h-4 flex-shrink-0 ${lightTheme ? 'text-red-600' : 'text-red-400'}`} />
            <span>{errorMessage}</span>
          </div>
        )}

        {infoMessage && step !== 'success' && (
          <div
            className={`p-3 rounded-xl border text-xs flex items-center gap-2 animate-fadeIn ${
              lightTheme
                ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                : 'bg-purple-950/60 border-purple-500/40 text-purple-200'
            }`}
          >
            <CheckCircle2 className={`w-4 h-4 flex-shrink-0 ${lightTheme ? 'text-emerald-600' : 'text-purple-400'}`} />
            <span>{infoMessage}</span>
          </div>
        )}

        {/* Real-World Email Dispatch Notice */}
        {step === 'verify' && (
          <div
            className={`p-3 rounded-xl border text-xs flex items-start gap-2.5 animate-fadeIn ${
              lightTheme
                ? 'bg-emerald-50/75 border-emerald-200 text-emerald-900'
                : 'bg-emerald-950/50 border-emerald-500/40 text-emerald-200'
            }`}
          >
            <Mail className={`w-4 h-4 flex-shrink-0 mt-0.5 ${lightTheme ? 'text-emerald-700' : 'text-emerald-400'}`} />
            <div>
              <p className={`font-semibold ${lightTheme ? 'text-emerald-900' : 'text-emerald-300'}`}>Verification Email Dispatched</p>
              <p className={`text-[11px] leading-relaxed mt-0.5 ${lightTheme ? 'text-slate-600' : 'text-gray-300'}`}>
                Check your Gmail inbox for the 6-digit code from <strong>AlliumAI Account Security</strong>. Enter the code in the box below to reset your password.
              </p>
            </div>
          </div>
        )}

        {/* STEP 1: Request OTP Form */}
        {step === 'request' && (
          <form onSubmit={handleRequestOtp} className="space-y-4">
            <div>
              <label className={`block text-xs font-semibold mb-1.5 ${lightTheme ? 'text-slate-700' : 'text-gray-300'}`}>
                Registered Gmail Address
              </label>
              <div className="relative">
                <Mail className={`w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none ${lightTheme ? 'text-slate-400' : 'text-purple-400/80'}`} />
                <input
                  type="email"
                  required
                  placeholder="grower@gmail.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className={`w-full pl-10 pr-4 py-2.5 sm:py-3 rounded-xl border text-sm focus:outline-none transition-all ${
                    lightTheme
                      ? 'border-emerald-200 bg-emerald-50/40 text-slate-900 placeholder-slate-400 focus:bg-white focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20'
                      : 'border-purple-500/30 bg-[#160d30]/90 text-white placeholder-gray-400 focus:border-purple-400 focus:ring-1 focus:ring-purple-400'
                  }`}
                  autoFocus
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className={`w-full py-3 rounded-full text-white font-bold text-sm flex items-center justify-center gap-2 transition-all cursor-pointer disabled:opacity-70 ${
                lightTheme
                  ? 'light-glow-btn'
                  : 'bg-gradient-to-r from-[#7c3aed] via-[#9333ea] to-[#a855f7] hover:brightness-110 shadow-[0_0_20px_rgba(147,51,234,0.6)]'
              }`}
            >
              {isLoading ? (
                <div className="flex items-center gap-2">
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  <span>Sending code...</span>
                </div>
              ) : (
                <>
                  <span>Send Verification Code</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>
        )}

        {/* STEP 2: Verify OTP Form */}
        {step === 'verify' && (
          <form onSubmit={handleVerifyOtp} className="space-y-4">
            <div>
              <label className={`block text-xs font-semibold mb-1.5 text-center ${lightTheme ? 'text-slate-700' : 'text-gray-300'}`}>
                Enter 6-Digit Code
              </label>
              <input
                type="text"
                maxLength={6}
                required
                placeholder="••••••"
                value={otp}
                onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
                className={`w-full py-3 px-4 rounded-xl border-2 text-center text-2xl font-mono font-bold tracking-[0.5em] focus:outline-none transition-all ${
                  lightTheme
                    ? 'border-emerald-300 bg-emerald-50/50 text-slate-900 placeholder-slate-400 focus:bg-white focus:border-emerald-500'
                    : 'border-purple-400 text-white placeholder-gray-500 focus:border-purple-300 bg-purple-950/30 shadow-inner'
                }`}
                autoFocus
              />
            </div>

            <div className={`flex items-center justify-between text-xs pt-1 ${lightTheme ? 'text-slate-600' : 'text-gray-400'}`}>
              <button
                type="button"
                onClick={() => setStep('request')}
                className={`hover:underline cursor-pointer ${lightTheme ? 'text-slate-600 hover:text-emerald-700' : 'text-gray-400 hover:text-purple-300'}`}
              >
                Change Email
              </button>
              
              <button
                type="button"
                disabled={countdown > 0 || isLoading}
                onClick={handleRequestOtp}
                className={`font-semibold hover:underline flex items-center gap-1 disabled:opacity-50 cursor-pointer ${lightTheme ? 'text-emerald-700' : 'text-purple-400'}`}
              >
                <RefreshCw className={`w-3 h-3 ${isLoading ? 'animate-spin' : ''}`} />
                {countdown > 0 ? `Resend in ${countdown}s` : 'Resend Code'}
              </button>
            </div>

            <button
              type="submit"
              disabled={isLoading || otp.length !== 6}
              className={`w-full py-3 rounded-full text-white font-bold text-sm flex items-center justify-center gap-2 transition-all cursor-pointer disabled:opacity-50 ${
                lightTheme
                  ? 'light-glow-btn'
                  : 'bg-gradient-to-r from-[#7c3aed] via-[#9333ea] to-[#a855f7] hover:brightness-110 shadow-[0_0_20px_rgba(147,51,234,0.6)]'
              }`}
            >
              {isLoading ? (
                <div className="flex items-center gap-2">
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  <span>Verifying...</span>
                </div>
              ) : (
                <>
                  <ShieldCheck className="w-4 h-4" />
                  <span>Verify & Proceed</span>
                </>
              )}
            </button>
          </form>
        )}

        {/* STEP 3: Reset Password Form */}
        {step === 'reset' && (
          <form onSubmit={handleResetPassword} className="space-y-3.5">
            <div>
              <label className={`block text-xs font-semibold mb-1 ${lightTheme ? 'text-slate-700' : 'text-gray-300'}`}>
                New Password
              </label>
              <div className="relative">
                <Lock className={`w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none ${lightTheme ? 'text-slate-400' : 'text-purple-400/80'}`} />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  placeholder="8+ chars (A-Z, a-z, 0-9)"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className={`w-full pl-10 pr-10 py-2.5 rounded-xl border text-sm focus:outline-none transition-all font-mono ${
                    lightTheme
                      ? 'border-emerald-200 bg-emerald-50/40 text-slate-900 placeholder-slate-400 focus:bg-white focus:border-emerald-500'
                      : 'border-purple-500/30 bg-[#160d30]/90 text-white placeholder-gray-400 focus:border-purple-400'
                  }`}
                  autoFocus
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className={`absolute right-3 top-1/2 -translate-y-1/2 p-1 cursor-pointer ${lightTheme ? 'text-slate-400 hover:text-emerald-700' : 'text-gray-400 hover:text-purple-300'}`}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div>
              <label className={`block text-xs font-semibold mb-1 ${lightTheme ? 'text-slate-700' : 'text-gray-300'}`}>
                Confirm New Password
              </label>
              <div className="relative">
                <Lock className={`w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none ${lightTheme ? 'text-slate-400' : 'text-purple-400/80'}`} />
                <input
                  type={showConfirmPassword ? 'text' : 'password'}
                  required
                  placeholder="Re-enter new password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className={`w-full pl-10 pr-10 py-2.5 rounded-xl border text-sm focus:outline-none transition-all font-mono ${
                    lightTheme
                      ? 'border-emerald-200 bg-emerald-50/40 text-slate-900 placeholder-slate-400 focus:bg-white focus:border-emerald-500'
                      : 'border-purple-500/30 bg-[#160d30]/90 text-white placeholder-gray-400 focus:border-purple-400'
                  }`}
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  className={`absolute right-3 top-1/2 -translate-y-1/2 p-1 cursor-pointer ${lightTheme ? 'text-slate-400 hover:text-emerald-700' : 'text-gray-400 hover:text-purple-300'}`}
                >
                  {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className={`w-full py-3 rounded-full text-white font-bold text-sm flex items-center justify-center gap-2 transition-all cursor-pointer disabled:opacity-70 mt-2 ${
                lightTheme
                  ? 'light-glow-btn'
                  : 'bg-gradient-to-r from-[#7c3aed] via-[#9333ea] to-[#a855f7] hover:brightness-110 shadow-[0_0_20px_rgba(147,51,234,0.6)]'
              }`}
            >
              {isLoading ? (
                <div className="flex items-center gap-2">
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  <span>Updating password...</span>
                </div>
              ) : (
                <>
                  <KeyRound className="w-4 h-4" />
                  <span>Update Password</span>
                </>
              )}
            </button>
          </form>
        )}

        {/* STEP 4: Success View */}
        {step === 'success' && (
          <div className="space-y-4 pt-2 text-center">
            <div
              className={`p-4 rounded-2xl border text-xs space-y-1 ${
                lightTheme
                  ? 'bg-emerald-50 border-emerald-200 text-slate-700'
                  : 'bg-purple-950/60 border-purple-500/40 text-purple-200'
              }`}
            >
              <p className={`font-bold text-sm ${lightTheme ? 'text-emerald-700' : 'text-emerald-400'}`}>Password Reset Successful!</p>
              <p className={lightTheme ? 'text-slate-600' : 'text-gray-300'}>
                You can now log in using your newly set password and registered Gmail address.
              </p>
            </div>

            <button
              type="button"
              onClick={onClose}
              className={`w-full py-3 rounded-full text-white font-bold text-sm transition-all cursor-pointer ${
                lightTheme
                  ? 'light-glow-btn'
                  : 'bg-gradient-to-r from-[#7c3aed] via-[#9333ea] to-[#a855f7] hover:brightness-110 shadow-[0_0_20px_rgba(147,51,234,0.6)]'
              }`}
            >
              Back to Login
            </button>
          </div>
        )}

      </div>
    </div>
  );
}

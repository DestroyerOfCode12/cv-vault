import { useState } from 'react';
import { Sparkles, Mail, Lock, User, ArrowRight, CheckCircle } from 'lucide-react';
import { useAppStore } from '../store/useAppStore';
import { Button } from '../components/ui/Button';

type AuthStep = 'landing' | 'signup-email' | 'signup-password' | 'signup-name' | 'welcome' | 'signin-email' | 'signin-password';

export function Auth() {
  const { setUser } = useAppStore();
  const [authStep, setAuthStep] = useState<AuthStep>('landing');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [passwordStrength, setPasswordStrength] = useState<'weak' | 'medium' | 'strong'>('weak');

  const calculatePasswordStrength = (pwd: string) => {
    if (pwd.length < 8) return 'weak';
    if (/[A-Z]/.test(pwd) && /[0-9]/.test(pwd)) return 'strong';
    return 'medium';
  };

  const handlePasswordChange = (pwd: string) => {
    setPassword(pwd);
    setPasswordStrength(calculatePasswordStrength(pwd));
  };

  const handleSignupEmail = () => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (emailRegex.test(email)) {
      setAuthStep('signup-password');
    } else {
      alert('Please enter a valid email address');
    }
  };

  const handleSignupPassword = () => {
    if (password.length >= 8) {
      setAuthStep('signup-name');
    }
  };

  const handleSignupName = () => {
    if (fullName.trim().length > 0) {
      // Create user account
      const newUser = {
        id: Math.random().toString(36).substr(2, 9),
        email,
        fullName,
        createdAt: new Date().toISOString(),
      };
      setUser(newUser);
      setAuthStep('welcome');
    }
  };

  const handleSigninEmail = () => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (emailRegex.test(email)) {
      setAuthStep('signin-password');
    } else {
      alert('Please enter a valid email address');
    }
  };

  const handleSigninPassword = () => {
    if (password.length >= 6) {
      // Sign in - load existing user
      const signinUser = {
        id: Math.random().toString(36).substr(2, 9),
        email,
        fullName: email.split('@')[0], // Use email prefix as name if not available
        createdAt: new Date().toISOString(),
      };
      setUser(signinUser);
      setAuthStep('welcome');
    } else {
      alert('Password must be at least 6 characters');
    }
  };

  if (authStep === 'landing') {
    return (
      <div className="min-h-screen bg-gradient-to-br from-base via-surface to-base flex flex-col items-center justify-center px-4">
        <div className="max-w-md w-full text-center">
          {/* Logo */}
          <div className="mb-8">
            <div className="w-16 h-16 rounded-2xl bg-accent flex items-center justify-center mx-auto mb-4">
              <Sparkles className="w-8 h-8 text-white" />
            </div>
            <h1 className="text-4xl font-bold text-text-primary mb-2">ResumeEngine</h1>
            <p className="text-text-secondary">Your AI-Powered CV Vault</p>
          </div>

          {/* Value Props */}
          <div className="space-y-4 mb-12">
            <div className="flex items-center gap-3">
              <CheckCircle className="w-5 h-5 text-success flex-shrink-0" />
              <p className="text-text-primary text-sm">Validate your CV in minutes</p>
            </div>
            <div className="flex items-center gap-3">
              <CheckCircle className="w-5 h-5 text-success flex-shrink-0" />
              <p className="text-text-primary text-sm">AI-powered profile enrichment</p>
            </div>
            <div className="flex items-center gap-3">
              <CheckCircle className="w-5 h-5 text-success flex-shrink-0" />
              <p className="text-text-primary text-sm">Tailor resumes to job postings</p>
            </div>
          </div>

          {/* CTA */}
          <Button className="w-full mb-3" onClick={() => setAuthStep('signup-email')}>
            Create Account
            <ArrowRight size={16} />
          </Button>
          <p className="text-text-secondary text-sm">
            Have an account?{' '}
            <button
              onClick={() => setAuthStep('signin-email')}
              className="text-accent hover:text-accent-light transition-colors"
            >
              Sign in
            </button>
          </p>
        </div>

        {/* Footer */}
        <div className="absolute bottom-6 text-center text-xs text-text-secondary">
          <p>🚀 Powered by Claude AI</p>
        </div>
      </div>
    );
  }

  if (authStep === 'signup-email') {
    return (
      <div className="min-h-screen bg-gradient-to-br from-base via-surface to-base flex flex-col items-center justify-center px-4">
        <div className="max-w-md w-full">
          <div className="mb-8">
            <h2 className="text-2xl font-bold text-text-primary mb-2">Create your account</h2>
            <p className="text-text-secondary text-sm">Step 1 of 3</p>
          </div>

          <div className="bg-surface rounded-2xl border border-border p-6">
            <label className="block text-sm text-text-secondary mb-2">Email address</label>
            <input
              type="email"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && handleSignupEmail()}
              className="w-full bg-elevated border border-border rounded-xl px-4 py-3 text-text-primary placeholder:text-text-secondary mb-4 focus:outline-none focus:border-accent"
              autoFocus
            />
            <Button
              className="w-full"
              onClick={handleSignupEmail}
              disabled={!email.includes('@')}
            >
              Continue
              <ArrowRight size={16} />
            </Button>
            <button
              onClick={() => setAuthStep('landing')}
              className="w-full text-text-secondary hover:text-text-primary text-sm mt-3 transition-colors"
            >
              ← Back
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (authStep === 'signup-password') {
    return (
      <div className="min-h-screen bg-gradient-to-br from-base via-surface to-base flex flex-col items-center justify-center px-4">
        <div className="max-w-md w-full">
          <div className="mb-8">
            <h2 className="text-2xl font-bold text-text-primary mb-2">Create a password</h2>
            <p className="text-text-secondary text-sm">Step 2 of 3</p>
          </div>

          <div className="bg-surface rounded-2xl border border-border p-6">
            <label className="block text-sm text-text-secondary mb-2">Password</label>
            <input
              type="password"
              placeholder="••••••••"
              value={password}
              onChange={(e) => handlePasswordChange(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && handleSignupPassword()}
              className="w-full bg-elevated border border-border rounded-xl px-4 py-3 text-text-primary placeholder:text-text-secondary mb-3 focus:outline-none focus:border-accent"
              autoFocus
            />

            {/* Strength Indicator */}
            <div className="mb-4">
              <div className="flex gap-1 mb-2">
                <div
                  className={`h-1 flex-1 rounded-full ${
                    passwordStrength === 'weak'
                      ? 'bg-danger'
                      : passwordStrength === 'medium'
                      ? 'bg-warning'
                      : 'bg-success'
                  }`}
                />
                <div
                  className={`h-1 flex-1 rounded-full ${
                    ['medium', 'strong'].includes(passwordStrength) ? 'bg-success' : 'bg-border'
                  }`}
                />
                <div
                  className={`h-1 flex-1 rounded-full ${
                    passwordStrength === 'strong' ? 'bg-success' : 'bg-border'
                  }`}
                />
              </div>
              <p className="text-xs text-text-secondary">
                {passwordStrength === 'weak'
                  ? 'Weak — at least 8 characters'
                  : passwordStrength === 'medium'
                  ? 'Medium — add uppercase & numbers for strong'
                  : 'Strong password ✓'}
              </p>
            </div>

            <Button
              className="w-full"
              onClick={handleSignupPassword}
              disabled={password.length < 8}
            >
              Continue
              <ArrowRight size={16} />
            </Button>
            <button
              onClick={() => setAuthStep('signup-email')}
              className="w-full text-text-secondary hover:text-text-primary text-sm mt-3 transition-colors"
            >
              ← Back
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (authStep === 'signup-name') {
    return (
      <div className="min-h-screen bg-gradient-to-br from-base via-surface to-base flex flex-col items-center justify-center px-4">
        <div className="max-w-md w-full">
          <div className="mb-8">
            <h2 className="text-2xl font-bold text-text-primary mb-2">What's your name?</h2>
            <p className="text-text-secondary text-sm">Step 3 of 3</p>
          </div>

          <div className="bg-surface rounded-2xl border border-border p-6">
            <label className="block text-sm text-text-secondary mb-2">Full name</label>
            <input
              type="text"
              placeholder="John Doe"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && handleSignupName()}
              className="w-full bg-elevated border border-border rounded-xl px-4 py-3 text-text-primary placeholder:text-text-secondary mb-4 focus:outline-none focus:border-accent"
              autoFocus
            />
            <Button
              className="w-full"
              onClick={handleSignupName}
              disabled={fullName.trim().length === 0}
            >
              Create Account
              <ArrowRight size={16} />
            </Button>
            <button
              onClick={() => setAuthStep('signup-password')}
              className="w-full text-text-secondary hover:text-text-primary text-sm mt-3 transition-colors"
            >
              ← Back
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (authStep === 'signin-email') {
    return (
      <div className="min-h-screen bg-gradient-to-br from-base via-surface to-base flex flex-col items-center justify-center px-4">
        <div className="max-w-md w-full">
          <div className="mb-8">
            <h2 className="text-2xl font-bold text-text-primary mb-2">Sign in to ResumeEngine</h2>
            <p className="text-text-secondary text-sm">Enter your email to get started</p>
          </div>

          <div className="bg-surface rounded-2xl border border-border p-6">
            <label className="block text-sm text-text-secondary mb-2">Email address</label>
            <input
              type="email"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && handleSigninEmail()}
              className="w-full bg-elevated border border-border rounded-xl px-4 py-3 text-text-primary placeholder:text-text-secondary mb-4 focus:outline-none focus:border-accent"
              autoFocus
            />
            <Button
              className="w-full"
              onClick={handleSigninEmail}
              disabled={!email.includes('@')}
            >
              Continue
              <ArrowRight size={16} />
            </Button>
            <button
              onClick={() => {
                setAuthStep('landing');
                setEmail('');
                setPassword('');
              }}
              className="w-full text-text-secondary hover:text-text-primary text-sm mt-3 transition-colors"
            >
              ← Back
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (authStep === 'signin-password') {
    return (
      <div className="min-h-screen bg-gradient-to-br from-base via-surface to-base flex flex-col items-center justify-center px-4">
        <div className="max-w-md w-full">
          <div className="mb-8">
            <h2 className="text-2xl font-bold text-text-primary mb-2">Enter your password</h2>
            <p className="text-text-secondary text-sm">Welcome back, {email.split('@')[0]}</p>
          </div>

          <div className="bg-surface rounded-2xl border border-border p-6">
            <label className="block text-sm text-text-secondary mb-2">Password</label>
            <input
              type="password"
              placeholder="••••••••"
              value={password}
              onChange={(e) => handlePasswordChange(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && handleSigninPassword()}
              className="w-full bg-elevated border border-border rounded-xl px-4 py-3 text-text-primary placeholder:text-text-secondary mb-4 focus:outline-none focus:border-accent"
              autoFocus
            />
            <Button
              className="w-full"
              onClick={handleSigninPassword}
              disabled={password.length < 6}
            >
              Sign In
              <ArrowRight size={16} />
            </Button>
            <button
              onClick={() => {
                setAuthStep('signin-email');
                setPassword('');
              }}
              className="w-full text-text-secondary hover:text-text-primary text-sm mt-3 transition-colors"
            >
              ← Back
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Welcome screen
  return (
    <div className="min-h-screen bg-gradient-to-br from-base via-surface to-base flex flex-col items-center justify-center px-4">
      <div className="max-w-md w-full text-center">
        <div className="mb-8">
          <div className="w-16 h-16 rounded-2xl bg-success/10 flex items-center justify-center mx-auto mb-4">
            <CheckCircle className="w-8 h-8 text-success" />
          </div>
          <h2 className="text-3xl font-bold text-text-primary mb-2">Welcome, {fullName}!</h2>
          <p className="text-text-secondary">Your ResumeEngine account is ready</p>
        </div>

        <div className="bg-surface rounded-2xl border border-border p-6 mb-6">
          <p className="text-text-secondary text-sm mb-4">
            🤖 Next, we'll use Claude AI to help you:
          </p>
          <ul className="space-y-3 text-left text-sm text-text-primary mb-6">
            <li className="flex items-start gap-2">
              <CheckCircle className="w-4 h-4 text-success flex-shrink-0 mt-0.5" />
              <span>Extract and validate your CV</span>
            </li>
            <li className="flex items-start gap-2">
              <CheckCircle className="w-4 h-4 text-success flex-shrink-0 mt-0.5" />
              <span>Suggest improvements for ATS optimization</span>
            </li>
            <li className="flex items-start gap-2">
              <CheckCircle className="w-4 h-4 text-success flex-shrink-0 mt-0.5" />
              <span>Enrich your professional profile</span>
            </li>
            <li className="flex items-start gap-2">
              <CheckCircle className="w-4 h-4 text-success flex-shrink-0 mt-0.5" />
              <span>Tailor resumes to job postings</span>
            </li>
          </ul>
        </div>

        <Button className="w-full" size="lg">
          Let's Build Your Vault
          <ArrowRight size={18} />
        </Button>
        <p className="text-xs text-text-secondary mt-4">Redirecting to your onboarding...</p>
      </div>
    </div>
  );
}

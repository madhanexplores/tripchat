import React, { useState } from 'react';
import { useAppState } from '../context/StateContext';
import { 
  Lock, Mail, User, Compass, Eye, EyeOff, ArrowLeft, CheckCircle2, ShieldAlert
} from 'lucide-react';

export const AuthScreen: React.FC = () => {
  const { 
    loginWithEmail, 
    signupWithEmail, 
    signInWithGoogle, 
    sendForgotPasswordEmail,
    isFirebaseActive 
  } = useAppState();
  
  const [activeTab, setActiveTab] = useState<'login' | 'register' | 'forgot_password'>('login');
  
  // Login input fields
  const [loginUsernameOrEmail, setLoginUsernameOrEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showLoginPassword, setShowLoginPassword] = useState(false);
  
  // Register inputs
  const [regUsername, setRegUsername] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regConfirmPassword, setRegConfirmPassword] = useState('');
  const [showRegPassword, setShowRegPassword] = useState(false);

  // Forgot password inputs
  const [forgotEmail, setForgotEmail] = useState('');
  const [forgotSuccessMessage, setForgotSuccessMessage] = useState('');

  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const handleGoogleSignIn = async () => {
    setErrorMessage('');
    setForgotSuccessMessage('');
    setLoading(true);
    const result = await signInWithGoogle();
    setLoading(false);
    if (!result.success) {
      setErrorMessage(result.error || "Google sign in failed.");
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');
    setForgotSuccessMessage('');

    if (!loginUsernameOrEmail.trim()) {
      setErrorMessage("User not found.");
      return;
    }
    if (!loginPassword) {
      setErrorMessage("Incorrect password.");
      return;
    }

    setLoading(true);
    const result = await loginWithEmail(loginUsernameOrEmail.trim(), loginPassword);
    setLoading(false);

    if (!result.success) {
      setErrorMessage(result.error || "Login failed");
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');
    setForgotSuccessMessage('');

    const formattedUsername = regUsername.trim().toLowerCase().replace(/[^a-z0-9_]/g, '');

    // Validation checks exactly in the sequence requested
    if (!formattedUsername) {
      setErrorMessage("Username must be at least 3 characters.");
      return;
    }
    if (!regEmail.trim()) {
      setErrorMessage("Email field cannot be empty.");
      return;
    }
    // Check password length of less than 6
    if (regPassword.length < 6) {
      setErrorMessage("Password must be at least 6 characters.");
      return;
    }
    // Check passwords match validation
    if (regPassword !== regConfirmPassword) {
      setErrorMessage("Passwords do not match.");
      return;
    }

    setLoading(true);
    // Capitalize username for neat displays
    const display = formattedUsername.charAt(0).toUpperCase() + formattedUsername.slice(1);
    const result = await signupWithEmail(formattedUsername, display, regEmail.trim(), regPassword);
    setLoading(false);

    if (!result.success) {
      setErrorMessage(result.error || "Registration failed");
    }
  };

  const handleForgotPasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');
    setForgotSuccessMessage('');

    if (!forgotEmail.trim()) {
      setErrorMessage("Invalid email address.");
      return;
    }

    setLoading(true);
    const result = await sendForgotPasswordEmail(forgotEmail.trim());
    setLoading(false);

    if (result.success) {
      setForgotSuccessMessage("Reset email sent! Please check your inbox.");
    } else {
      setErrorMessage(result.error || "Failed to send reset email.");
    }
  };

  const handleTabChange = (tab: 'login' | 'register' | 'forgot_password') => {
    setActiveTab(tab);
    setErrorMessage('');
    setForgotSuccessMessage('');
  };

  return (
    <div id="auth-screen" className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#050505] font-sans text-slate-100">
      
      {/* Absolute Scenic Backdrop Image */}
      <div className="absolute inset-0 z-0">
        <img 
          src="https://images.unsplash.com/photo-1469854523086-cc02fe5d8800?q=80&w=1200" 
          alt="Scenic Road Backdrop" 
          className="h-full w-full object-cover opacity-25 blur-xs transition-opacity duration-1000"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#050505] via-[#050505]/95 to-transparent"></div>
      </div>

      {/* Auth Card Container */}
      <div className="relative z-10 w-full max-w-sm px-4 py-8">
        
        {/* Logo and Greeting Header */}
        <div className="mb-6 text-center">
          <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-orange-500/10 text-3xl border border-orange-500/20 shadow-lg shadow-orange-500/10">
            🧭
          </div>
          <h1 id="auth-title" className="text-3xl font-extrabold tracking-tight text-white font-sans sm:text-4xl">
            TripChat
          </h1>
          <p id="auth-subtitle" className="mt-1.5 text-xs font-semibold uppercase tracking-widest text-[#f97316] font-sans">
            Travel • Track • Connect
          </p>
        </div>

        {/* Dynamic Auth Form Card */}
        <div className="rounded-3xl border border-white/10 bg-slate-900/45 p-6 shadow-2xl backdrop-blur-xl">
          
          {/* Dynamic state check */}
          {errorMessage && (
            <div id="auth-error-banner" className="mb-4 flex items-start space-x-2 rounded-xl border border-red-500/20 bg-red-500/10 p-3 text-xs text-red-400 font-medium">
              <ShieldAlert className="h-4 w-4 shrink-0 text-red-400" />
              <span>{errorMessage}</span>
            </div>
          )}

          {forgotSuccessMessage && (
            <div id="auth-success-banner" className="mb-4 flex items-start space-x-2 rounded-xl border border-green-500/20 bg-green-500/10 p-3 text-xs text-green-400 font-medium">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-green-400" />
              <span>{forgotSuccessMessage}</span>
            </div>
          )}

          {activeTab === 'login' && (
            <div className="space-y-4">
              {/* Google Connection button */}
              <button
                id="btn-google-sign-in"
                type="button"
                onClick={handleGoogleSignIn}
                disabled={loading}
                className="flex w-full items-center justify-center space-x-2.5 rounded-xl border border-white/10 bg-white/5 py-2.5 text-xs font-semibold text-white hover:bg-white/10 shadow-sm active:scale-98 transition-all cursor-pointer disabled:opacity-50"
              >
                <svg className="h-4 w-4 fill-current" viewBox="0 0 24 24">
                  <path d="M12.24 10.285V13.4h6.887c-.275 1.565-1.88 4.604-6.887 4.604-4.33 0-7.859-3.578-7.859-8s3.529-8 7.859-8c2.46 0 4.105 1.025 5.047 1.926l2.427-2.334C17.955 2.192 15.34 1 12.24 1 6.033 1 1 5.925 1 12s5.033 11 11.24 11c6.478 0 10.793-4.444 10.793-10.748 0-.724-.078-1.277-.174-1.637H12.24z"/>
                </svg>
                <span>Continue with Google</span>
              </button>

              <div className="relative flex py-1 items-center">
                <div className="flex-grow border-t border-white/5"></div>
                <span className="flex-shrink mx-3 text-[10px] font-bold uppercase tracking-widest text-slate-500">OR</span>
                <div className="flex-grow border-t border-white/5"></div>
              </div>

              {/* Login block */}
              <form id="form-login" onSubmit={handleLogin} className="space-y-4" noValidate>
                <div>
                  <label className="block text-[10px] font-semibold uppercase tracking-wider text-slate-400 mb-1.5 font-sans">
                    Username
                  </label>
                  <div className="relative">
                    <User className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500" />
                    <input
                      id="login-username"
                      type="text"
                      placeholder="explorer_maddy or email"
                      className="w-full rounded-xl border border-white/10 bg-[#050505]/40 pl-10 pr-4 py-2.5 text-xs text-white placeholder-slate-500 focus:border-orange-500 focus:outline-none transition-colors"
                      value={loginUsernameOrEmail}
                      onChange={e => setLoginUsernameOrEmail(e.target.value)}
                    />
                  </div>
                </div>

                <div>
                  <div className="flex justify-between items-center mb-1.5">
                    <label className="block text-[10px] font-semibold uppercase tracking-wider text-slate-400 font-sans">
                      Password
                    </label>
                    <button
                      id="link-forgot"
                      type="button"
                      onClick={() => handleTabChange('forgot_password')}
                      className="text-[10px] text-orange-400 hover:underline font-bold"
                    >
                      Forgot Password?
                    </button>
                  </div>
                  <div className="relative">
                    <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500" />
                    <input
                      id="login-password"
                      type={showLoginPassword ? "text" : "password"}
                      placeholder="Enter passphrase"
                      className="w-full rounded-xl border border-white/10 bg-[#050505]/40 pl-10 pr-10 py-2.5 text-xs text-white placeholder-slate-500 focus:border-orange-500 focus:outline-none transition-colors"
                      value={loginPassword}
                      onChange={e => setLoginPassword(e.target.value)}
                    />
                    <button
                      type="button"
                      onClick={() => setShowLoginPassword(!showLoginPassword)}
                      className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300"
                    >
                      {showLoginPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>

                <button
                  id="btn-login"
                  type="submit"
                  disabled={loading}
                  className="w-full mt-2 rounded-xl bg-orange-500 py-2.5 text-center text-xs font-bold text-slate-950 hover:bg-orange-400 active:scale-98 transition-all disabled:opacity-50 cursor-pointer shadow-md shadow-orange-500/10"
                >
                  {loading ? 'Authenticating...' : 'Login'}
                </button>
              </form>

              <div className="mt-4 text-center">
                <span className="text-[11px] text-slate-400">Don't have an account? </span>
                <button
                  id="btn-switch-register"
                  type="button"
                  onClick={() => handleTabChange('register')}
                  className="text-[11px] font-bold text-orange-400 hover:underline cursor-pointer"
                >
                  Create Account
                </button>
              </div>
            </div>
          )}

          {activeTab === 'register' && (
            <div className="space-y-4">
              <form id="form-register" onSubmit={handleRegister} className="space-y-3.5" noValidate>
                <div>
                  <label className="block text-[10px] font-semibold uppercase tracking-wider text-slate-400 mb-1 font-sans">
                    Username
                  </label>
                  <div className="relative">
                    <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500 text-xs font-semibold font-sans">@</span>
                    <input
                      id="reg-username"
                      type="text"
                      placeholder="explorer_maddy"
                      className="w-full rounded-xl border border-white/10 bg-[#050505]/40 pl-8 pr-4 py-2.5 text-xs text-white placeholder-slate-500 focus:border-orange-500 focus:outline-none"
                      value={regUsername}
                      onChange={e => setRegUsername(e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, ''))}
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[10px] font-semibold uppercase tracking-wider text-slate-400 mb-1 font-sans">
                    Email Address
                  </label>
                  <div className="relative">
                    <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500" />
                    <input
                      id="reg-email"
                      type="email"
                      placeholder="maddy@travel.com"
                      className="w-full rounded-xl border border-white/10 bg-[#050505]/40 pl-10 pr-4 py-2.5 text-xs text-white placeholder-slate-500 focus:border-orange-500 focus:outline-none"
                      value={regEmail}
                      onChange={e => setRegEmail(e.target.value)}
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[10px] font-semibold uppercase tracking-wider text-slate-400 mb-1 font-sans">
                    Password
                  </label>
                  <div className="relative">
                    <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500" />
                    <input
                      id="reg-password"
                      type={showRegPassword ? "text" : "password"}
                      placeholder="At least 6 characters"
                      className="w-full rounded-xl border border-white/10 bg-[#050505]/40 pl-10 pr-10 py-2.5 text-xs text-white placeholder-slate-500 focus:border-orange-500 focus:outline-none"
                      value={regPassword}
                      onChange={e => setRegPassword(e.target.value)}
                    />
                    <button
                      type="button"
                      onClick={() => setShowRegPassword(!showRegPassword)}
                      className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300"
                    >
                      {showRegPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-[10px] font-semibold uppercase tracking-wider text-slate-400 mb-1 font-sans">
                    Confirm Password
                  </label>
                  <div className="relative">
                    <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500" />
                    <input
                      id="reg-confirm-password"
                      type={showRegPassword ? "text" : "password"}
                      placeholder="Confirm your passphrase"
                      className="w-full rounded-xl border border-white/10 bg-[#050505]/40 pl-10 pr-4 py-2.5 text-xs text-white placeholder-slate-500 focus:border-orange-500 focus:outline-none"
                      value={regConfirmPassword}
                      onChange={e => setRegConfirmPassword(e.target.value)}
                    />
                  </div>
                </div>

                <button
                  id="btn-register"
                  type="submit"
                  disabled={loading}
                  className="w-full mt-2 rounded-xl bg-orange-500 py-2.5 text-center text-xs font-bold text-slate-950 hover:bg-orange-400 active:scale-98 transition-all disabled:opacity-50 cursor-pointer shadow-md shadow-orange-500/10"
                >
                  {loading ? 'Creating Explorer...' : 'Create Account'}
                </button>
              </form>

              <div className="mt-4 text-center">
                <span className="text-[11px] text-slate-400">Already have an account? </span>
                <button
                  id="btn-switch-login"
                  type="button"
                  onClick={() => handleTabChange('login')}
                  className="text-[11px] font-bold text-orange-400 hover:underline cursor-pointer"
                >
                  Login
                </button>
              </div>
            </div>
          )}

          {activeTab === 'forgot_password' && (
            <div className="space-y-4">
              <div className="text-center">
                <h3 className="text-sm font-semibold text-white">Reset Password</h3>
                <p className="mt-1 text-[11px] text-slate-400">
                  Provide your email address below to receive password reset instructions.
                </p>
              </div>

              <form onSubmit={handleForgotPasswordSubmit} className="space-y-4" noValidate>
                <div>
                  <label className="block text-[10px] font-semibold uppercase tracking-wider text-slate-400 mb-1.5 font-sans">
                    Email Address
                  </label>
                  <div className="relative">
                    <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500" />
                    <input
                      id="forgot-email"
                      type="email"
                      placeholder="explorer@domain.com"
                      className="w-full rounded-xl border border-white/10 bg-[#050505]/40 pl-10 pr-4 py-2.5 text-xs text-white placeholder-slate-500 focus:border-orange-500 focus:outline-none"
                      value={forgotEmail}
                      onChange={e => setForgotEmail(e.target.value)}
                    />
                  </div>
                </div>

                <button
                  id="btn-forgot-submit"
                  type="submit"
                  disabled={loading}
                  className="w-full rounded-xl bg-orange-500 py-2.5 text-center text-xs font-bold text-slate-950 hover:bg-orange-400 active:scale-98 transition-all disabled:opacity-50 cursor-pointer"
                >
                  {loading ? 'Sending Request...' : 'Send Reset Email'}
                </button>
              </form>

              <button
                type="button"
                onClick={() => handleTabChange('login')}
                className="flex items-center justify-center w-full space-x-2 text-[11px] font-bold text-slate-400 hover:text-white transition-colors py-1 mt-2"
              >
                <ArrowLeft className="h-3 w-3" />
                <span>Back to Login</span>
              </button>
            </div>
          )}

        </div>

        {/* Sync Indicator Notice bottom */}
        <div className="mt-5 text-center">
          <p className="inline-flex items-center space-x-2 text-[10px] text-slate-500">
            <span className={`inline-block h-2 w-2 rounded-full ${isFirebaseActive ? 'bg-orange-500 ring-2 ring-orange-950' : 'bg-amber-400 ring-2 ring-amber-900'}`}></span>
            <span>
              {isFirebaseActive 
                ? 'Secured via Firebase Enterprise Authentication' 
                : 'Offline State Simulator Active'}
            </span>
          </p>
        </div>

      </div>
    </div>
  );
};

'use client';

import { useState } from 'react';
import { 
  signInWithEmailAndPassword, 
  signInWithPopup, 
  GoogleAuthProvider,
  createUserWithEmailAndPassword,
  User,
  fetchSignInMethodsForEmail,
  linkWithCredential,
  EmailAuthProvider,
  linkWithPopup,
  updatePassword
} from 'firebase/auth';
import { auth } from '@/lib/firebase';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [error, setError] = useState('');
  const [isSignUp, setIsSignUp] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleEmailLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      let userCredential;
      if (isSignUp) {
        try {
          userCredential = await createUserWithEmailAndPassword(auth, email, password);
        } catch (err: any) {
          // Check if email already exists with different provider
          if (err.code === 'auth/email-already-in-use') {
            try {
              // Fetch sign-in methods for this email
              const signInMethods = await fetchSignInMethodsForEmail(auth, email);
              
              if (signInMethods.length > 0) {
                const existingProvider = signInMethods[0];
                
                // If existing account uses email/password (same provider), show regular error
                if (existingProvider === 'password') {
                  setError('This email is already registered. Please sign in instead.');
                  setLoading(false);
                  return;
                }
                // If existing account uses Google, prompt to link
                else if (existingProvider === 'google.com') {
                  const shouldLink = window.confirm(
                    `An account with this email (${email}) already exists using Google sign-in. Click OK to sign in with your Google account instead.`
                  );
                  
                  if (shouldLink) {
                    try {
                      // Sign in with Google
                      const provider = new GoogleAuthProvider();
                      provider.setCustomParameters({
                        login_hint: email
                      });
                      const result = await signInWithPopup(auth, provider);
                      
                      // Verify the email matches
                      if (result.user.email !== email) {
                        await auth.signOut();
                        setError('The Google account email does not match. Please use the correct Google account.');
                        setLoading(false);
                        return;
                      }
                      
                      userCredential = result;
                      alert('Signed in successfully with Google! Please use Google sign-in for this email address in the future.');
                    } catch (googleError: any) {
                      if (googleError.code === 'auth/popup-closed-by-user') {
                        setError('Sign-in cancelled. Please try again.');
                      } else {
                        setError(googleError.message || 'Failed to sign in with Google');
                      }
                      setLoading(false);
                      return;
                    }
                  } else {
                    setError('Please sign in with Google or use a different email.');
                    setLoading(false);
                    return;
                  }
                } else {
                  setError(`This email is already registered with ${existingProvider}. Please sign in instead.`);
                  setLoading(false);
                  return;
                }
              } else {
                throw err;
              }
            } catch (linkErr: any) {
              setError(linkErr.message || 'Failed to link accounts');
              setLoading(false);
              return;
            }
          } else {
            throw err;
          }
        }
      } else {
        userCredential = await signInWithEmailAndPassword(auth, email, password);
      }
      
      if (userCredential) {
        const idToken = await userCredential.user.getIdToken();
        setToken(idToken);
        setUser(userCredential.user);
      }
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    setError('');
    setLoading(true);

    try {
      const provider = new GoogleAuthProvider();
      let userCredential;
      
      try {
        userCredential = await signInWithPopup(auth, provider);
      } catch (err: any) {
        // Check if account exists with email/password
        if (err.code === 'auth/account-exists-with-different-credential') {
          const email = err.customData?.email;
          
          if (email) {
            const signInMethods = await fetchSignInMethodsForEmail(auth, email);
            
            if (signInMethods.includes('password')) {
              const shouldLink = window.confirm(
                `An account with this email already exists using email/password. Would you like to link your Google account to this existing account? Click OK to continue.`
              );
              
              if (shouldLink) {
                const userPassword = prompt('Please enter your password to link accounts:');
                
                if (userPassword) {
                  // Sign in with email/password first
                  const result = await signInWithEmailAndPassword(auth, email, userPassword);
                  
                  // Link with Google
                  await linkWithPopup(result.user, provider);
                  
                  userCredential = result;
                  setError('');
                  alert('Accounts successfully linked! You can now sign in with either Google or email/password.');
                } else {
                  throw new Error('Password is required to link accounts.');
                }
              } else {
                throw new Error('Please sign in with email/password instead.');
              }
            } else {
              throw err;
            }
          } else {
            throw err;
          }
        } else {
          throw err;
        }
      }
      
      if (userCredential) {
        const idToken = await userCredential.user.getIdToken();
        setToken(idToken);
        setUser(userCredential.user);
      }
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    auth.signOut();
    setToken(null);
    setUser(null);
    setEmail('');
    setPassword('');
  };

  const copyTokenToClipboard = () => {
    if (token) {
      navigator.clipboard.writeText(token);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-2xl p-8 w-full max-w-md">
        <h1 className="text-3xl font-bold text-center mb-8 text-gray-800">
          Firebase Login
        </h1>

        {!user ? (
          <div className="space-y-6">
            <form onSubmit={handleEmailLogin} className="space-y-4">
              <div>
                <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-2">
                  Email
                </label>
                <input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition text-black"
                  placeholder="Enter your email"
                  required
                />
              </div>

              <div>
                <label htmlFor="password" className="block text-sm font-medium text-gray-700 mb-2">
                  Password
                </label>
                <input
                  id="password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition text-black"
                  placeholder="Enter your password"
                  required
                />
              </div>

              {error && (
                <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm">
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3 px-4 rounded-lg transition duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? 'Processing...' : isSignUp ? 'Sign Up' : 'Login'}
              </button>

              <button
                type="button"
                onClick={() => setIsSignUp(!isSignUp)}
                className="w-full text-blue-600 hover:text-blue-800 text-sm font-medium"
              >
                {isSignUp ? 'Already have an account? Login' : "Don't have an account? Sign Up"}
              </button>
            </form>

            <div className="relative">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-gray-300"></div>
              </div>
              <div className="relative flex justify-center text-sm">
                <span className="px-2 bg-white text-gray-500">Or continue with</span>
              </div>
            </div>

            <button
              onClick={handleGoogleLogin}
              disabled={loading}
              className="w-full bg-white hover:bg-gray-50 text-gray-700 font-semibold py-3 px-4 rounded-lg border border-gray-300 transition duration-200 flex items-center justify-center gap-3 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <svg className="w-5 h-5" viewBox="0 0 24 24">
                <path
                  fill="#4285F4"
                  d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                />
                <path
                  fill="#34A853"
                  d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                />
                <path
                  fill="#EA4335"
                  d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                />
              </svg>
              Login with Google
            </button>
          </div>
        ) : (
          <div className="space-y-6">
            <div className="bg-green-50 border border-green-200 rounded-lg p-4">
              <p className="text-green-800 font-semibold mb-2">✓ Login Successful!</p>
              <p className="text-sm text-green-700">Email: {user.email}</p>
            </div>

            <div className="bg-gray-50 border border-gray-200 rounded-lg p-4">
              <p className="text-sm font-semibold text-gray-700 mb-2">Firebase Token:</p>
              <div className="bg-white p-3 rounded border border-gray-300 break-all text-xs font-mono text-gray-600 max-h-48 overflow-y-auto">
                {token}
              </div>
            </div>

            <button
              onClick={copyTokenToClipboard}
              className="w-full bg-green-600 hover:bg-green-700 text-white font-semibold py-3 px-4 rounded-lg transition duration-200"
            >
              Copy Firebase Token
            </button>

            <button
              onClick={handleLogout}
              className="w-full bg-red-600 hover:bg-red-700 text-white font-semibold py-3 px-4 rounded-lg transition duration-200"
            >
              Logout
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

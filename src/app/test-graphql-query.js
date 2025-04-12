"use client"

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';

export default function TestGraphQLQuery() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [result, setResult] = useState(null);
  const [cookies, setCookies] = useState(null);
  const [loading, setLoading] = useState(false);
  const [checkingSession, setCheckingSession] = useState(true);
  const router = useRouter();


  useEffect(() => {
    const checkExistingSession = async () => {
      try {
        const response = await fetch('/api/checkSession', {
          method: 'GET',
          credentials: 'include'
        });
        
        const data = await response.json();
        
        if (data.authenticated) {

          router.push('/game');
        }
      } catch (error) {
        console.error('Error checking session:', error);
      } finally {
        setCheckingSession(false);
      }
    };

    checkExistingSession();
  }, [router]);

  const checkCookies = () => {
    const allCookies = document.cookie.split(';').map(cookie => cookie.trim());
    const cookieObj = {};
    
    allCookies.forEach(cookie => {
      if (cookie) {
        const [name, value] = cookie.split('=');
        cookieObj[name] = value;
      }
    });
    
    setCookies(cookieObj);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setResult(null);
    setCookies(null);
    
    try {
      const response = await fetch('/api/checkUser', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email,
          password
        }),
        credentials: 'include' 
      });
      
      const data = await response.json();
      setResult(data);
      
      if (data.success) {
        setTimeout(() => {
          checkCookies();
          router.push('/game');
        }, 500);
      }
    } catch (error) {
      setResult({ error: error.message });
    } finally {
      setLoading(false);
    }
  };

  if (checkingSession) {
    return (
      <div className="p-8 max-w-md mx-auto text-center">
        <p>Checking your session...</p>
      </div>
    );
  }

  return (
    <div className="p-8 max-w-md mx-auto">
      <h1 className="text-2xl font-bold mb-6">Test User Authentication</h1>
      
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block mb-1">Email:</label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full border border-gray-300 rounded p-2"
            required
          />
        </div>
        
        <div>
          <label className="block mb-1">Password:</label>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full border border-gray-300 rounded p-2"
            required
          />
        </div>
        
        <div className="flex space-x-4">
          <button 
            type="submit" 
            className="bg-blue-500 hover:bg-blue-600 text-white font-medium py-2 px-4 rounded"
            disabled={loading}
          >
          
            {loading ? 'Loading...' : 'Login'}
          </button>
          <p>Create a new Account</p><a href='/signup'>Sign up?</a>
        </div>
      </form>
    </div>
  );
}
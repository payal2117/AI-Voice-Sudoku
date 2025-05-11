"use client"

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Mic, Loader2, Volume2 } from "lucide-react";

export default function TestGraphQLQuery() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [result, setResult] = useState(null);
  const [message, setMessage] = useState("Welcome to AI Voice Sudoku Login");
  const [cookies, setCookies] = useState(null);
  const [isListening, setIsListening] = useState(false);
  const [showTextInput, setShowTextInput] = useState(false);
  const [command, setCommand] = useState("");
  const [loading, setLoading] = useState(false);
  const [checkingSession, setCheckingSession] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const router = useRouter();
  const [isInputFocused, setIsInputFocused] = useState(false);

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

  useEffect(() => {
    const handleKeyDown = (event) => {
      if (document.activeElement.tagName !== 'INPUT' && 
          document.activeElement.tagName !== 'TEXTAREA' && 
          event.code === "Space") {
        event.preventDefault();
        if (isListening) {
          stopListening();
        } else {
          startListening();
        }
      }
    };
  
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isListening]);
  

   const stopListening = () => {
    setIsListening(false);
    setMessage("Stopped listening");
    speakResponse("Stopped listening");
  };

  const startListening = async () => {
    setIsListening(true);
    setMessage("Listening...");
    speakResponse("Listening...");

    try {
      await navigator.mediaDevices.getUserMedia({ audio: true });
      
      const response = await fetch("http://localhost:5000/api/listen", {
        method: "POST",
      });
      
      const data = await response.json();

      if (data.status === "error") {
        setMessage("I couldn't understand you. Please try again.");
        setCommand("");
      } else {
        setCommand(data.command);
        processCommand(data.command);
      }
    } catch (error) {
      console.error("Error in voice recognition:", error);
      if (error.name === 'NotAllowedError') {
        setMessage("Microphone access was denied. Please allow microphone access.");
      } else {
        setMessage("Error connecting to server");
      }
    } finally {
      setIsListening(false);
    }
  };

  const processCommand = async (commandText) => {
    try {
      const response = await fetch("http://localhost:5000/api/process", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ command: commandText }),
      });
      
      const data = await response.json();
      console.log("Server response:", data);

      // Parse the processed field if it exists
      let parsedCommand = {};
      if (data.processed) {
        try {
          parsedCommand = JSON.parse(data.processed);
          console.log("Parsed command:", parsedCommand);
        } catch (parseError) {
          console.error("Error parsing processed command:", parseError);
          setMessage("Sorry, I couldn't understand that command.");
          speakResponse("Sorry, I couldn't understand that command.");
          return;
        }
      }

      // Handle login commands
      if (parsedCommand.command_type === 'auth') {
        if (parsedCommand.action === 'login') {
          let shouldSubmit = false;

          if (parsedCommand.parameters) {
            if (parsedCommand.username) {
              setEmail(parsedCommand.username);
              shouldSubmit = true;
            }
            if (parsedCommand.parameters.password) {
              setPassword(parsedCommand.parameters.password);
              shouldSubmit = true;
            }
            if (parsedCommand.message) {
              setMessage(parsedCommand.message);
              speakResponse(parsedCommand.message);
            }

            if(shouldSubmit){
              console.log("logging in");
              setTimeout(() => {
                document.getElementById('submit-button').click();
              }, 100);
                      }
          }
        } else if (parsedCommand.action === 'register') {
          speakResponse("Navigating to sign up...");
          router.push('/signup');
          
        }
      } else if (parsedCommand.message) {
        setMessage(parsedCommand.message);
        speakResponse(parsedCommand.message);
      }
    } catch (error) {
      console.error("Error processing command:", error);
      setMessage("Error connecting to server");
      speakResponse("Sorry, I'm having trouble connecting to the server.");
    }
  };

  const speakResponse = async (text) => {
    try {
      await fetch("http://localhost:5000/api/speak", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ text }),
      });
    } catch (error) {
      console.error("Error with text-to-speech:", error);
    }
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
    <div className="min-h-screen bg-gray-50 flex flex-col justify-center py-12 sm:px-6 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-md">
        <h2 className="mt-6 text-center text-3xl font-extrabold text-gray-900">
          Welcome back
        </h2>
        <p className="mt-2 text-center text-sm text-gray-600">
          Sign in to your account
        </p>
      </div>

      <div className="p-4 bg-gray-50 border-b">
          <button
            id="speak-button"
            onClick={startListening}
            disabled={isListening}
            className={`flex items-center gap-2 px-4 py-2 rounded-full font-medium w-full justify-center ${
              isListening
                ? "bg-red-100 text-red-700 border border-red-300"
                : "bg-blue-600 text-white hover:bg-blue-700"
            }`}
          >
            {isListening ? (
              <>
                <Loader2 className="h-5 w-5 animate-spin" />
                Listening...
              </>
            ) : (
              <>
                <Mic className="h-5 w-5" />
                Speak Command
              </>
            )}
          </button>

          {/* Message Display */}
          <div className="mt-3 p-3 bg-blue-50 rounded flex items-center gap-3">
            <Volume2 className="h-5 w-5 text-blue-600 flex-shrink-0" />
            <p className="text-gray-800">{message}</p>
            <button 
              onClick={() => setShowTextInput(!showTextInput)}
              className="text-blue-600 hover:text-blue-800 text-sm font-medium"
            >
              {showTextInput ? 'Hide text input' : 'Type instead of speak'}
            </button>
          </div>
          
          {showTextInput && (  
            <div className="flex gap-2 mt-3">
              <input
                type="text"
                value={command}
                onChange={(e) => setCommand(e.target.value)}
                placeholder="Type your command here..."
                className="flex-1 border rounded px-3 py-2 text-black focus:outline-none focus:ring-2 focus:ring-blue-500"
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    processCommand(command);
                    setCommand('');
                  }
                  if (e.key === ' ') {
                    e.preventDefault(); 
                    e.stopPropagation();
                    
                    setCommand(prev => prev + ' ');
                  }
                }}
                onFocus={() => setIsInputFocused(true)}
                onBlur={() => setIsInputFocused(false)}
              />
              <button
                onClick={() => {
                  processCommand(command);
                  setCommand('');
                }}
                className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                OK
              </button>
            </div>
          )}
        </div>

        {/* Command Display */}
        {command && (
          <div className="px-4 py-2 bg-gray-100 border-b">
            <p className="text-sm">
              <span className="text-gray-500">Recognized: </span>
              <span className="font-medium text-blue-800">{command}</span>
            </p>
          </div>
        )}

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
        <div className="bg-white py-8 px-4 shadow sm:rounded-lg sm:px-10">
          <form onSubmit={handleSubmit} className="space-y-6">
            <div>
              <label htmlFor="email" className="block text-sm font-medium text-gray-700">
                Email address
              </label>
              <div className="mt-1">
                <input
                  id="email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  className="appearance-none block w-full px-3 py-2 text-black border border-gray-300 rounded-md shadow-sm placeholder-gray-400 focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
                />
              </div>
            </div>

            <div>
              <label htmlFor="password" className="block text-sm font-medium text-gray-700">
                Password
              </label>
              <div className="mt-1 relative">
                <input
                  id="password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  className="appearance-none block text-black w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm placeholder-gray-400 focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm pr-10"
                />
                <button
                  type="button"
                  className="absolute inset-y-0 right-0 pr-3 flex items-center text-gray-500 hover:text-gray-700"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? (
                    <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21" />
                    </svg>
                  ) : (
                    <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                    </svg>
                  )}
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between">
              <div className="flex items-center">
                <input
                  id="remember-me"
                  name="remember-me"
                  type="checkbox"
                  className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                />
                <label htmlFor="remember-me" className="ml-2 block text-sm text-gray-900">
                  Remember me
                </label>
              </div>

              <div className="text-sm">
                <a href="#" className="font-medium text-blue-600 hover:text-blue-500">
                  Forgot your password?
                </a>
              </div>
            </div>

            <div>
              <button
                id="submit-button"
                type="submit"
                disabled={loading}
                className="w-full flex justify-center py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? (
                  <>
                    <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    Signing in...
                  </>
                ) : 'Sign in'}
              </button>
            </div>
          </form>

          <div className="mt-6">
            <div className="relative">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-gray-300"></div>
              </div>
              <div className="relative flex justify-center text-sm">
                <span className="px-2 bg-white text-gray-500">
                  New to us?
                </span>
              </div>
            </div>

            <div className="mt-6">
              <a
                href="/signup"
                className="w-full flex justify-center py-2 px-4 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
              >
                Create a new account
              </a>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
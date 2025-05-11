"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from 'next/navigation';
import { Mic, Loader2, Volume2 } from "lucide-react";

export default function SignupPage() {
    const router = useRouter(); 
  const [formData, setFormData] = useState({
    username: "",
    email: "",
    password: "",
    confirmPassword: ""
  });
  
  const [showTextInput, setShowTextInput] = useState(false);
  const [command, setCommand] = useState("");
  const [error, setError] = useState("");
  const [isInputFocused, setIsInputFocused] = useState(false);
  const [message, setMessage] = useState("Welcome to AI Voice Sudoku Login");
  const [success, setSuccess] = useState(false);
  const [isListening, setIsListening] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData({
      ...formData,
      [name]: value
    });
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
    setError("");

    
    if (!formData.username || !formData.email || !formData.password) {
      setError("All fields are required");
      return;
    }

    if (formData.password !== formData.confirmPassword) {
      setError("Passwords do not match");
      return;
    }

    
    if (formData.password.length < 8) {
      setError("Password must be at least 8 characters long");
      return;
    }

        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(formData.email)) {
      setError("Please enter a valid email address");
      return;
    }

    try {
        const userData = { 
        username: formData.username, 
        email: formData.email,
        password: formData.password,
      };
      
      console.log("Form submitted with:", userData);
      speakResponse("Heading towards login...");
      
      const response = await fetch('/api/signup', { 
        method: "POST", 
        body: JSON.stringify(userData),
        headers: { 
          "Content-Type": "application/json" 
        }
      });
      
      if (response.ok) {
        setSuccess(true);
        router.push('/')
      } else {
        const errorData = await response.json();
        setError(errorData.message || "Registration failed. Please try again.");
      }
    } catch (err) {
      setError("An error occurred. Please try again.");
      console.error(err);
    }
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

      // Handle form field commands
      if (parsedCommand.command_type === 'form_field') {
        const field = parsedCommand.field.toLowerCase();
        const value = parsedCommand.value;
        
        switch(field) {
          case 'username':
            setFormData(prev => ({...prev, username: value}));
            setMessage(`Username set to ${value}. Please say your email next.`);
            speakResponse(`Username set to ${value}. Please say your email next.`);
            break;
          case 'email':
            setFormData(prev => ({...prev, email: value}));
            setMessage(`Email set to ${value}. Please say your password next.`);
            speakResponse(`Email set to ${value}. Please say your password next.`);
            break;
          case 'password':
            setFormData(prev => ({...prev, password: value}));
            setMessage(`Password set. Please confirm your password.`);
            speakResponse(`Password set. Please confirm your password.`);
            break;
          case 'confirm password':
          case 'confirmpassword':
            setFormData(prev => ({...prev, confirmPassword: value}));
            setMessage(`Password confirmed. Submitting your registration.`);
            speakResponse(`Password confirmed. Submitting your registration.`);
            
            // Auto-submit the form after a short delay
            setTimeout(() => {
              document.getElementById('signup-button').click();
            }, 1000);
            break;
          default:
            setMessage(`Please specify a valid field: username, email, password, or confirm password.`);
            speakResponse(`Please specify a valid field: username, email, password, or confirm password.`);
        }
      } 
      // Handle login commands
      else if (parsedCommand.command_type === 'auth') {
        if (parsedCommand.action === 'login') {
          speakResponse("Navigating to login...");
          router.push('/');
        }
      } 
      // Handle general messages
      else if (parsedCommand.message) {
        setMessage(parsedCommand.message);
        speakResponse(parsedCommand.message);
      }
    } catch (error) {
      console.error("Error processing command:", error);
      setMessage("Error connecting to server");
      speakResponse("Sorry, I'm having trouble connecting to the server.");
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col justify-center py-12 sm:px-6 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-md">
        <div className="flex justify-center">
          <Image
            className="dark:invert"
            src="/next.svg"
            alt="AI Voice Sudoku"
            width={180}
            height={38}
            priority
          />
        </div>
        <h2 className="mt-6 text-center text-3xl font-bold text-gray-900">
          Sign up for an account
        </h2>
        <p className="mt-2 text-center text-sm text-gray-600">
          Or{" "}
          <Link href="/" className="font-medium text-blue-600 hover:text-blue-500">
            go back to home
          </Link>
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
        <div className="bg-white py-8 px-4 shadow sm:rounded-lg sm:px-10">
          {success ? (
            <div className="bg-green-50 p-4 rounded-md">
              <div className="flex">
                <div className="flex-shrink-0">
                  <svg className="h-5 w-5 text-green-400" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor">
                    <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                  </svg>
                </div>
                <div className="ml-3">
                  <h3 className="text-sm font-medium text-green-800">Registration successful!</h3>
                  <div className="mt-2 text-sm text-green-700">
                    <p>Your account has been created. You can now sign in.</p>
                  </div>
                  <div className="mt-4">
                    <Link 
                      href="/"
                      className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
                    >
                      Go to login
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <form className="space-y-6" onSubmit={handleSubmit}>
              {error && (
                <div className="bg-red-50 p-4 rounded-md">
                  <div className="flex">
                    <div className="flex-shrink-0">
                      <svg className="h-5 w-5 text-red-400" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor">
                        <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                      </svg>
                    </div>
                    <div className="ml-3">
                      <h3 className="text-sm font-medium text-red-800">Error</h3>
                      <div className="mt-2 text-sm text-red-700">
                        <p>{error}</p>
                      </div>
                    </div>
                  </div>
                </div>
              )}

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
              <div>
                <label htmlFor="username" className="block text-sm font-medium text-gray-700">
                  Username
                </label>
                <div className="mt-1">
                  <input
                    id="username"
                    name="username"
                    type="text"
                    autoComplete="username"
                    required
                    value={formData.username}
                    onChange={handleChange}
                    className="appearance-none block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm placeholder-gray-400 focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
                  />
                </div>
              </div>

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
                    required
                    value={formData.email}
                    onChange={handleChange}
                    className="appearance-none block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm placeholder-gray-400 focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="password" className="block text-sm font-medium text-gray-700">
                  Password
                </label>
                <div className="mt-1">
                  <input
                    id="password"
                    name="password"
                    type="password"
                    autoComplete="new-password"
                    required
                    value={formData.password}
                    onChange={handleChange}
                    className="appearance-none block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm placeholder-gray-400 focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="confirmPassword" className="block text-sm font-medium text-gray-700">
                  Confirm Password
                </label>
                <div className="mt-1">
                  <input
                    id="confirmPassword"
                    name="confirmPassword"
                    type="password"
                    autoComplete="new-password"
                    required
                    value={formData.confirmPassword}
                    onChange={handleChange}
                    className="appearance-none block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm placeholder-gray-400 focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
                  />
                </div>
              </div>

              <div>
                <button
                  id="signup-button"
                  type="submit"
                  className="w-full flex justify-center py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
                >
                  Sign up
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
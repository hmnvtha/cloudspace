"use client"

import { useState, useEffect } from "react"
import { Link, useNavigate } from "react-router-dom"
import { Eye, EyeOff, Mail, Lock, AlertCircle, Loader2 } from "lucide-react"
import AuthService from "../services/auth"
import "../styles/LoginPage.css"

const LoginPage = () => {
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState("")
  const [loading, setLoading] = useState(false)
  const [resetEmail, setResetEmail] = useState("")
  const [showResetForm, setShowResetForm] = useState(false)
  const [resetMessage, setResetMessage] = useState("")
  const navigate = useNavigate()

  useEffect(() => {
    // Redirect if already authenticated
    if (AuthService.isUserAuthenticated()) {
      navigate("/dashboard")
    }
  }, [navigate])

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError("")
    setLoading(true)

    try {
      await AuthService.login(email, password)
      navigate("/dashboard")
    } catch (err) {
      setError(err.message || "Login failed")
    } finally {
      setLoading(false)
    }
  }

  const handlePasswordReset = async (e) => {
    e.preventDefault()
    if (!resetEmail) {
      setError("Please enter your email address")
      return
    }

    setLoading(true)
    setError("")

    try {
      const message = await AuthService.resetPassword(resetEmail)
      setResetMessage(message)
      setShowResetForm(false)
    } catch (err) {
      setError(err.message || "Password reset failed")
    } finally {
      setLoading(false)
    }
  }

  const togglePasswordVisibility = () => {
    setShowPassword(!showPassword)
  }

  return (
    <div className="login-container">
      {/* Left Side - Cloud Storage Illustration */}
      <div className="login-left">
        <div className="cloud-illustration">
          <div className="cloud-icon">
            <div className="small-cloud"></div>
          </div>
        </div>
        <h2 className="storage-title">Secure Cloud Storage</h2>
        <p className="storage-subtitle">
          Access your files anywhere, anytime with our secure and reliable cloud storage solution powered by AWS.
        </p>
      </div>

      {/* Right Side - Login Form */}
      <div className="login-right">
        <div className="login-form-container">
          {!showResetForm ? (
            <>
              <h1 className="login-title">Welcome Back</h1>
              <p className="login-subtitle">Sign in to your account to access your files</p>

              {resetMessage && (
                <div className="success-message">
                  <AlertCircle size={16} />
                  {resetMessage}
                </div>
              )}

              <form onSubmit={handleSubmit}>
                <div className="form-group">
                  <label className="form-label">Email</label>
                  <div className="input-wrapper">
                    <Mail size={16} className="input-icon" />
                    <input
                      type="email"
                      className="form-input"
                      placeholder="Enter your email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required
                      disabled={loading}
                    />
                  </div>
                </div>

                <div className="form-group">
                  <label className="form-label">Password</label>
                  <div className="input-wrapper">
                    <Lock size={16} className="input-icon" />
                    <input
                      type={showPassword ? "text" : "password"}
                      className="form-input"
                      placeholder="Enter your password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      required
                      disabled={loading}
                    />
                    <button
                      type="button"
                      className="password-toggle"
                      onClick={togglePasswordVisibility}
                      disabled={loading}
                    >
                      {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                </div>

                <div className="form-options">
                  <div className="checkbox-wrapper">
                    <input type="checkbox" id="remember" />
                    <label htmlFor="remember" className="checkbox-label">
                      Remember me
                    </label>
                  </div>
                  <button type="button" className="forgot-link" onClick={() => setShowResetForm(true)}>
                    Forgot password?
                  </button>
                </div>

                {error && (
                  <div className="error-message">
                    <AlertCircle size={16} />
                    {error}
                  </div>
                )}

                <button type="submit" className="login-button" disabled={loading}>
                  {loading ? (
                    <>
                      <Loader2 size={16} className="spinning" />
                      Signing in...
                    </>
                  ) : (
                    "Sign In"
                  )}
                </button>
              </form>

              <p className="signup-link">
                Don't have an account? <Link to="/signup">Sign up</Link>
              </p>
            </>
          ) : (
            <>
              <h1 className="login-title">Reset Password</h1>
              <p className="login-subtitle">Enter your email to receive a reset code</p>

              <form onSubmit={handlePasswordReset}>
                <div className="form-group">
                  <label className="form-label">Email</label>
                  <div className="input-wrapper">
                    <Mail size={16} className="input-icon" />
                    <input
                      type="email"
                      className="form-input"
                      placeholder="Enter your email"
                      value={resetEmail}
                      onChange={(e) => setResetEmail(e.target.value)}
                      required
                      disabled={loading}
                    />
                  </div>
                </div>

                {error && (
                  <div className="error-message">
                    <AlertCircle size={16} />
                    {error}
                  </div>
                )}

                <button type="submit" className="login-button" disabled={loading}>
                  {loading ? (
                    <>
                      <Loader2 size={16} className="spinning" />
                      Sending...
                    </>
                  ) : (
                    "Send Reset Code"
                  )}
                </button>
              </form>

              <p className="signup-link">
                Remember your password?{" "}
                <button
                  type="button"
                  className="link-button"
                  onClick={() => {
                    setShowResetForm(false)
                    setError("")
                    setResetMessage("")
                  }}
                >
                  Sign in
                </button>
              </p>
            </>
          )}
        </div>
      </div>
    </div>
  )
}

export default LoginPage
